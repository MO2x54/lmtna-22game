import { memo, useEffect, useRef } from 'react';
import type { UnoCard, UnoColor } from '../../types/game';
import { UnoCardBack, UnoCardFace } from './UnoCard';

export interface UnoCardFlight {
  id: string;
  kind: 'play' | 'draw';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  card?: UnoCard | null;
  activeColor?: UnoColor;
  cardCount?: number;
  badgeText?: string | null;
  delayMs?: number;
  durationMs?: number;
  fromRotate?: number;
  toRotate?: number;
  fromScale?: number;
  toScale?: number;
  isToSelf?: boolean;
}

interface UnoCardFlightLayerProps {
  flights: UnoCardFlight[];
  onFlightComplete: (flightId: string) => void;
}

/**
 * Monotonic smooth ease-out curve (zero midpoint pause or double-easing hiccup).
 */
function easeOutSmooth(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function quadBezier(p0: number, p1: number, p2: number, u: number): number {
  const inv = 1 - u;
  return inv * inv * p0 + 2 * inv * u * p1 + u * u * p2;
}

const PlayFlightCard = memo(function PlayFlightCard({
  flight,
  onComplete,
}: {
  flight: UnoCardFlight;
  onComplete: (flightId: string) => void;
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const flightSnapshotRef = useRef(flight);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const f = flightSnapshotRef.current;
    const el = elRef.current;
    if (!el) return;

    const delayMs = f.delayMs ?? 0;
    const durationMs = f.durationMs ?? 380;
    const fromX = f.fromX;
    const fromY = f.fromY;
    const toX = f.toX;
    const toY = f.toY;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);

    // Smooth quadratic Bézier control point for a natural tabletop arc
    const arcLift = Math.min(46, Math.max(18, dist * 0.19));
    const sideDrift = Math.abs(dx) < 36 ? (dy < 0 ? 16 : -16) : 0;
    const ctrlX = (fromX + toX) * 0.5 + sideDrift;
    const ctrlY = Math.max(30, (fromY + toY) * 0.5 - arcLift);

    const fromScale = f.fromScale ?? 0.72;
    const toScale = f.toScale ?? 1;
    const fromRotate = f.fromRotate ?? -12;
    const toRotate = f.toRotate ?? -3;

    const startTime = performance.now();
    let rafId = 0;
    let finished = false;

    const applyFrame = (tRaw: number) => {
      const t = Math.max(0, Math.min(1, tRaw));
      const u = easeOutSmooth(t);
      const x = quadBezier(fromX, ctrlX, toX, u);
      const y = quadBezier(fromY, ctrlY, toY, u);
      const scale = fromScale + (toScale - fromScale) * u + Math.sin(Math.PI * u) * 0.085;
      const rot = fromRotate + (toRotate - fromRotate) * u;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate3d(-50%, -50%, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed < delayMs) {
        el.style.visibility = 'hidden';
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      el.style.visibility = 'visible';
      const progress = Math.min(1, (elapsed - delayMs) / durationMs);
      applyFrame(progress);

      if (progress >= 1) {
        finished = true;
        onCompleteRef.current(f.id);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    if (delayMs <= 0) {
      el.style.visibility = 'visible';
      applyFrame(0);
    } else {
      el.style.visibility = 'hidden';
    }

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (!finished) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  if (!flight.card) return null;

  const initScale = flight.fromScale ?? 0.72;
  const initRot = flight.fromRotate ?? -12;

  return (
    <div
      ref={elRef}
      className="absolute top-0 left-0 will-change-transform"
      style={{
        visibility: (flight.delayMs ?? 0) > 0 ? 'hidden' : 'visible',
        transform: `translate3d(${flight.fromX}px, ${flight.fromY}px, 0) translate3d(-50%, -50%, 0) rotate(${initRot}deg) scale(${initScale})`,
      }}
    >
      <UnoCardFace
        card={flight.card}
        size="md"
        activeColor={flight.activeColor}
        className="shadow-[0_16px_32px_rgba(0,0,0,0.62)]"
      />
    </div>
  );
});

const DrawFlightGroup = memo(function DrawFlightGroup({
  flight,
  onComplete,
}: {
  flight: UnoCardFlight;
  onComplete: (flightId: string) => void;
}) {
  const visualCount = Math.min(5, Math.max(1, flight.cardCount ?? 1));
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const flightSnapshotRef = useRef(flight);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const f = flightSnapshotRef.current;
    const count = Math.min(5, Math.max(1, f.cardCount ?? 1));
    const baseDelayMs = f.delayMs ?? 0;
    const staggerMs = 58;
    const cardDurationMs = f.durationMs ?? (f.isToSelf ? 330 : 370);
    const badgeDurationMs = Math.max(520, cardDurationMs + (count - 1) * staggerMs + 110);
    const totalDurationMs = Math.max(
      cardDurationMs + (count - 1) * staggerMs,
      f.badgeText ? badgeDurationMs : 0,
    );

    const fromX = f.fromX;
    const fromY = f.fromY;
    const toX = f.toX;
    const toY = f.toY;
    const dist = Math.hypot(toX - fromX, toY - fromY);
    const arcLift = Math.min(40, Math.max(16, dist * 0.16));
    const midCtrlX = (fromX + toX) * 0.5;
    const midCtrlY = Math.max(30, (fromY + toY) * 0.5 - arcLift);

    const fromScale = f.fromScale ?? 0.92;
    const toScale = f.toScale ?? (f.isToSelf ? 0.92 : 0.44);
    const baseTargetRot = f.toRotate ?? 0;

    const startTime = performance.now();
    let rafId = 0;
    let finished = false;

    const tick = (now: number) => {
      const elapsed = now - startTime;

      for (let idx = 0; idx < count; idx++) {
        const cardEl = cardRefs.current[idx];
        if (!cardEl) continue;

        const cardDelay = baseDelayMs + idx * staggerMs;
        if (elapsed < cardDelay) {
          cardEl.style.visibility = 'hidden';
          continue;
        }

        const progress = Math.min(1, (elapsed - cardDelay) / cardDurationMs);
        if (progress >= 1) {
          cardEl.style.visibility = 'hidden';
          continue;
        }

        cardEl.style.visibility = 'visible';
        const u = easeOutSmooth(progress);
        const offsetIdx = idx - (count - 1) / 2;
        const spreadX = offsetIdx * (f.isToSelf ? 12 : 7);
        const targetRot = baseTargetRot + offsetIdx * 6;

        const x = quadBezier(fromX, midCtrlX + spreadX * 0.7, toX + spreadX, u);
        const y = quadBezier(fromY, midCtrlY + Math.abs(offsetIdx) * 3, toY, u);
        const scale = fromScale + (toScale - fromScale) * u + Math.sin(Math.PI * u) * 0.06;
        const rot = targetRot * u;
        const opacity = progress > 0.88 ? Math.max(0, 1 - (progress - 0.88) / 0.12) : 1;

        cardEl.style.opacity = opacity.toFixed(3);
        cardEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate3d(-50%, -50%, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }

      const badgeEl = badgeRef.current;
      if (badgeEl && f.badgeText) {
        const badgeDelay = baseDelayMs + 25;
        if (elapsed < badgeDelay) {
          badgeEl.style.visibility = 'hidden';
        } else {
          const bp = Math.min(1, (elapsed - badgeDelay) / badgeDurationMs);
          if (bp >= 1) {
            badgeEl.style.visibility = 'hidden';
          } else {
            badgeEl.style.visibility = 'visible';
            const bu = easeOutSmooth(bp);
            const bx = quadBezier(fromX, midCtrlX, toX, bu);
            const by = quadBezier(fromY - 14, midCtrlY - 26, toY - 18, bu);
            const bScale = 0.82 + Math.sin(Math.PI * bu) * 0.24;
            const bOpacity = bp > 0.8 ? Math.max(0, 1 - (bp - 0.8) / 0.2) : 1;
            badgeEl.style.opacity = bOpacity.toFixed(3);
            badgeEl.style.transform = `translate3d(${bx.toFixed(2)}px, ${by.toFixed(2)}px, 0) translate3d(-50%, -50%, 0) scale(${bScale.toFixed(4)})`;
          }
        }
      }

      if (elapsed >= baseDelayMs + totalDurationMs) {
        finished = true;
        onCompleteRef.current(f.id);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (!finished) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const initScale = flight.fromScale ?? 0.92;

  return (
    <div className="absolute inset-0">
      {Array.from({ length: visualCount }).map((_, idx) => (
        <div
          key={`${flight.id}-c-${idx}`}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          className="absolute top-0 left-0 will-change-transform"
          style={{
            visibility: 'hidden',
            transform: `translate3d(${flight.fromX}px, ${flight.fromY}px, 0) translate3d(-50%, -50%, 0) scale(${initScale})`,
          }}
        >
          <UnoCardBack
            size="md"
            className="shadow-[0_14px_26px_rgba(0,0,0,0.6)]"
          />
        </div>
      ))}

      {flight.badgeText && (
        <div
          ref={badgeRef}
          className="absolute top-0 left-0 px-2.5 py-0.5 rounded-xl bg-[#C81E2B] border border-amber-200/80 text-white font-display font-black text-xs shadow-xl whitespace-nowrap will-change-transform"
          style={{
            visibility: 'hidden',
            transform: `translate3d(${flight.fromX}px, ${flight.fromY - 14}px, 0) translate3d(-50%, -50%, 0) scale(0.82)`,
          }}
        >
          {flight.badgeText}
        </div>
      )}
    </div>
  );
});

export const UnoCardFlightLayer = memo(function UnoCardFlightLayer({
  flights,
  onFlightComplete,
}: UnoCardFlightLayerProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden [contain:layout_style]"
    >
      {flights.map((flight) =>
        flight.kind === 'play' ? (
          <PlayFlightCard
            key={flight.id}
            flight={flight}
            onComplete={onFlightComplete}
          />
        ) : (
          <DrawFlightGroup
            key={flight.id}
            flight={flight}
            onComplete={onFlightComplete}
          />
        ),
      )}
    </div>
  );
});
