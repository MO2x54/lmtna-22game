import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Crown,
  Crosshair,
  Flag,
  MapPin,
  RotateCcw,
  Sparkles,
  Trophy,
  Wind,
} from 'lucide-react';
import { getAvatarById } from '../../data/avatars';
import {
  GOLF_BALL_RADIUS,
  GOLF_WORLD_H,
  GOLF_WORLD_W,
  MINIGOLF_DIFFICULTY_LABELS,
  getCourseHoles,
  getMiniGolfCourseById,
} from '../../data/miniGolfCourses';
import {
  getArabicGolfScoreLabel,
  getMiniGolfBallColor,
} from '../../lib/miniGolfEngine';
import {
  clampStartPlacementPoint,
  isValidStartPlacementPoint,
  sampleSimFrameAt,
  simulateMiniGolfShot,
  type GolfShotSimResult,
} from '../../lib/miniGolfPhysics';
import {
  drawBallMotionTrail,
  drawCourse25D,
  drawGolfBall25D,
  type BallTrailPoint,
} from '../../lib/miniGolfRenderer25D';
import { getServerNow } from '../../lib/serverTime';
import { sound } from '../../lib/sound';
import type {
  MiniGolfGameState,
  Player,
  RoomState,
} from '../../types/game';

interface MiniGolfGameProps {
  room: RoomState;
  game: MiniGolfGameState;
  players: Player[];
  currentPlayerId: string;
  isHost: boolean;
  onSyncAim: (aim: { angle: number; power: number } | null) => Promise<void> | void;
  onPlaceBall: (x: number, y: number) => Promise<void> | void;
  onTakeShot: (payload: {
    angle: number;
    power: number;
    clockStartSec: number;
  }) => Promise<void> | void;
  onCommitShot: (shotId: string) => Promise<void> | void;
  onPassTurnTimeout: () => Promise<void> | void;
  onNextHole: () => Promise<void> | void;
  onRestartGame: () => Promise<void> | void;
  onReturnToLobby: () => Promise<void> | void;
}

interface GolfParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const MAX_DRAG_PULL_PX = 165;
const CANCEL_DRAG_PX = 14;
const MAX_TRAIL_POINTS = 10;

export function MiniGolfGame({
  game,
  players,
  currentPlayerId,
  isHost,
  onSyncAim,
  onPlaceBall,
  onTakeShot,
  onCommitShot,
  onPassTurnTimeout,
  onNextHole,
  onRestartGame,
  onReturnToLobby,
}: MiniGolfGameProps) {
  const course = useMemo(
    () => getMiniGolfCourseById(game.courseIds[game.currentHoleIndex]),
    [game.courseIds, game.currentHoleIndex],
  );

  const cupCount = useMemo(() => getCourseHoles(course).length, [course]);

  const playerMap = useMemo(() => {
    const map: Record<string, Player> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerStripRef = useRef<HTMLDivElement | null>(null);
  const activePlayerChipRef = useRef<HTMLDivElement | null>(null);

  const [nowMs, setNowMs] = useState(() => getServerNow());
  const [dragState, setDragState] = useState<{
    pointerId: number;
    anchorX: number;
    anchorY: number;
    currX: number;
    currY: number;
    angle: number;
    power: number;
    canceled: boolean;
  } | null>(null);

  // Manual start-zone ball placement draft (instant place & lock on tap/drag release inside start box)
  const [repositioningMode, setRepositioningMode] = useState(false);
  const [placementDraft, setPlacementDraft] = useState<{
    x: number;
    y: number;
    withinZone: boolean;
  } | null>(null);
  const placementDraftRef = useRef<{
    x: number;
    y: number;
    withinZone: boolean;
  } | null>(null);
  const placementDragIdRef = useRef<number | null>(null);

  const activeSimRef = useRef<{
    shotId: string;
    sim: GolfShotSimResult;
    firedEventIndexes: Set<number>;
    commitRequested: boolean;
  } | null>(null);
  const particlesRef = useRef<GolfParticle[]>([]);
  const ballTrailsRef = useRef<Record<string, BallTrailPoint[]>>({});
  const ballRollRef = useRef<
    Record<
      string,
      { x: number; y: number; phase: number; dirX: number; dirY: number }
    >
  >({});
  const lastAimSyncRef = useRef<number>(0);
  const timeoutSentKeyRef = useRef<string | null>(null);
  const lastHoleIdRef = useRef<string>('');

  // Reset placement UI, trails & roll state cleanly when moving to a new hole
  useEffect(() => {
    const key = `${game.currentHoleIndex}:${course.id}`;
    if (lastHoleIdRef.current !== key) {
      lastHoleIdRef.current = key;
      setRepositioningMode(false);
      const initialDraft = {
        x: course.tee.x,
        y: course.tee.y,
        withinZone: true,
      };
      setPlacementDraft(initialDraft);
      placementDraftRef.current = initialDraft;
      setDragState(null);
      ballTrailsRef.current = {};
      ballRollRef.current = {};
    }
  }, [game.currentHoleIndex, course.id, course.tee.x, course.tee.y]);

  const myBall = game.balls[currentPlayerId] ?? null;
  const isMyTurn =
    game.phase === 'playing' &&
    !game.activeShot &&
    game.turnPlayerId === currentPlayerId &&
    Boolean(myBall) &&
    !myBall.finished;

  const canManualPlace =
    isMyTurn &&
    Boolean(course.allowStartPlacement) &&
    Boolean(myBall) &&
    myBall.strokes === 0;

  const isPlacingBall =
    canManualPlace && (!myBall?.placed || repositioningMode);

  // Initialize placementDraft when entering placement mode
  useEffect(() => {
    if (!isPlacingBall || !myBall) return;
    setPlacementDraft((prev) => {
      const next =
        prev && isValidStartPlacementPoint(course, prev.x, prev.y)
          ? prev
          : { x: myBall.x, y: myBall.y, withinZone: true };
      placementDraftRef.current = next;
      return next;
    });
  }, [isPlacingBall, myBall?.x, myBall?.y, course]);

  // Auto-scroll active player chip into view on mobile player strip
  useEffect(() => {
    if (activePlayerChipRef.current) {
      activePlayerChipRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [game.turnPlayerId, game.currentHoleIndex]);

  // 250ms clock tick for countdown timer
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(getServerNow()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Trigger turn timeout cleanly once when turnEndsAt passes
  useEffect(() => {
    if (
      game.phase !== 'playing' ||
      game.activeShot ||
      !game.turnEndsAt ||
      game.settings.turnDurationSec <= 0
    ) {
      timeoutSentKeyRef.current = null;
      return;
    }
    const key = `${game.currentHoleIndex}:${game.shotCount}:${game.turnPlayerId}:${game.turnEndsAt}`;
    if (nowMs >= game.turnEndsAt && timeoutSentKeyRef.current !== key) {
      if (isMyTurn || isHost) {
        timeoutSentKeyRef.current = key;
        void onPassTurnTimeout();
      }
    }
  }, [
    nowMs,
    game.phase,
    game.activeShot,
    game.turnEndsAt,
    game.settings.turnDurationSec,
    game.currentHoleIndex,
    game.shotCount,
    game.turnPlayerId,
    isMyTurn,
    isHost,
    onPassTurnTimeout,
  ]);

  // Build deterministic simulation whenever a new activeShot arrives
  useEffect(() => {
    const shot = game.activeShot;
    if (!shot) {
      activeSimRef.current = null;
      ballTrailsRef.current = {};
      return;
    }
    if (activeSimRef.current?.shotId === shot.id) return;

    const sim = simulateMiniGolfShot(course, {
      startX: shot.startX,
      startY: shot.startY,
      angle: shot.angle,
      power: shot.power,
      clockStartSec: shot.clockStartSec,
      otherBalls: shot.otherBalls,
    });
    activeSimRef.current = {
      shotId: shot.id,
      sim,
      firedEventIndexes: new Set(),
      commitRequested: false,
    };
    ballTrailsRef.current = {};
    sound.golfPutt(shot.power);
  }, [game.activeShot, course]);

  const spawnParticles = useCallback(
    (x: number, y: number, color: string, count: number, speed = 115) => {
      const list = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.85);
        list.push({
          x,
          y,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          size: 2.4 + Math.random() * 2.8,
          color,
        });
      }
      if (list.length > 140) list.splice(0, list.length - 140);
    },
    [],
  );

  // Convert client pointer to portrait course world coords (540 x 920)
  const pointerToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * GOLF_WORLD_W,
      y: ((clientY - rect.top) / rect.height) * GOLF_WORLD_H,
    };
  }, []);

  const confirmBallPlacement = useCallback(
    async (x: number, y: number) => {
      const clamped = clampStartPlacementPoint(course, x, y);
      sound.golfBallPlace();
      spawnParticles(clamped.x, clamped.y, '#FACC15', 10, 75);
      setRepositioningMode(false);
      await onPlaceBall(clamped.x, clamped.y);
    },
    [course, onPlaceBall, spawnParticles],
  );

  // Pointer handlers on canvas (Instant Start-Zone Placement OR Slingshot Aiming Mode)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isMyTurn || !myBall) return;
    const world = pointerToWorld(e.clientX, e.clientY);
    if (!world) return;

    if (isPlacingBall) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      placementDragIdRef.current = e.pointerId;
      const clamped = clampStartPlacementPoint(course, world.x, world.y);
      const distToZone = Math.hypot(world.x - clamped.x, world.y - clamped.y);
      const withinZone =
        isValidStartPlacementPoint(course, world.x, world.y) || distToZone <= 42;
      if (withinZone) {
        const nextDraft = { x: clamped.x, y: clamped.y, withinZone: true };
        placementDraftRef.current = nextDraft;
        setPlacementDraft(nextDraft);
      } else {
        const current = placementDraftRef.current ?? {
          x: myBall.x,
          y: myBall.y,
          withinZone: false,
        };
        const nextDraft = { ...current, withinZone: false };
        placementDraftRef.current = nextDraft;
        setPlacementDraft(nextDraft);
      }
      return;
    }

    // Slingshot Aiming Mode
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      pointerId: e.pointerId,
      anchorX: world.x,
      anchorY: world.y,
      currX: world.x,
      currY: world.y,
      angle: 0,
      power: 0,
      canceled: true,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isPlacingBall && placementDragIdRef.current === e.pointerId) {
      const world = pointerToWorld(e.clientX, e.clientY);
      if (!world) return;
      const clamped = clampStartPlacementPoint(course, world.x, world.y);
      const distToZone = Math.hypot(world.x - clamped.x, world.y - clamped.y);
      const withinZone =
        isValidStartPlacementPoint(course, world.x, world.y) || distToZone <= 48;
      if (withinZone) {
        const nextDraft = { x: clamped.x, y: clamped.y, withinZone: true };
        placementDraftRef.current = nextDraft;
        setPlacementDraft(nextDraft);
      }
      return;
    }

    if (!dragState || dragState.pointerId !== e.pointerId) return;
    const world = pointerToWorld(e.clientX, e.clientY);
    if (!world) return;

    const dx = dragState.anchorX - world.x;
    const dy = dragState.anchorY - world.y;
    const pullDist = Math.hypot(dx, dy);
    const distToBall = myBall
      ? Math.hypot(world.x - myBall.x, world.y - myBall.y)
      : Infinity;
    const canceled =
      pullDist < CANCEL_DRAG_PX || distToBall < GOLF_BALL_RADIUS + 4;
    const power = canceled ? 0 : Math.min(1, pullDist / MAX_DRAG_PULL_PX);
    const angle = canceled ? dragState.angle : Math.atan2(dy, dx);

    setDragState({
      ...dragState,
      currX: world.x,
      currY: world.y,
      angle,
      power,
      canceled,
    });

    const now = performance.now();
    if (now - lastAimSyncRef.current > 95) {
      lastAimSyncRef.current = now;
      void onSyncAim(canceled ? null : { angle, power });
    }
  };

  const handlePointerUpOrCancel = (
    e: React.PointerEvent<HTMLCanvasElement>,
    isCancel = false,
  ) => {
    if (placementDragIdRef.current === e.pointerId) {
      placementDragIdRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      // Instant auto-confirm & lock on release inside the valid start box (no extra button!)
      const finalDraft = placementDraftRef.current;
      if (!isCancel && finalDraft && finalDraft.withinZone) {
        void confirmBallPlacement(finalDraft.x, finalDraft.y);
      }
      return;
    }

    if (!dragState || dragState.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const finalDrag = dragState;
    setDragState(null);
    void onSyncAim(null);

    if (isCancel) return;

    // Quick tap inside the start box before the first shot smoothly repositions the ball
    if (
      canManualPlace &&
      finalDrag.canceled &&
      Math.hypot(
        finalDrag.currX - finalDrag.anchorX,
        finalDrag.currY - finalDrag.anchorY,
      ) < 10 &&
      isValidStartPlacementPoint(course, finalDrag.anchorX, finalDrag.anchorY) &&
      myBall &&
      Math.hypot(finalDrag.anchorX - myBall.x, finalDrag.anchorY - myBall.y) >
        GOLF_BALL_RADIUS + 6
    ) {
      void confirmBallPlacement(finalDrag.anchorX, finalDrag.anchorY);
      return;
    }

    if (finalDrag.canceled || finalDrag.power < 0.04) return;
    const clockStartSec = Math.max(
      0,
      (getServerNow() - game.holeStartedAt) / 1000,
    );
    void onTakeShot({
      angle: finalDrag.angle,
      power: finalDrag.power,
      clockStartSec,
    });
  };

  // Main 60fps 2.5D Canvas Render Loop with DPR scaling & delta clamping
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let prevRafMs = performance.now();

    const render = (rafMs: number) => {
      const dt = Math.min(0.05, Math.max(0, (rafMs - prevRafMs) / 1000));
      prevRafMs = rafMs;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(GOLF_WORLD_W * dpr);
      const targetH = Math.round(GOLF_WORLD_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const serverNow = getServerNow();
      const activeShot = game.activeShot;
      const activeSimEntry = activeSimRef.current;

      let clockSec = Math.max(0, (serverNow - game.holeStartedAt) / 1000);
      let activeBallPos: { x: number; y: number } | null = null;
      let activeOtherPositions: Record<
        string,
        { x: number; y: number; sunk?: boolean }
      > | null = null;
      let activeSunkNow = false;

      if (
        activeShot &&
        activeSimEntry &&
        activeSimEntry.shotId === activeShot.id
      ) {
        const elapsedSec = Math.max(0, (serverNow - activeShot.firedAt) / 1000);
        clockSec =
          activeShot.clockStartSec +
          Math.min(elapsedSec, activeSimEntry.sim.durationSec);
        const frame = sampleSimFrameAt(activeSimEntry.sim, elapsedSec);
        activeBallPos = { x: frame.x, y: frame.y };
        activeOtherPositions = frame.others ?? null;

        // Fire synced sound effects & particle bursts at exact timestamps
        activeSimEntry.sim.events.forEach((ev, idx) => {
          if (ev.t <= elapsedSec && !activeSimEntry.firedEventIndexes.has(idx)) {
            activeSimEntry.firedEventIndexes.add(idx);
            if (ev.type === 'ball') {
              sound.golfBallCollide(ev.intensity);
              spawnParticles(ev.x, ev.y, '#FFFFFF', 9, 105);
              spawnParticles(ev.x, ev.y, '#FACC15', 6, 95);
            } else if (ev.type === 'wall' || ev.type === 'lipout') {
              sound.golfWallBounce(ev.intensity);
              spawnParticles(ev.x, ev.y, '#FDE68A', 5, 75);
            } else if (ev.type === 'bumper') {
              sound.golfBumperBounce(ev.intensity);
              spawnParticles(ev.x, ev.y, '#FDA4AF', 10, 125);
            } else if (ev.type === 'spinner') {
              sound.golfSpinnerKick();
              spawnParticles(ev.x, ev.y, '#FACC15', 12, 145);
            } else if (ev.type === 'portal') {
              sound.golfPortalWarp();
              spawnParticles(ev.x, ev.y, '#A855F7', 16, 140);
              spawnParticles(ev.x, ev.y, '#38BDF8', 10, 120);
            } else if (ev.type === 'ice') {
              spawnParticles(ev.x, ev.y, '#BAE6FD', 7, 65);
            } else if (ev.type === 'sand') {
              sound.golfSandDrag();
              spawnParticles(ev.x, ev.y, '#FDE68A', 7, 55);
            } else if (ev.type === 'pink') {
              sound.golfSludgeDrag();
              spawnParticles(ev.x, ev.y, '#F9A8D4', 8, 55);
            } else if (ev.type === 'sludge') {
              sound.golfSludgeDrag();
              spawnParticles(ev.x, ev.y, '#94A3B8', 7, 50);
            } else if (ev.type === 'water') {
              sound.golfWaterSplash();
              spawnParticles(ev.x, ev.y, '#7DD3FC', 18, 130);
            } else if (ev.type === 'hole') {
              const shooterBall = game.balls[activeShot.shooterId];
              sound.golfHoleIn((shooterBall?.strokes ?? 0) === 0);
              spawnParticles(ev.x, ev.y, '#FACC15', 22, 155);
              spawnParticles(ev.x, ev.y, '#34D399', 14, 135);
            }
          }
        });

        if (
          activeSimEntry.sim.sunk &&
          elapsedSec >= activeSimEntry.sim.durationSec - 0.04
        ) {
          activeSunkNow = true;
        }

        // Request deterministic commit right when the ball finishes rolling
        if (
          elapsedSec >= activeSimEntry.sim.durationSec + 0.08 &&
          !activeSimEntry.commitRequested
        ) {
          if (activeShot.shooterId === currentPlayerId || isHost) {
            activeSimEntry.commitRequested = true;
            void onCommitShot(activeShot.id);
          }
        }
      }

      // 1. Render full 2.5D vertical course (turf, organic zones, extruded walls, Y-sorted 2.5D props, hazards & cups)
      drawCourse25D(
        ctx,
        course,
        clockSec,
        isPlacingBall,
        game.maxStrokesForHole,
      );

      // 2. Render clean solid tapered white aiming vector + floating power % (no dotted reflection line)
      const aimSource =
        dragState && !dragState.canceled && myBall && !isPlacingBall
          ? {
              x: myBall.x,
              y: myBall.y,
              angle: dragState.angle,
              power: dragState.power,
              isLocal: true,
            }
          : !activeShot &&
              game.liveAim &&
              game.liveAim.playerId === game.turnPlayerId &&
              game.liveAim.playerId !== currentPlayerId &&
              game.balls[game.liveAim.playerId]
            ? {
                x: game.balls[game.liveAim.playerId].x,
                y: game.balls[game.liveAim.playerId].y,
                angle: game.liveAim.angle,
                power: game.liveAim.power,
                isLocal: false,
              }
            : null;

      if (aimSource && aimSource.power > 0.04) {
        const pwrColor =
          aimSource.power < 0.45
            ? '#34D399'
            : aimSource.power < 0.78
              ? '#FACC15'
              : '#FB7185';

        ctx.save();
        // Iconic solid tapered white aiming spear pointing forward
        const arrowLen = 28 + aimSource.power * 145;
        const startOffset = GOLF_BALL_RADIUS + 3;
        const tipLen = Math.min(18, arrowLen * 0.28);
        const bodyLen = Math.max(8, arrowLen - tipLen);
        const baseHalfW = aimSource.isLocal ? 6.4 : 4.6;
        const neckHalfW = aimSource.isLocal ? 4.8 : 3.6;

        ctx.save();
        ctx.translate(aimSource.x, aimSource.y);
        ctx.rotate(aimSource.angle);

        // Soft drop shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
        ctx.beginPath();
        ctx.moveTo(startOffset + 2, -baseHalfW + 2.5);
        ctx.lineTo(startOffset + bodyLen + 2, -neckHalfW + 2.5);
        ctx.lineTo(startOffset + arrowLen + 2, 2.5);
        ctx.lineTo(startOffset + bodyLen + 2, neckHalfW + 2.5);
        ctx.lineTo(startOffset + 2, baseHalfW + 2.5);
        ctx.closePath();
        ctx.fill();

        // Main crisp white spear arrow
        ctx.fillStyle = aimSource.isLocal
          ? '#FFFFFF'
          : 'rgba(255, 255, 255, 0.68)';
        ctx.beginPath();
        ctx.moveTo(startOffset, -baseHalfW);
        ctx.lineTo(startOffset + bodyLen, -neckHalfW);
        ctx.lineTo(startOffset + arrowLen, 0);
        ctx.lineTo(startOffset + bodyLen, neckHalfW);
        ctx.lineTo(startOffset, baseHalfW);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = aimSource.isLocal
          ? 'rgba(15, 23, 42, 0.28)'
          : 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        // Floating power percentage pill right near the ball
        if (aimSource.isLocal) {
          const pct = Math.round(aimSource.power * 100);
          const badgeDist = 36;
          const rawBx = aimSource.x - Math.cos(aimSource.angle) * badgeDist;
          const rawBy = aimSource.y - Math.sin(aimSource.angle) * badgeDist;
          const bx = Math.max(44, Math.min(GOLF_WORLD_W - 44, rawBx));
          const by = Math.max(40, Math.min(GOLF_WORLD_H - 36, rawBy));
          const pillW = 54;
          const pillH = 24;

          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.beginPath();
          ctx.roundRect(bx - pillW / 2, by - pillH / 2, pillW, pillH, 12);
          ctx.fill();
          ctx.strokeStyle = pwrColor;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 12px "Cairo", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${pct}%`, bx, by + 0.5);
        }
        ctx.restore();
      }

      // 3. Draw motion trails & 2.5D rolling balls (active turn ball last on top)
      const drawOrder = [...game.playerOrder].sort((a, b) => {
        if (a === game.turnPlayerId) return 1;
        if (b === game.turnPlayerId) return -1;
        return 0;
      });

      let activeBubbleAnchor: { x: number; y: number } | null = null;

      for (const pid of drawOrder) {
        const ball = game.balls[pid];
        if (!ball || ball.sunk) continue;
        if (
          course.allowStartPlacement &&
          !ball.placed &&
          pid !== game.turnPlayerId
        ) {
          continue;
        }
        if (activeShot?.shooterId === pid && activeSunkNow) continue;
        const otherLive = activeOtherPositions?.[pid];
        if (otherLive?.sunk) continue;

        let bx = ball.x;
        let by = ball.y;
        let isRolling = false;
        if (activeShot?.shooterId === pid && activeBallPos) {
          bx = activeBallPos.x;
          by = activeBallPos.y;
          isRolling = true;
        } else if (otherLive) {
          bx = otherLive.x;
          by = otherLive.y;
          if (Math.hypot(bx - ball.x, by - ball.y) > 1.5) {
            isRolling = true;
          }
        } else if (pid === currentPlayerId && isPlacingBall && placementDraft) {
          bx = placementDraft.x;
          by = placementDraft.y;
        }

        // Grounded displacement-driven rolling phase (deltaDistance / radius) along actual travel vector
        const prevRoll = ballRollRef.current[pid] ?? {
          x: bx,
          y: by,
          phase: 0,
          dirX: 0,
          dirY: -1,
        };
        const dxMove = bx - prevRoll.x;
        const dyMove = by - prevRoll.y;
        const stepDist = Math.hypot(dxMove, dyMove);
        let nextPhase = prevRoll.phase;
        let nextDirX = prevRoll.dirX;
        let nextDirY = prevRoll.dirY;
        if (stepDist > 0.25 && stepDist < 120) {
          nextPhase =
            (prevRoll.phase + (stepDist / GOLF_BALL_RADIUS) * 0.78) %
            (Math.PI * 2);
          const rawDirX = dxMove / stepDist;
          const rawDirY = dyMove / stepDist;
          const blendX = prevRoll.dirX * 0.32 + rawDirX * 0.68;
          const blendY = prevRoll.dirY * 0.32 + rawDirY * 0.68;
          const blendLen = Math.hypot(blendX, blendY) || 1;
          nextDirX = blendX / blendLen;
          nextDirY = blendY / blendLen;
        }
        ballRollRef.current[pid] = {
          x: bx,
          y: by,
          phase: nextPhase,
          dirX: nextDirX,
          dirY: nextDirY,
        };

        const palette = getMiniGolfBallColor(ball.colorIndex);
        if (isRolling && stepDist > 0.5 && stepDist < 120) {
          const trail = ballTrailsRef.current[pid] ?? [];
          trail.push({ x: bx, y: by });
          if (trail.length > MAX_TRAIL_POINTS) {
            trail.splice(0, trail.length - MAX_TRAIL_POINTS);
          }
          ballTrailsRef.current[pid] = trail;
          drawBallMotionTrail(ctx, trail, '#FFFFFF');
        } else if (isRolling && ballTrailsRef.current[pid]?.length) {
          // Gently trim trail as ball slows down
          const trail = ballTrailsRef.current[pid];
          trail.shift();
          drawBallMotionTrail(ctx, trail, '#FFFFFF');
        }

        const isActive = pid === game.turnPlayerId;
        if (
          isActive &&
          pid === currentPlayerId &&
          isMyTurn &&
          !isPlacingBall &&
          !dragState &&
          !activeShot
        ) {
          activeBubbleAnchor = { x: bx, y: by };
        }

        drawGolfBall25D(ctx, bx, by, palette, {
          isActive,
          isPlacing: isActive && isPlacingBall,
          isRolling: Boolean(activeShot),
          clockSec,
          rollPhase: nextPhase,
          rollDirX: nextDirX,
          rollDirY: nextDirY,
        });
      }

      // 4. Floating "دورك!" speech bubble over active player's ball when ready
      if (activeBubbleAnchor) {
        const bob = Math.sin(clockSec * 4.5) * 3;
        const bw = 64;
        const bh = 24;
        const showBelow = activeBubbleAnchor.y < 80;
        const cx = Math.max(
          46,
          Math.min(GOLF_WORLD_W - 46, activeBubbleAnchor.x),
        );
        const cy = showBelow
          ? activeBubbleAnchor.y + 30 - bob
          : activeBubbleAnchor.y - 30 + bob;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.beginPath();
        ctx.roundRect(cx - bw / 2 + 1, cy - bh / 2 + 2.5, bw, bh, 12);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 12);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        if (showBelow) {
          ctx.moveTo(cx - 5, cy - bh / 2 + 1);
          ctx.lineTo(cx, cy - bh / 2 - 5.5);
          ctx.lineTo(cx + 5, cy - bh / 2 + 1);
        } else {
          ctx.moveTo(cx - 5, cy + bh / 2 - 1);
          ctx.lineTo(cx, cy + bh / 2 + 5.5);
          ctx.lineTo(cx + 5, cy + bh / 2 - 1);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.font = '800 12px "Cairo", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('دورك!', cx, cy + 0.5);
        ctx.restore();
      }

      // 5. Update & draw impact/celebration particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    course,
    game,
    currentPlayerId,
    isHost,
    dragState,
    myBall,
    isMyTurn,
    isPlacingBall,
    placementDraft,
    onCommitShot,
    spawnParticles,
  ]);

  const turnRemainingSec = useMemo(() => {
    if (
      !game.turnEndsAt ||
      game.settings.turnDurationSec <= 0 ||
      game.activeShot
    ) {
      return null;
    }
    return Math.max(0, Math.ceil((game.turnEndsAt - nowMs) / 1000));
  }, [game.turnEndsAt, game.settings.turnDurationSec, game.activeShot, nowMs]);

  const windInfo = useMemo(() => {
    const wx = course.wind?.x ?? 0;
    const wy = course.wind?.y ?? 0;
    const mag = Math.hypot(wx, wy);
    if (mag < 5) return null;
    const deg = (Math.atan2(wy, wx) * 180) / Math.PI;
    return { deg, strength: Math.round(mag / 15) };
  }, [course.wind]);

  const sortedStandings = useMemo(() => {
    return [...game.playerOrder].sort((a, b) => {
      const ptsDiff = (game.totalPoints[b] ?? 0) - (game.totalPoints[a] ?? 0);
      if (ptsDiff !== 0) return ptsDiff;
      return (game.totalStrokes[a] ?? 0) - (game.totalStrokes[b] ?? 0);
    });
  }, [game.playerOrder, game.totalPoints, game.totalStrokes]);

  const activeTurnName = playerMap[game.turnPlayerId]?.name ?? 'لاعب';
  const lastHoleResult = game.holeHistory[game.holeHistory.length - 1] ?? null;

  // ===================== FINISHED MATCH SCREEN =====================
  if (game.phase === 'finished') {
    const winnerNames = game.winnerIds
      .map((id) => playerMap[id]?.name ?? 'لاعب')
      .join(' و ');

    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-4 overflow-y-auto">
        <div className="w-full max-w-2xl rounded-3xl bg-[#1B1E26] border border-white/[0.09] p-5 sm:p-7 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Trophy className="w-7 h-7" />
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#ECEEF2]">
              {game.isTie ? 'تعادل في الصدارة!' : `البطل: ${winnerNames}`}
            </h2>
            <p className="text-xs sm:text-sm text-[#9EA6B5]">
              {game.winReason ?? `اكتملت جميع الحفر (${game.totalHoles} حفرة)`}
            </p>
          </div>

          <div className="space-y-2 max-h-[42dvh] overflow-y-auto pr-1">
            {sortedStandings.map((pid, idx) => {
              const p = playerMap[pid];
              const av = getAvatarById(p?.avatarId ?? 'av1');
              const isWinner = game.winnerIds.includes(pid);
              const ball = game.balls[pid];
              const palette = getMiniGolfBallColor(ball?.colorIndex ?? idx);
              return (
                <div
                  key={pid}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border ${
                    isWinner
                      ? 'bg-amber-400/12 border-amber-400/45'
                      : 'bg-[#16191F] border-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 text-center font-mono text-xs font-extrabold text-[#9EA6B5] tabular-nums">
                      #{idx + 1}
                    </span>
                    <div
                      className={`w-9 h-9 rounded-xl ${av.bgClass} flex items-center justify-center text-base shrink-0 relative`}
                    >
                      {av.emoji}
                      <span
                        className="w-3 h-3 rounded-full border border-slate-900 absolute -bottom-0.5 -left-0.5"
                        style={{ backgroundColor: palette.fill }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#ECEEF2] truncate">
                          {p?.name ?? 'لاعب'}
                        </span>
                        {isWinner && (
                          <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-[#8B93A2] tabular-nums">
                        إجمالي الضربات: {game.totalStrokes[pid] ?? 0}
                      </span>
                    </div>
                  </div>
                  <div className="text-left shrink-0">
                    <span className="font-display font-extrabold text-lg text-amber-300 tabular-nums">
                      {game.totalPoints[pid] ?? 0}
                    </span>
                    <span className="text-[11px] text-[#8B93A2] mr-1">نقطة</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    void onRestartGame();
                  }}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#B83842] hover:bg-[#C9444F] text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>مباراة جديدة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.click();
                    void onReturnToLobby();
                  }}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#222630] hover:bg-[#2A2F3C] border border-white/[0.1] text-[#ECEEF2] font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>العودة للوبي</span>
                </button>
              </>
            ) : (
              <p className="text-xs text-[#9EA6B5]">
                بانتظار صاحب الغرفة لبدء مباراة جديدة أو العودة للوبي
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===================== PLAYING & HOLE-SUMMARY (STRICT 100dvh PORTRAIT CABINET) =====================
  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:items-stretch lg:justify-center overflow-hidden px-1.5 sm:px-3 py-1 sm:py-2 gap-1 lg:gap-4 max-w-[1060px] w-full mx-auto select-none">
      {/* MOBILE-ONLY Compact Top HUD (Players Strip + Stage Bar) */}
      <div className="lg:hidden shrink-0 flex flex-col gap-1">
        {/* Unlimited-Player Horizontal Strip (Auto-Scrollable) */}
        <div
          ref={playerStripRef}
          className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {game.playerOrder.map((pid, idx) => {
            const p = playerMap[pid];
            const ball = game.balls[pid];
            const av = getAvatarById(p?.avatarId ?? 'av1');
            const palette = getMiniGolfBallColor(ball?.colorIndex ?? idx);
            const isTurn = game.phase === 'playing' && game.turnPlayerId === pid;
            const isMe = pid === currentPlayerId;
            const strokes = ball?.strokes ?? 0;
            const pts = game.totalPoints[pid] ?? 0;

            return (
              <div
                key={pid}
                ref={isTurn ? activePlayerChipRef : null}
                className={`shrink-0 flex items-center gap-1.5 px-2 py-0.5 rounded-xl border transition-all ${
                  isTurn
                    ? 'bg-[#B83842]/20 border-[#E07A82]/75 shadow-sm'
                    : ball?.sunk
                      ? 'bg-emerald-500/12 border-emerald-400/35'
                      : 'bg-[#1B1E26] border-white/[0.08]'
                }`}
              >
                <div className="relative shrink-0">
                  <div
                    className={`w-5 h-5 rounded-md ${av.bgClass} flex items-center justify-center text-[11px]`}
                  >
                    {av.emoji}
                  </div>
                  <span
                    className="w-2 h-2 rounded-full border border-[#16191F] absolute -bottom-0.5 -left-0.5"
                    style={{ backgroundColor: palette.fill }}
                  />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] font-bold text-[#ECEEF2] max-w-[62px] truncate">
                      {p?.name ?? 'لاعب'}
                    </span>
                    {isMe && (
                      <span className="text-[9px] font-bold text-[#E07A82]">
                        (أنت)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] tabular-nums">
                    <span className="font-bold text-amber-300">{pts} ن</span>
                    <span
                      className={
                        ball?.sunk
                          ? 'text-emerald-300 font-bold'
                          : ball?.gaveUp
                            ? 'text-rose-300 font-bold'
                            : 'text-[#9EA6B5]'
                      }
                    >
                      {ball?.sunk
                        ? `✓ ${strokes}`
                        : `${strokes}/${game.maxStrokesForHole}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Ultra-Compact Mobile Stage Info Row */}
        <div className="flex items-center justify-between gap-1.5 px-2 py-0.5 rounded-xl bg-[#1B1E26] border border-white/[0.08] text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#222630] font-extrabold text-[#ECEEF2] tabular-nums shrink-0">
              <Flag className="w-3 h-3 text-[#E07A82]" />
              <span>
                {game.currentHoleIndex + 1}/{game.totalHoles}
              </span>
            </span>
            <span className="font-display font-bold text-[#ECEEF2] truncate">
              {course.name}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0 tabular-nums">
            {windInfo && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-200 font-bold">
                <Wind className="w-3 h-3 text-sky-300" />
                <span
                  className="inline-block"
                  style={{ transform: `rotate(${windInfo.deg}deg)` }}
                  aria-hidden="true"
                >
                  →
                </span>
              </span>
            )}
            {turnRemainingSec !== null && (
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-extrabold ${
                  turnRemainingSec <= 5
                    ? 'bg-[#B83842]/25 text-[#F3D5D8] animate-pulse'
                    : 'bg-[#222630] text-[#D6DBE4]'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{turnRemainingSec} ث</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* CENTER PORTRAIT ARCADE STAGE (9:16 Tall Vertical Course filling viewport height!) */}
      <div className="flex-1 min-h-0 flex items-center justify-center relative overflow-hidden">
        <div className="relative h-full max-h-full aspect-[540/920] max-w-full flex items-center justify-center rounded-2xl bg-[#11151B] border border-white/[0.1] shadow-2xl overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => handlePointerUpOrCancel(e, false)}
            onPointerCancel={(e) => handlePointerUpOrCancel(e, true)}
            className={`w-full h-full block touch-none ${
              isPlacingBall
                ? 'cursor-crosshair'
                : isMyTurn
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-default'
            }`}
          />

          {/* Compact Aiming Power & Cancel Pill (top edge, never blocks start box) */}
          {dragState && !isPlacingBall && (
            <div className="pointer-events-none absolute top-2.5 inset-x-2.5 flex justify-center">
              <div className="px-2.5 py-1 rounded-xl bg-[#121418]/88 border border-white/[0.14] backdrop-blur-md text-[11px] font-bold text-[#ECEEF2] inline-flex items-center gap-2 shadow-lg tabular-nums">
                {dragState.canceled ? (
                  <span className="text-[#9EA6B5]">أفلت الآن لإلغاء الضربة</span>
                ) : (
                  <>
                    <Crosshair className="w-3.5 h-3.5 text-[#E07A82]" />
                    <span>القوة: {Math.round(dragState.power * 100)}%</span>
                    <div className="w-14 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          dragState.power < 0.45
                            ? 'bg-emerald-400'
                            : dragState.power < 0.78
                              ? 'bg-amber-400'
                              : 'bg-[#E07A82]'
                        }`}
                        style={{
                          width: `${Math.round(dragState.power * 100)}%`,
                        }}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Sleek Compact Between-Hole Results Bottom Sheet (keeps course visible above!) */}
          {game.phase === 'hole-summary' && lastHoleResult && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-2 sm:p-2.5 pt-8 flex justify-center bg-gradient-to-t from-[#0D1016]/82 via-[#0D1016]/32 to-transparent">
              <div className="pointer-events-auto w-full max-w-[356px] rounded-2xl bg-[#181B23]/96 border border-white/[0.14] backdrop-blur-md p-3 space-y-2.5 shadow-2xl">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/[0.07]">
                  <h3 className="font-display font-extrabold text-sm text-[#ECEEF2] truncate min-w-0">
                    {lastHoleResult.courseName}
                  </h3>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[10px] font-bold tabular-nums">
                    <Sparkles className="w-3 h-3" />
                    <span>نتائج الحفرة {lastHoleResult.holeIndex + 1}</span>
                  </span>
                </div>

                <div className="space-y-1 max-h-[24dvh] overflow-y-auto pl-0.5">
                  {game.playerOrder
                    .slice()
                    .sort((a, b) => {
                      const pa = lastHoleResult.pointsAwarded[a] ?? 0;
                      const pb = lastHoleResult.pointsAwarded[b] ?? 0;
                      if (pb !== pa) return pb - pa;
                      return (
                        (lastHoleResult.strokesByPlayer[a] ?? 99) -
                        (lastHoleResult.strokesByPlayer[b] ?? 99)
                      );
                    })
                    .map((pid, idx) => {
                      const p = playerMap[pid];
                      const av = getAvatarById(p?.avatarId ?? 'av1');
                      const strokes = lastHoleResult.strokesByPlayer[pid] ?? 0;
                      const earned = lastHoleResult.pointsAwarded[pid] ?? 0;
                      const sunk = lastHoleResult.sunkByPlayer[pid];
                      return (
                        <div
                          key={pid}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[#13161C]/90 border border-white/[0.06]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[11px] font-mono text-[#8B93A2] w-4 tabular-nums shrink-0">
                              {idx + 1}.
                            </span>
                            <div
                              className={`w-6 h-6 rounded-lg ${av.bgClass} flex items-center justify-center text-xs shrink-0`}
                            >
                              {av.emoji}
                            </div>
                            <div className="min-w-0 leading-tight">
                              <p className="text-xs font-bold text-[#ECEEF2] truncate">
                                {p?.name ?? 'لاعب'}
                              </p>
                              <p className="text-[10px] text-[#9EA6B5] truncate">
                                {sunk
                                  ? `${strokes} ضربات — ${getArabicGolfScoreLabel(strokes, lastHoleResult.par)}`
                                  : `بلغ الحد الأقصى (${strokes})`}
                              </p>
                            </div>
                          </div>
                          <div className="text-left shrink-0 tabular-nums">
                            {earned > 0 ? (
                              <span className="px-2 py-0.5 rounded-lg bg-amber-400/15 text-amber-300 text-xs font-extrabold">
                                +{earned} ن
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#8B93A2]">
                                0 ن
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>

                {isHost ? (
                  <button
                    type="button"
                    onClick={() => {
                      sound.click();
                      void onNextHole();
                    }}
                    className="w-full min-h-[38px] rounded-xl bg-[#B83842] hover:bg-[#C9444F] text-white font-display font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    {game.currentHoleIndex + 1 >= game.totalHoles
                      ? 'عرض النتائج النهائية'
                      : `الحفرة التالية (${game.currentHoleIndex + 2}/${game.totalHoles})`}
                  </button>
                ) : (
                  <p className="text-center text-[11px] text-[#9EA6B5] py-0.5">
                    جاري الانتقال للحفرة التالية تلقائياً...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP-ONLY Side Control & Standings Rail (keeps tall portrait course centered & full-height!) */}
      <aside className="hidden lg:flex lg:w-[300px] xl:w-[320px] shrink-0 flex-col gap-2.5 min-h-0 overflow-hidden">
        {/* Stage Header Card */}
        <div className="shrink-0 rounded-2xl bg-[#1B1E26] border border-white/[0.08] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#222630] text-xs font-extrabold text-[#ECEEF2] tabular-nums">
              <Flag className="w-3.5 h-3.5 text-[#E07A82]" />
              <span>
                حفرة {game.currentHoleIndex + 1} / {game.totalHoles}
              </span>
            </span>
            <span
              className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                course.difficulty === 'easy'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : course.difficulty === 'medium'
                    ? 'bg-amber-500/15 text-amber-300'
                    : 'bg-[#B83842]/20 text-[#F3D5D8]'
              }`}
            >
              {MINIGOLF_DIFFICULTY_LABELS[course.difficulty]}
            </span>
          </div>

          <div>
            <h2 className="font-display font-extrabold text-base text-[#ECEEF2] leading-snug">
              {course.name}
            </h2>
            <p className="text-xs text-[#9EA6B5] mt-0.5">{course.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span className="px-2 py-1 rounded-lg bg-amber-500/12 border border-amber-400/30 text-amber-200 font-bold">
              أقصى ضربات: {game.maxStrokesForHole}
            </span>
            {cupCount > 1 && (
              <span className="px-2 py-1 rounded-lg bg-emerald-500/12 border border-emerald-400/30 text-emerald-200 font-bold">
                حفرتان ({cupCount})
              </span>
            )}
            {windInfo && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/12 border border-sky-400/30 text-sky-200 font-bold">
                <Wind className="w-3 h-3 text-sky-300" />
                <span
                  className="inline-block"
                  style={{ transform: `rotate(${windInfo.deg}deg)` }}
                  aria-hidden="true"
                >
                  →
                </span>
                <span>{windInfo.strength}</span>
              </span>
            )}
            {turnRemainingSec !== null && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-extrabold ${
                  turnRemainingSec <= 5
                    ? 'bg-[#B83842]/25 text-[#F3D5D8] animate-pulse'
                    : 'bg-[#222630] text-[#D6DBE4]'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{turnRemainingSec} ث</span>
              </span>
            )}
          </div>
        </div>

        {/* Turn Status & Placement Controls Card */}
        <div className="shrink-0 rounded-2xl bg-[#1B1E26] border border-white/[0.08] p-3.5 space-y-2.5">
          <div className="text-xs leading-relaxed">
            {isPlacingBall ? (
              <p className="font-bold text-amber-200">
                المس داخل مربع البداية المتوهج لتثبيت كرتك والبدء فوراً
              </p>
            ) : isMyTurn ? (
              <p className="font-bold text-emerald-300">
                دورك الآن! اسحب للخلف للتصويب وأفلت للتسديد (ارجع للكرة لإلغاء الضربة)
              </p>
            ) : game.activeShot ? (
              <p className="text-[#9EA6B5]">
                جاري تنفيذ ضربة{' '}
                {playerMap[game.activeShot.shooterId]?.name ?? 'لاعب'}...
              </p>
            ) : game.lastEvent?.message ? (
              <p className="text-[#D6DBE4]">{game.lastEvent.message}</p>
            ) : (
              <p className="text-[#9EA6B5]">دور {activeTurnName} الآن...</p>
            )}
          </div>

          {canManualPlace && !isPlacingBall && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                setRepositioningMode(true);
              }}
              className="w-full min-h-[34px] px-3 rounded-xl bg-[#222630] hover:bg-[#2A2F3C] border border-white/[0.1] text-[#D6DBE4] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>تعديل موضع الانطلاق</span>
            </button>
          )}
        </div>

        {/* Scrollable Unlimited Players List (scales smoothly for 2, 5, 10+ players) */}
        <div className="flex-1 min-h-0 rounded-2xl bg-[#1B1E26] border border-white/[0.08] p-3 flex flex-col overflow-hidden">
          <div className="shrink-0 flex items-center justify-between pb-2 mb-2 border-b border-white/[0.06]">
            <span className="text-xs font-display font-bold text-[#ECEEF2]">
              اللاعبون ({game.playerOrder.length})
            </span>
            <span className="text-[11px] text-[#8B93A2]">النقاط والضربات</span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pl-0.5">
            {game.playerOrder.map((pid, idx) => {
              const p = playerMap[pid];
              const ball = game.balls[pid];
              const av = getAvatarById(p?.avatarId ?? 'av1');
              const palette = getMiniGolfBallColor(ball?.colorIndex ?? idx);
              const isTurn =
                game.phase === 'playing' && game.turnPlayerId === pid;
              const isMe = pid === currentPlayerId;
              const strokes = ball?.strokes ?? 0;
              const pts = game.totalPoints[pid] ?? 0;

              return (
                <div
                  key={pid}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all ${
                    isTurn
                      ? 'bg-[#B83842]/18 border-[#E07A82]/70'
                      : ball?.sunk
                        ? 'bg-emerald-500/10 border-emerald-400/35'
                        : 'bg-[#16191F] border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className={`w-8 h-8 rounded-xl ${av.bgClass} flex items-center justify-center text-sm`}
                      >
                        {av.emoji}
                      </div>
                      <span
                        className="w-3 h-3 rounded-full border-2 border-[#16191F] absolute -bottom-0.5 -left-0.5"
                        style={{ backgroundColor: palette.fill }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[#ECEEF2] truncate">
                          {p?.name ?? 'لاعب'}
                        </span>
                        {isMe && (
                          <span className="text-[10px] font-bold text-[#E07A82]">
                            (أنت)
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] tabular-nums ${
                          ball?.sunk
                            ? 'text-emerald-300 font-bold'
                            : ball?.gaveUp
                              ? 'text-rose-300 font-bold'
                              : 'text-[#9EA6B5]'
                        }`}
                      >
                        {ball?.sunk
                          ? `دخلت الحفرة ✓ (${strokes})`
                          : `ضربة ${strokes}/${game.maxStrokesForHole}`}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-left tabular-nums">
                    <span className="font-display font-extrabold text-sm text-amber-300">
                      {pts}
                    </span>
                    <span className="text-[10px] text-[#8B93A2] mr-0.5">ن</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* MOBILE-ONLY Slim Bottom Status Bar */}
      <div className="lg:hidden shrink-0 flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-[#1B1E26] border border-white/[0.08] min-h-[32px]">
        <div className="min-w-0 flex-1 text-[11px] text-[#D6DBE4] truncate">
          {isPlacingBall ? (
            <span className="font-bold text-amber-200">
              المس داخل مربع البداية المتوهج لتثبيت كرتك فوراً
            </span>
          ) : isMyTurn ? (
            <span className="font-bold text-emerald-300">
              دورك! اسحب للخلف للتصويب وأفلت للتسديد
            </span>
          ) : game.activeShot ? (
            <span className="text-[#9EA6B5]">
              جاري تنفيذ ضربة{' '}
              {playerMap[game.activeShot.shooterId]?.name ?? 'لاعب'}...
            </span>
          ) : game.lastEvent?.message ? (
            <span className="text-[#D6DBE4]">{game.lastEvent.message}</span>
          ) : (
            <span className="text-[#9EA6B5]">دور {activeTurnName} الآن...</span>
          )}
        </div>

        {canManualPlace && !isPlacingBall && (
          <button
            type="button"
            onClick={() => {
              sound.click();
              setRepositioningMode(true);
            }}
            className="shrink-0 min-h-[26px] px-2 rounded-lg bg-[#222630] hover:bg-[#2A2F3C] border border-white/[0.1] text-[#D6DBE4] text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <MapPin className="w-3 h-3 text-amber-300" />
            <span>تعديل</span>
          </button>
        )}
      </div>
    </div>
  );
}
