import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Check, Eraser, Trash2, Undo2 } from 'lucide-react';
import { sound } from '../../lib/sound';
import type { DrawPoint, DrawStroke } from '../../types/game';

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 500;
const PAPER_COLOR = '#FAF9F6';

const INK_PALETTE: { hex: string; label: string }[] = [
  { hex: '#0F172A', label: 'أسود' },
  { hex: '#DC2626', label: 'أحمر' },
  { hex: '#2563EB', label: 'أزرق' },
  { hex: '#16A34A', label: 'أخضر' },
  { hex: '#F59E0B', label: 'أصفر' },
  { hex: '#EA580C', label: 'برتقالي' },
  { hex: '#9333EA', label: 'بنفسجي' },
  { hex: '#EC4899', label: 'وردي' },
  { hex: '#78350F', label: 'بني' },
  { hex: '#06B6D4', label: 'سماوي' },
];

const BRUSH_SIZES: { value: number; label: string; dotPx: number }[] = [
  { value: 4, label: 'رفيع', dotPx: 6 },
  { value: 9, label: 'متوسط', dotPx: 11 },
  { value: 16, label: 'عريض', dotPx: 17 },
];

interface DrawCanvasProps {
  strokes: DrawStroke[];
  canDraw: boolean;
  onSyncStrokes?: (strokes: DrawStroke[]) => void;
  compact?: boolean;
}

/**
 * Lightweight Ramer-Douglas-Peucker simplification so committed strokes
 * stay visually smooth while cutting Firebase Realtime Database payload size ~70%.
 */
function perpendicularDistance(pt: DrawPoint, a: DrawPoint, b: DrawPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(pt.x - a.x, pt.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

function simplifyPoints(points: DrawPoint[], epsilon = 0.0025): DrawPoint[] {
  if (points.length <= 3) return points;

  let maxDist = 0;
  let splitIdx = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const dist = perpendicularDistance(points[i], first, last);
    if (dist > maxDist) {
      maxDist = dist;
      splitIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyPoints(points.slice(0, splitIdx + 1), epsilon);
    const right = simplifyPoints(points.slice(splitIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }

  return [first, last];
}

function renderStroke(ctx: CanvasRenderingContext2D, stroke: DrawStroke) {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  const strokeColor = stroke.isEraser ? PAPER_COLOR : stroke.color;
  const strokeWidth = stroke.isEraser ? stroke.size * 2.2 : stroke.size;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = strokeWidth;

  if (pts.length === 1) {
    const x = pts[0].x * LOGICAL_WIDTH;
    const y = pts[0].y * LOGICAL_HEIGHT;
    ctx.beginPath();
    ctx.arc(x, y, strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x * LOGICAL_WIDTH, pts[0].y * LOGICAL_HEIGHT);

  if (pts.length === 2) {
    ctx.lineTo(pts[1].x * LOGICAL_WIDTH, pts[1].y * LOGICAL_HEIGHT);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const cx = pts[i].x * LOGICAL_WIDTH;
      const cy = pts[i].y * LOGICAL_HEIGHT;
      const nx = pts[i + 1].x * LOGICAL_WIDTH;
      const ny = pts[i + 1].y * LOGICAL_HEIGHT;
      const midX = (cx + nx) / 2;
      const midY = (cy + ny) / 2;
      ctx.quadraticCurveTo(cx, cy, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x * LOGICAL_WIDTH, last.y * LOGICAL_HEIGHT);
  }

  ctx.stroke();
  ctx.restore();
}

export function DrawCanvas({
  strokes,
  canDraw,
  onSyncStrokes,
  compact = false,
}: DrawCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inkColor, setInkColor] = useState<string>(INK_PALETTE[0].hex);
  const [brushSize, setBrushSize] = useState<number>(BRUSH_SIZES[1].value);
  const [isEraser, setIsEraser] = useState<boolean>(false);

  // Maintain local optimistic strokes while drawing so strokes feel instant at 60fps
  const committedStrokesRef = useRef<DrawStroke[]>(strokes);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastSyncTimeRef = useRef<number>(0);

  const redrawCanvas = useCallback((baseStrokes: DrawStroke[], active: DrawStroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = LOGICAL_WIDTH * dpr;
    const targetH = LOGICAL_HEIGHT * dpr;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = PAPER_COLOR;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    for (const s of baseStrokes) {
      renderStroke(ctx, s);
    }
    if (active) {
      renderStroke(ctx, active);
    }
  }, []);

  useEffect(() => {
    // Only replace committed strokes ref if we aren't actively dragging mid-stroke
    if (!activeStrokeRef.current) {
      committedStrokesRef.current = strokes;
    }
    redrawCanvas(
      activeStrokeRef.current ? committedStrokesRef.current : strokes,
      activeStrokeRef.current,
    );
  }, [strokes, redrawCanvas]);

  const getNormalizedPoint = (
    e: ReactPointerEvent<HTMLCanvasElement>,
  ): DrawPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const rawX = (e.clientX - rect.left) / rect.width;
    const rawY = (e.clientY - rect.top) / rect.height;
    const x = Math.round(Math.max(0, Math.min(1, rawX)) * 1000) / 1000;
    const y = Math.round(Math.max(0, Math.min(1, rawY)) * 1000) / 1000;
    return { x, y };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || compact) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const pt = getNormalizedPoint(e);
    if (!pt) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture failures
    }

    activePointerIdRef.current = e.pointerId;
    committedStrokesRef.current = strokes;

    const newStroke: DrawStroke = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      color: inkColor,
      size: brushSize,
      ...(isEraser ? { isEraser: true } : {}),
      points: [pt],
    };

    activeStrokeRef.current = newStroke;
    lastSyncTimeRef.current = Date.now();
    redrawCanvas(committedStrokesRef.current, newStroke);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || compact) return;
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;

    const pt = getNormalizedPoint(e);
    if (!pt) return;

    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    // Skip micro-jitter (< ~0.0075 normalized distance) to keep payloads ultra-light
    if (dx * dx + dy * dy < 0.000056) return;

    pts.push(pt);
    redrawCanvas(committedStrokesRef.current, activeStrokeRef.current);

    // Stream live strokes every ~120ms so guessers watch strokes unfold smoothly
    const now = Date.now();
    if (onSyncStrokes && now - lastSyncTimeRef.current >= 120) {
      lastSyncTimeRef.current = now;
      onSyncStrokes([
        ...committedStrokesRef.current,
        { ...activeStrokeRef.current, points: simplifyPoints(pts, 0.002) },
      ]);
    }
  };

  const finishStroke = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;

    const raw = activeStrokeRef.current;
    const finished: DrawStroke = {
      ...raw,
      points: simplifyPoints(raw.points, 0.0025),
    };
    const nextAll = [...committedStrokesRef.current, finished];

    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    committedStrokesRef.current = nextAll;

    redrawCanvas(nextAll, null);
    onSyncStrokes?.(nextAll);
  };

  const handleUndo = () => {
    if (!canDraw || strokes.length === 0) return;
    sound.click();
    const next = strokes.slice(0, -1);
    committedStrokesRef.current = next;
    redrawCanvas(next, null);
    onSyncStrokes?.(next);
  };

  const handleClear = () => {
    if (!canDraw || strokes.length === 0) return;
    sound.click();
    committedStrokesRef.current = [];
    redrawCanvas([], null);
    onSyncStrokes?.([]);
  };

  return (
    <div className="space-y-3">
      {/* Canvas Stage Frame */}
      <div
        className={`relative rounded-3xl overflow-hidden border border-white/[0.12] bg-[#FAF9F6] shadow-inner ${
          compact ? 'max-w-lg mx-auto' : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          aria-label={canDraw ? 'لوحة الرسم التفاعلية' : 'معاينة لوحة الرسم'}
          className={`block w-full aspect-[16/10] touch-none select-none ${
            canDraw && !compact ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />

        {!compact && strokes.length === 0 && !activeStrokeRef.current && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <span className="text-sm font-medium text-slate-400/90 text-center">
              {canDraw
                ? 'ابدأ الرسم هنا بالماوس أو الإصبع...'
                : 'بانتظار أول خط من الرسام...'}
            </span>
          </div>
        )}
      </div>

      {/* Drawer-Only Controls */}
      {canDraw && !compact && (
        <div className="rounded-2xl bg-[#161F33] border border-white/[0.08] p-3 sm:p-4 space-y-3.5">
          {/* Row 1: Color Palette */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div
              className="flex items-center gap-1.5 sm:gap-2 flex-wrap"
              role="radiogroup"
              aria-label="اختيار لون الفرشاة"
            >
              {INK_PALETTE.map((swatch) => {
                const active = !isEraser && inkColor === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={swatch.label}
                    title={swatch.label}
                    onClick={() => {
                      sound.click();
                      setIsEraser(false);
                      setInkColor(swatch.hex);
                    }}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      active
                        ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#161F33] scale-105'
                        : 'hover:scale-105 border border-white/20'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {active && (
                      <Check
                        className={`w-4 h-4 stroke-[3] ${
                          swatch.hex === '#F59E0B' ? 'text-slate-900' : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Brush Size + Eraser + Undo + Clear */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-white/[0.07]">
            {/* Brush Sizes */}
            <div
              className="flex items-center gap-1.5"
              role="radiogroup"
              aria-label="حجم الفرشاة"
            >
              {BRUSH_SIZES.map((sz) => {
                const active = brushSize === sz.value;
                return (
                  <button
                    key={sz.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      sound.click();
                      setBrushSize(sz.value);
                    }}
                    className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-400/15 border border-amber-400 text-amber-200'
                        : 'bg-[#0E1525] border border-white/[0.08] text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <span
                      className="rounded-full bg-current shrink-0"
                      style={{ width: sz.dotPx, height: sz.dotPx }}
                      aria-hidden="true"
                    />
                    <span>{sz.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Eraser / Undo / Clear */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                aria-pressed={isEraser}
                onClick={() => {
                  sound.click();
                  setIsEraser((prev) => !prev);
                }}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isEraser
                    ? 'bg-amber-400 text-[#0D1321] font-bold'
                    : 'bg-[#0E1525] border border-white/[0.08] text-slate-200 hover:border-white/20'
                }`}
              >
                <Eraser className="w-4 h-4" />
                <span>ممحاة</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={strokes.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#0E1525] border border-white/[0.08] hover:border-white/20 disabled:opacity-40 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Undo2 className="w-4 h-4" />
                <span>تراجع</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={strokes.length === 0}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#0E1525] border border-white/[0.08] hover:border-rose-400/40 hover:text-rose-200 disabled:opacity-40 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4" />
                <span>مسح الكل</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
