import {
  GOLF_BALL_RADIUS,
  GOLF_HOLE_RADIUS,
  GOLF_WALL_THICKNESS,
  GOLF_WORLD_H,
  GOLF_WORLD_W,
  getCourseHoles,
  getCourseStartZones,
  type GolfMovingGate,
  type GolfPoint,
  type GolfRect,
  type GolfSpinner,
  type GolfTriangleObstacle,
  type GolfZoneShape,
  type MiniGolfCourse,
} from '../data/miniGolfCourses';

/**
 * Deterministic Fixed-Timestep Multi-Ball Mini Golf Physics Engine (240Hz).
 * Supports:
 * - Tall 9:16 portrait course (540x920)
 * - Multi-ball rigid-body collisions (balls collide & push each other!)
 * - Outer bounds, straight brick walls, 45° triangle wedges, sawtooth walls, solid 2.5D props
 * - Moving gates & rotating candy-swirl pinwheel bumpers + rotating solid blades
 * - 8-direction conveyor/arrow tiles, slopes, and wind
 * - Organic blob & rect zones: grass, snow, slippery ice, sand, pink sticky, dark shadow, sludge, water
 * - Single-cup and twin-cup hole capture + multi-start-zone placement validation
 */

export const GOLF_FIXED_DT = 1 / 120;
export const GOLF_MAX_SHOT_SPEED = 1120;
export const GOLF_MIN_SHOT_SPEED = 95;
export const GOLF_STOP_THRESHOLD = 14.0;
export const GOLF_STOP_SPEED = GOLF_STOP_THRESHOLD;
export const GOLF_MAX_SIM_TIME_SEC = 7.5;
export const GOLF_HOLE_CAPTURE_SPEED = 470;
export const GOLF_MAX_CONVEYOR_SPEED = 270;
export const GOLF_CONVEYOR_ACCEL_SCALE = 0.92;

export type GolfTerrainType =
  | 'grass'
  | 'snow'
  | 'ice'
  | 'sand'
  | 'dark'
  | 'sludge'
  | 'pink'
  | 'water';

export interface GolfSimFrame {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  terrain: GolfTerrainType;
  /** Live positions of other active balls that moved/participated during this shot */
  others?: Record<string, { x: number; y: number; sunk?: boolean }>;
}

export interface GolfSimEvent {
  t: number;
  type:
    | 'wall'
    | 'ball'
    | 'bumper'
    | 'spinner'
    | 'portal'
    | 'sand'
    | 'sludge'
    | 'pink'
    | 'ice'
    | 'water'
    | 'hole'
    | 'lipout';
  x: number;
  y: number;
  intensity: number;
}

export interface GolfOtherBallOutcome {
  x: number;
  y: number;
  sunk: boolean;
  waterHazard: boolean;
  moved: boolean;
}

export interface GolfShotSimResult {
  frames: GolfSimFrame[];
  events: GolfSimEvent[];
  durationSec: number;
  simDurationMs: number;
  finalX: number;
  finalY: number;
  sunk: boolean;
  waterHazard: boolean;
  usedPortal: boolean;
  wallBounces: number;
  ballCollisions: number;
  /** Final state of every other ball that participated in the shot */
  otherBallsFinal: Record<string, GolfOtherBallOutcome>;
}

export function safeGolfFinite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function roundGolfCoord(value: number): number {
  return Math.round(value * 10) / 10;
}

function pointInPolygon(px: number, py: number, pts: GolfPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInZone(px: number, py: number, zone: GolfZoneShape): boolean {
  if (zone.kind === 'rect') {
    return (
      px >= zone.x &&
      px <= zone.x + zone.w &&
      py >= zone.y &&
      py <= zone.y + zone.h
    );
  }
  if (zone.kind === 'circle') {
    const dx = px - zone.x;
    const dy = py - zone.y;
    return dx * dx + dy * dy <= zone.r * zone.r;
  }
  if (zone.kind === 'blob') {
    return zone.points.length >= 3 && pointInPolygon(px, py, zone.points);
  }
  const nx = (px - zone.cx) / Math.max(1, zone.rx);
  const ny = (py - zone.cy) / Math.max(1, zone.ry);
  return nx * nx + ny * ny <= 1;
}

function pointInRect(px: number, py: number, rect: GolfRect): boolean {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

function pointInTriangle(px: number, py: number, tri: GolfTriangleObstacle): boolean {
  const [a, b, c] = tri.points;
  const v0x = c.x - a.x;
  const v0y = c.y - a.y;
  const v1x = b.x - a.x;
  const v1y = b.y - a.y;
  const v2x = px - a.x;
  const v2y = py - a.y;

  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;

  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-8) return false;
  const inv = 1 / denom;
  const u = (dot11 * dot02 - dot01 * dot12) * inv;
  const v = (dot00 * dot12 - dot01 * dot02) * inv;
  return u >= 0 && v >= 0 && u + v <= 1;
}

export function getMovingGateRectAt(gate: GolfMovingGate, clockSec: number): GolfRect {
  const omega = (Math.PI * 2) / Math.max(0.5, gate.periodSec || 3);
  const u = 0.5 + 0.5 * Math.sin(clockSec * omega + (gate.phase ?? 0));
  const cx = gate.x1 + (gate.x2 - gate.x1) * u;
  const cy = gate.y1 + (gate.y2 - gate.y1) * u;
  return {
    x: cx - gate.w / 2,
    y: cy - gate.h / 2,
    w: gate.w,
    h: gate.h,
  };
}

export function getSpinnerBarEndpoints(
  spinner: GolfSpinner,
  clockSec: number,
): { x1: number; y1: number; x2: number; y2: number; angle: number } {
  const angle = (spinner.phase ?? 0) + clockSec * spinner.angularSpeed;
  const dx = Math.cos(angle) * spinner.radius;
  const dy = Math.sin(angle) * spinner.radius;
  return {
    x1: spinner.x - dx,
    y1: spinner.y - dy,
    x2: spinner.x + dx,
    y2: spinner.y + dy,
    angle,
  };
}

export function sampleCourseTerrain(
  course: MiniGolfCourse,
  x: number,
  y: number,
): GolfTerrainType {
  // Check safe islands first (bridges/islands override underlying lakes)
  const onSafeIsland =
    course.safeIslands?.some((z) => pointInZone(x, y, z)) ?? false;

  if (!onSafeIsland && course.waterZones) {
    for (const z of course.waterZones) {
      if (pointInZone(x, y, z)) return 'water';
    }
  }
  if (course.sludgeZones) {
    for (const z of course.sludgeZones) {
      if (pointInZone(x, y, z)) return 'sludge';
    }
  }
  if (course.darkZones) {
    for (const z of course.darkZones) {
      if (pointInZone(x, y, z)) return 'dark';
    }
  }
  if (course.pinkZones) {
    for (const z of course.pinkZones) {
      if (pointInZone(x, y, z)) return 'pink';
    }
  }
  if (course.sandZones) {
    for (const z of course.sandZones) {
      if (pointInZone(x, y, z)) return 'sand';
    }
  }
  if (course.iceZones) {
    for (const z of course.iceZones) {
      if (pointInZone(x, y, z)) return 'ice';
    }
  }
  if (course.grassTerraces) {
    for (const terrace of course.grassTerraces) {
      if (pointInRect(x, y, terrace)) return 'grass';
    }
  }
  return course.theme === 'snow' ? 'snow' : 'grass';
}

export function sampleCourseAcceleration(
  course: MiniGolfCourse,
  x: number,
  y: number,
): {
  ax: number;
  ay: number;
  conveyorAx: number;
  conveyorAy: number;
  inConveyor: boolean;
} {
  let ax = course.wind?.x ?? 0;
  let ay = course.wind?.y ?? 0;
  let conveyorAx = 0;
  let conveyorAy = 0;
  let inConveyor = false;

  if (course.slopes) {
    for (const slope of course.slopes) {
      if (pointInRect(x, y, slope)) {
        conveyorAx += slope.fx;
        conveyorAy += slope.fy;
        inConveyor = true;
      }
    }
  }
  if (course.arrowZones) {
    for (const arrow of course.arrowZones) {
      if (pointInRect(x, y, arrow)) {
        conveyorAx += arrow.fx;
        conveyorAy += arrow.fy;
        inConveyor = true;
      }
    }
  }
  return { ax, ay, conveyorAx, conveyorAy, inConveyor };
}

function closestPointOnSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): GolfPoint {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  return { x: x1 + vx * t, y: y1 + vy * t };
}

function resolveCircleVsRect(
  state: { x: number; y: number; vx: number; vy: number },
  rect: GolfRect,
  radius: number,
  restitution: number,
): number {
  const closestX = Math.max(rect.x, Math.min(state.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(state.y, rect.y + rect.h));
  const dx = state.x - closestX;
  const dy = state.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) return 0;

  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    nx = dx / dist;
    ny = dy / dist;
    overlap = radius - dist;
  } else {
    const leftPen = Math.abs(state.x - rect.x);
    const rightPen = Math.abs(rect.x + rect.w - state.x);
    const topPen = Math.abs(state.y - rect.y);
    const bottomPen = Math.abs(rect.y + rect.h - state.y);
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === leftPen) {
      nx = -1;
      overlap = leftPen + radius;
    } else if (minPen === rightPen) {
      nx = 1;
      overlap = rightPen + radius;
    } else if (minPen === topPen) {
      ny = -1;
      overlap = topPen + radius;
    } else {
      ny = 1;
      overlap = bottomPen + radius;
    }
  }

  state.x += nx * (overlap + 0.05);
  state.y += ny * (overlap + 0.05);

  const vn = state.vx * nx + state.vy * ny;
  if (vn < 0) {
    state.vx -= (1 + restitution) * vn * nx;
    state.vy -= (1 + restitution) * vn * ny;
    return Math.abs(vn);
  }
  return 0;
}

function resolveCircleVsSegment(
  state: { x: number; y: number; vx: number; vy: number },
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfThickness: number,
  radius: number,
  restitution: number,
): number {
  const cp = closestPointOnSegment(state.x, state.y, x1, y1, x2, y2);
  const dx = state.x - cp.x;
  const dy = state.y - cp.y;
  const minDist = radius + halfThickness;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return 0;

  const dist = Math.sqrt(distSq);
  let nx = 0;
  let ny = -1;
  if (dist > 1e-5) {
    nx = dx / dist;
    ny = dy / dist;
  } else {
    const segDx = x2 - x1;
    const segDy = y2 - y1;
    const segLen = Math.hypot(segDx, segDy) || 1;
    nx = -segDy / segLen;
    ny = segDx / segLen;
  }

  const overlap = minDist - dist;
  state.x += nx * (overlap + 0.05);
  state.y += ny * (overlap + 0.05);

  const vn = state.vx * nx + state.vy * ny;
  if (vn < 0) {
    state.vx -= (1 + restitution) * vn * nx;
    state.vy -= (1 + restitution) * vn * ny;
    return Math.abs(vn);
  }
  return 0;
}

function resolveCircleVsTriangle(
  state: { x: number; y: number; vx: number; vy: number },
  tri: GolfTriangleObstacle,
  radius: number,
  restitution: number,
): number {
  const [a, b, c] = tri.points;
  const edges: [GolfPoint, GolfPoint][] = [
    [a, b],
    [b, c],
    [c, a],
  ];

  let bestDistSq = Number.POSITIVE_INFINITY;
  let bestCp: GolfPoint = a;
  let bestEdge: [GolfPoint, GolfPoint] = edges[0];

  for (const edge of edges) {
    const cp = closestPointOnSegment(
      state.x,
      state.y,
      edge[0].x,
      edge[0].y,
      edge[1].x,
      edge[1].y,
    );
    const dx = state.x - cp.x;
    const dy = state.y - cp.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestCp = cp;
      bestEdge = edge;
    }
  }

  const inside = pointInTriangle(state.x, state.y, tri);
  if (!inside && bestDistSq >= radius * radius) return 0;

  const dist = Math.sqrt(bestDistSq);
  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (inside || dist < 1e-5) {
    const cx = (a.x + b.x + c.x) / 3;
    const cy = (a.y + b.y + c.y) / 3;
    const ex = bestEdge[1].x - bestEdge[0].x;
    const ey = bestEdge[1].y - bestEdge[0].y;
    const len = Math.hypot(ex, ey) || 1;
    nx = -ey / len;
    ny = ex / len;
    if (nx * (bestCp.x - cx) + ny * (bestCp.y - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    overlap = inside ? dist + radius : radius;
  } else {
    nx = (state.x - bestCp.x) / dist;
    ny = (state.y - bestCp.y) / dist;
    overlap = radius - dist;
  }

  state.x += nx * (overlap + 0.06);
  state.y += ny * (overlap + 0.06);

  const vn = state.vx * nx + state.vy * ny;
  if (vn < 0) {
    state.vx -= (1 + restitution) * vn * nx;
    state.vy -= (1 + restitution) * vn * ny;
    return Math.abs(vn);
  }
  return 0;
}

function resolveCircleVsCircle(
  state: { x: number; y: number; vx: number; vy: number },
  cx: number,
  cy: number,
  cr: number,
  radius: number,
  restitution: number,
): number {
  const dx = state.x - cx;
  const dy = state.y - cy;
  const minDist = cr + radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return 0;

  const dist = Math.sqrt(distSq) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  state.x += nx * (overlap + 0.1);
  state.y += ny * (overlap + 0.1);

  const vn = state.vx * nx + state.vy * ny;
  if (vn < 0) {
    state.vx -= (1 + restitution) * vn * nx;
    state.vy -= (1 + restitution) * vn * ny;
    return Math.abs(vn);
  }
  return 0;
}

/**
 * Checks whether (x, y) is a valid ball placement point inside ANY of the course's start zones
 * (strictly inside a checkered start pad with margin, and clear of obstacles & water).
 */
export function isValidStartPlacementPoint(
  course: MiniGolfCourse,
  x: number,
  y: number,
): boolean {
  const pad = GOLF_BALL_RADIUS + 2;
  const zones = getCourseStartZones(course);
  const insideAnyZone = zones.some(
    (sz) =>
      x >= sz.x + pad &&
      x <= sz.x + sz.w - pad &&
      y >= sz.y + pad &&
      y <= sz.y + sz.h - pad,
  );
  if (!insideAnyZone) {
    return false;
  }

  const minX = GOLF_WALL_THICKNESS + GOLF_BALL_RADIUS;
  const maxX = GOLF_WORLD_W - GOLF_WALL_THICKNESS - GOLF_BALL_RADIUS;
  const minY = GOLF_WALL_THICKNESS + GOLF_BALL_RADIUS;
  const maxY = GOLF_WORLD_H - GOLF_WALL_THICKNESS - GOLF_BALL_RADIUS;
  if (x < minX || x > maxX || y < minY || y > maxY) return false;

  if (sampleCourseTerrain(course, x, y) === 'water') return false;

  if (course.rectObstacles) {
    for (const r of course.rectObstacles) {
      const cx = Math.max(r.x, Math.min(x, r.x + r.w));
      const cy = Math.max(r.y, Math.min(y, r.y + r.h));
      if (Math.hypot(x - cx, y - cy) < GOLF_BALL_RADIUS + 2) return false;
    }
  }
  if (course.triangleObstacles) {
    for (const tri of course.triangleObstacles) {
      if (pointInTriangle(x, y, tri)) return false;
      const [a, b, c] = tri.points;
      const edges: [GolfPoint, GolfPoint][] = [
        [a, b],
        [b, c],
        [c, a],
      ];
      for (const [p1, p2] of edges) {
        const cp = closestPointOnSegment(x, y, p1.x, p1.y, p2.x, p2.y);
        if (Math.hypot(x - cp.x, y - cp.y) < GOLF_BALL_RADIUS + 2) return false;
      }
    }
  }
  if (course.bumpers) {
    for (const b of course.bumpers) {
      if (Math.hypot(x - b.x, y - b.y) < b.r + GOLF_BALL_RADIUS + 2) return false;
    }
  }
  if (course.spinners) {
    for (const sp of course.spinners) {
      if (Math.hypot(x - sp.x, y - sp.y) < sp.radius + GOLF_BALL_RADIUS + 4) {
        return false;
      }
    }
  }
  if (course.props) {
    for (const pr of course.props) {
      if (!pr.solid) continue;
      const r = pr.radius ?? 14;
      if (Math.hypot(x - pr.x, y - pr.y) < r + GOLF_BALL_RADIUS + 2) return false;
    }
  }
  return true;
}

/**
 * Clamps a candidate pointer point into the NEAREST course start zone (supports dual start zones!).
 */
export function clampStartPlacementPoint(
  course: MiniGolfCourse,
  rawX: number,
  rawY: number,
): GolfPoint {
  const pad = GOLF_BALL_RADIUS + 2;
  const zones = getCourseStartZones(course);

  let bestZone = zones[0];
  let bestDist = Infinity;
  for (const sz of zones) {
    const clampedX = Math.max(sz.x, Math.min(sz.x + sz.w, rawX));
    const clampedY = Math.max(sz.y, Math.min(sz.y + sz.h, rawY));
    const d = Math.hypot(rawX - clampedX, rawY - clampedY);
    if (d < bestDist) {
      bestDist = d;
      bestZone = sz;
    }
  }

  const minX = Math.min(bestZone.x + pad, bestZone.x + bestZone.w / 2);
  const maxX = Math.max(bestZone.x + bestZone.w - pad, bestZone.x + bestZone.w / 2);
  const minY = Math.min(bestZone.y + pad, bestZone.y + bestZone.h / 2);
  const maxY = Math.max(bestZone.y + bestZone.h - pad, bestZone.y + bestZone.h / 2);

  const cx = Math.max(minX, Math.min(maxX, rawX));
  const cy = Math.max(minY, Math.min(maxY, rawY));

  if (isValidStartPlacementPoint(course, cx, cy)) {
    return { x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10 };
  }
  return { x: course.tee.x, y: course.tee.y };
}

interface SimBallBody {
  id: string;
  isShooter: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  awoken: boolean;
  moved: boolean;
  sunk: boolean;
  waterHazard: boolean;
  portalCooldown: number;
  lowSpeedDuration: number;
  lastTerrain: GolfTerrainType;
}

export interface GolfSurfaceFriction {
  linearDrag: number;
  dampingRate: number;
  speedViscous: number;
  lowSpeedGrip: number;
}

export const GOLF_SURFACE_FRICTION: Record<
  Exclude<GolfTerrainType, 'water'>,
  GolfSurfaceFriction
> = {
  // Grounded Billiards/Golf turf rolling friction: punchy launch (~650px max), firm rolling decay, crisp full stop (no skating)
  grass: { linearDrag: 225, dampingRate: 1.05, speedViscous: 0.00030, lowSpeedGrip: 145 },
  // Grounded crisp snow turf (distinct feel, clean deceleration, never endless gliding)
  snow: { linearDrag: 185, dampingRate: 0.85, speedViscous: 0.00024, lowSpeedGrip: 110 },
  // Low-friction slip STRICTLY inside actual iceZones bounds
  ice: { linearDrag: 26, dampingRate: 0.18, speedViscous: 0.00007, lowSpeedGrip: 8 },
  // Heavy drag traps (sand/stardust, dark shadow, pink sticky, sludge)
  sand: { linearDrag: 440, dampingRate: 3.8, speedViscous: 0.00068, lowSpeedGrip: 120 },
  dark: { linearDrag: 470, dampingRate: 4.1, speedViscous: 0.00072, lowSpeedGrip: 125 },
  pink: { linearDrag: 490, dampingRate: 4.4, speedViscous: 0.00078, lowSpeedGrip: 130 },
  sludge: { linearDrag: 550, dampingRate: 5.2, speedViscous: 0.00085, lowSpeedGrip: 145 },
};

function getTerrainDrag(terrain: GolfTerrainType): GolfSurfaceFriction {
  if (terrain === 'water') return GOLF_SURFACE_FRICTION.grass;
  return GOLF_SURFACE_FRICTION[terrain];
}

/**
 * Runs a complete deterministic multi-ball shot simulation from launch until all balls settle, sink, or hit water.
 * Mirrors Lamma Billiards' fixed timestep + dynamic sub-stepping & grounded rolling friction feel.
 */
export function simulateMiniGolfShot(
  course: MiniGolfCourse,
  params: {
    startX: number;
    startY: number;
    angle: number;
    power: number;
    clockStartSec: number;
    /** Snapshot of other placed, unsunk balls on the hole for elastic ball-to-ball collisions */
    otherBalls?: Record<string, { x: number; y: number }>;
  },
): GolfShotSimResult {
  const clampedPower = Math.max(0.05, Math.min(1, params.power));
  // Billiards progressive power curve: precise gentle control at low pull, strong drive at high pull
  const curvedPower = Math.pow(clampedPower, 1.1);
  const initialSpeed =
    GOLF_MIN_SHOT_SPEED +
    curvedPower * (GOLF_MAX_SHOT_SPEED - GOLF_MIN_SHOT_SPEED);

  const minX = GOLF_WALL_THICKNESS + GOLF_BALL_RADIUS;
  const maxX = GOLF_WORLD_W - GOLF_WALL_THICKNESS - GOLF_BALL_RADIUS;
  const minY = GOLF_WALL_THICKNESS + GOLF_BALL_RADIUS;
  const maxY = GOLF_WORLD_H - GOLF_WALL_THICKNESS - GOLF_BALL_RADIUS;

  const shooter: SimBallBody = {
    id: '__shooter__',
    isShooter: true,
    startX: params.startX,
    startY: params.startY,
    x: params.startX,
    y: params.startY,
    vx: Math.cos(params.angle) * initialSpeed,
    vy: Math.sin(params.angle) * initialSpeed,
    awoken: true,
    moved: true,
    sunk: false,
    waterHazard: false,
    portalCooldown: 0,
    lowSpeedDuration: 0,
    lastTerrain: sampleCourseTerrain(course, params.startX, params.startY),
  };

  const bodies: SimBallBody[] = [shooter];
  if (params.otherBalls) {
    const sortedIds = Object.keys(params.otherBalls).sort();
    for (const id of sortedIds) {
      const ob = params.otherBalls[id];
      if (!ob) continue;
      const ox = safeGolfFinite(ob.x, course.tee.x);
      const oy = safeGolfFinite(ob.y, course.tee.y);
      bodies.push({
        id,
        isShooter: false,
        startX: ox,
        startY: oy,
        x: ox,
        y: oy,
        vx: 0,
        vy: 0,
        awoken: false,
        moved: false,
        sunk: false,
        waterHazard: false,
        portalCooldown: 0,
        lowSpeedDuration: 0,
        lastTerrain: sampleCourseTerrain(course, ox, oy),
      });
    }
  }

  const snapshotOthers = ():
    | Record<string, { x: number; y: number; sunk?: boolean }>
    | undefined => {
    if (bodies.length <= 1) return undefined;
    let anyMoved = false;
    const map: Record<string, { x: number; y: number; sunk?: boolean }> = {};
    for (let i = 1; i < bodies.length; i++) {
      const b = bodies[i];
      if (b.moved) {
        anyMoved = true;
        map[b.id] = { x: b.x, y: b.y, sunk: b.sunk };
      }
    }
    return anyMoved ? map : undefined;
  };

  const frames: GolfSimFrame[] = [
    {
      t: 0,
      x: shooter.x,
      y: shooter.y,
      vx: shooter.vx,
      vy: shooter.vy,
      terrain: shooter.lastTerrain,
    },
  ];
  const events: GolfSimEvent[] = [];

  let t = 0;
  let wallBounces = 0;
  let ballCollisions = 0;
  let usedPortal = false;
  let lastWallSoundT = -1;
  let lastBallSoundT = -1;
  let lastBumperSoundT = -1;
  let lastSpinnerSoundT = -1;

  const sampleEverySteps = 2; // 60Hz sampled trajectory frames from 120Hz outer ticks (with 2x-6x dynamic sub-stepping = 240Hz-720Hz)
  let step = 0;

  while (t < GOLF_MAX_SIM_TIME_SEC) {
    step++;
    const tickStartT = (step - 1) * GOLF_FIXED_DT;
    t = step * GOLF_FIXED_DT;

    // Dynamic sub-stepping matching Billiards physics (240Hz-720Hz effective, zero tunneling!)
    let peakSpeed = 0;
    for (const b of bodies) {
      if (b.sunk || b.waterHazard || !b.awoken) continue;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > peakSpeed) peakSpeed = sp;
    }
    const subSteps = peakSpeed > 820 ? 6 : peakSpeed > 420 ? 4 : 2;
    const subDt = GOLF_FIXED_DT / subSteps;

    let maxWallImpact = 0;
    let maxBallImpact = 0;
    let ballImpactPt: GolfPoint | null = null;
    let maxBumperImpact = 0;
    let maxSpinnerImpact = 0;
    let wallImpactPt: GolfPoint = { x: shooter.x, y: shooter.y };
    let bumperImpactPt: GolfPoint = { x: shooter.x, y: shooter.y };
    let spinnerImpactPt: GolfPoint = { x: shooter.x, y: shooter.y };

    const ballDiameter = GOLF_BALL_RADIUS * 2;
    const ballDiamSq = ballDiameter * ballDiameter;

    // 0. Apply ALL external forces & surface friction/damping STRICTLY ONCE per fixed timestep (GOLF_FIXED_DT).
    // Sub-steps below are reserved purely for position advancement, collision resolution & tunneling prevention!
    const courseHoles = getCourseHoles(course);
    for (const b of bodies) {
      if (b.sunk || b.waterHazard || !b.awoken) continue;
      if (b.portalCooldown > 0) {
        b.portalCooldown = Math.max(0, b.portalCooldown - GOLF_FIXED_DT);
      }

      const terrain = sampleCourseTerrain(course, b.x, b.y);
      if (terrain === 'water') {
        b.waterHazard = true;
        b.vx = 0;
        b.vy = 0;
        b.awoken = false;
        events.push({ t, type: 'water', x: b.x, y: b.y, intensity: 1 });
        continue;
      }

      if (terrain !== b.lastTerrain) {
        if (b.isShooter) {
          if (terrain === 'sand') {
            events.push({ t, type: 'sand', x: b.x, y: b.y, intensity: 0.65 });
          } else if (terrain === 'sludge') {
            events.push({ t, type: 'sludge', x: b.x, y: b.y, intensity: 0.85 });
          } else if (terrain === 'pink') {
            events.push({ t, type: 'pink', x: b.x, y: b.y, intensity: 0.8 });
          } else if (terrain === 'ice') {
            events.push({ t, type: 'ice', x: b.x, y: b.y, intensity: 0.5 });
          }
        }
        b.lastTerrain = terrain;
      }

      const { ax, ay, conveyorAx, conveyorAy, inConveyor } =
        sampleCourseAcceleration(course, b.x, b.y);

      // Wind force (once per fixed tick)
      if (ax !== 0 || ay !== 0) {
        b.vx += ax * GOLF_FIXED_DT;
        b.vy += ay * GOLF_FIXED_DT;
      }

      // Conveyor / arrow tile guidance (once per fixed tick, brisk responsive push capped at GOLF_MAX_CONVEYOR_SPEED)
      if (inConveyor) {
        const forceMag = Math.hypot(conveyorAx, conveyorAy);
        if (forceMag > 1) {
          const ux = conveyorAx / forceMag;
          const uy = conveyorAy / forceMag;
          const targetSpeed = Math.min(
            GOLF_MAX_CONVEYOR_SPEED,
            Math.max(175, 130 + forceMag * 0.45),
          );
          const effectiveAccel = forceMag * GOLF_CONVEYOR_ACCEL_SCALE;
          const velAlong = b.vx * ux + b.vy * uy;
          const lateralVx = b.vx - velAlong * ux;
          const lateralVy = b.vy - velAlong * uy;

          let nextAlong = velAlong;
          if (velAlong < targetSpeed) {
            const accelStep = Math.min(
              targetSpeed - velAlong,
              effectiveAccel * GOLF_FIXED_DT,
            );
            nextAlong = velAlong + accelStep;
          }
          const curSpeed = Math.hypot(b.vx, b.vy);
          const lateralBlend =
            curSpeed <= targetSpeed * 1.65
              ? Math.exp(-3.1 * GOLF_FIXED_DT)
              : Math.exp(-1.1 * GOLF_FIXED_DT);
          b.vx = nextAlong * ux + lateralVx * lateralBlend;
          b.vy = nextAlong * uy + lateralVy * lateralBlend;
        }
      }

      // Gentle cup rim gravity pull (once per fixed tick)
      for (const cup of courseHoles) {
        const hdx = cup.x - b.x;
        const hdy = cup.y - b.y;
        const holeDist = Math.hypot(hdx, hdy);
        if (holeDist > 0.5 && holeDist < GOLF_HOLE_RADIUS + 4.5) {
          const pull = 310 * (1 - holeDist / (GOLF_HOLE_RADIUS + 4.5));
          b.vx += (hdx / holeDist) * pull * GOLF_FIXED_DT;
          b.vy += (hdy / holeDist) * pull * GOLF_FIXED_DT;
        }
      }

      // Surface-specific rolling friction & velocity damping (applied ONCE per fixed tick!)
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 0.001) {
        const { linearDrag, dampingRate, speedViscous, lowSpeedGrip } =
          getTerrainDrag(terrain);
        const insideActiveConveyor = inConveyor && speed <= GOLF_MAX_CONVEYOR_SPEED * 1.08;
        // Let active conveyor tiles carry the ball smoothly at target speed while damping fast entries
        // and applying full grounded turf rolling resistance immediately once off-conveyor.
        const effectiveLinearDrag = insideActiveConveyor
          ? linearDrag * 0.06
          : inConveyor
            ? linearDrag * 0.42
            : linearDrag;
        const effectiveDamping = insideActiveConveyor ? dampingRate * 0.12 : dampingRate;
        const dragFactor = Math.exp(
          -(effectiveDamping + speedViscous * speed) * GOLF_FIXED_DT,
        );
        // Grounded billiards-style progressive roll-out grip prevents slow skating & micro-creep
        const lowSpeedBoost =
          !inConveyor && speed < 72 ? (1 - speed / 72) * lowSpeedGrip : 0;
        const nextSpeed =
          speed * dragFactor - (effectiveLinearDrag + lowSpeedBoost) * GOLF_FIXED_DT;
        if (nextSpeed <= GOLF_STOP_THRESHOLD && !inConveyor) {
          b.vx = 0;
          b.vy = 0;
        } else if (nextSpeed <= 0.5) {
          b.vx = 0;
          b.vy = 0;
        } else {
          const ratio = nextSpeed / speed;
          b.vx *= ratio;
          b.vy *= ratio;
        }
      }
    }

    // Dynamic sub-steps strictly for continuous position integration, collisions & anti-tunneling
    for (let sub = 0; sub < subSteps; sub++) {
      const subT = tickStartT + (sub + 1) * subDt;
      const clockSec = params.clockStartSec + subT;

      // 1. Advance positions & check water hazards along the continuous path
      for (const b of bodies) {
        if (b.sunk || b.waterHazard || !b.awoken) continue;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;

        if (sampleCourseTerrain(course, b.x, b.y) === 'water') {
          b.waterHazard = true;
          b.vx = 0;
          b.vy = 0;
          b.awoken = false;
          events.push({ t: subT, type: 'water', x: b.x, y: b.y, intensity: 1 });
        }
      }

      // 2. Anti-tunneling collision resolution (2 solver passes per sub-step!)
      for (let pass = 0; pass < 2; pass++) {
        // 2a. Pairwise Ball-to-Ball Elastic Collisions (Billiards clack!)
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          if (a.sunk || a.waterHazard) continue;
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            if (b.sunk || b.waterHazard) continue;
            if (!a.awoken && !b.awoken) continue;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            if (distSq >= ballDiamSq) continue;
            if (!a.moved && !b.moved && distSq < 4) continue;

            const dist = Math.sqrt(distSq);
            let nx = 1;
            let ny = 0;
            if (dist > 1e-4) {
              nx = dx / dist;
              ny = dy / dist;
            } else {
              const spA = Math.hypot(a.vx, a.vy);
              if (spA > 1e-3) {
                nx = a.vx / spA;
                ny = a.vy / spA;
              }
            }

            const overlap = ballDiameter - dist;
            const sep = overlap * 0.5 + 0.02;
            a.x -= nx * sep;
            a.y -= ny * sep;
            b.x += nx * sep;
            b.y += ny * sep;

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) {
              const restitution = 0.94;
              const impulse = (-(1 + restitution) * velAlongNormal) * 0.5;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;

              a.awoken = true;
              b.awoken = true;
              a.moved = true;
              b.moved = true;
              a.lowSpeedDuration = 0;
              b.lowSpeedDuration = 0;

              const impact = Math.abs(velAlongNormal);
              if (impact > maxBallImpact) {
                maxBallImpact = impact;
                ballImpactPt = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
              }
            }
          }
        }

        // 2b. Course Geometry Collisions for every awoken ball
        for (const b of bodies) {
          if (b.sunk || b.waterHazard || !b.awoken) continue;

          // Outer boundaries (Billiards 0.84 cushion restitution)
          if (b.x < minX) {
            b.x = minX;
            if (b.vx < 0) {
              const imp = Math.abs(b.vx);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
              b.vx = -b.vx * 0.84;
            }
          } else if (b.x > maxX) {
            b.x = maxX;
            if (b.vx > 0) {
              const imp = Math.abs(b.vx);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
              b.vx = -b.vx * 0.84;
            }
          }

          if (b.y < minY) {
            b.y = minY;
            if (b.vy < 0) {
              const imp = Math.abs(b.vy);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
              b.vy = -b.vy * 0.84;
            }
          } else if (b.y > maxY) {
            b.y = maxY;
            if (b.vy > 0) {
              const imp = Math.abs(b.vy);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
              b.vy = -b.vy * 0.84;
            }
          }

          // Rectangular brick walls
          if (course.rectObstacles) {
            for (const rect of course.rectObstacles) {
              const imp = resolveCircleVsRect(b, rect, GOLF_BALL_RADIUS, 0.84);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
            }
          }

          // Triangle brick wedges & 45° beveled corners
          if (course.triangleObstacles) {
            for (const tri of course.triangleObstacles) {
              const imp = resolveCircleVsTriangle(b, tri, GOLF_BALL_RADIUS, 0.84);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
            }
          }

          // Angled segment walls
          if (course.segmentWalls) {
            for (const seg of course.segmentWalls) {
              const imp = resolveCircleVsSegment(
                b,
                seg.x1,
                seg.y1,
                seg.x2,
                seg.y2,
                (seg.thickness ?? 14) / 2,
                GOLF_BALL_RADIUS,
                0.84,
              );
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
            }
          }

          // Moving gates
          if (course.movingGates) {
            for (const gate of course.movingGates) {
              const gRect = getMovingGateRectAt(gate, clockSec);
              const imp = resolveCircleVsRect(b, gRect, GOLF_BALL_RADIUS, 0.86);
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
            }
          }

          // Solid 2.5D environmental props
          if (course.props) {
            for (const pr of course.props) {
              if (!pr.solid) continue;
              const imp = resolveCircleVsCircle(
                b,
                pr.x,
                pr.y,
                pr.radius ?? 14,
                GOLF_BALL_RADIUS,
                0.8,
              );
              if (imp > maxWallImpact) {
                maxWallImpact = imp;
                wallImpactPt = { x: b.x, y: b.y };
              }
            }
          }

          // Static circular bumpers
          if (course.bumpers) {
            for (const bumper of course.bumpers) {
              const imp = resolveCircleVsCircle(
                b,
                bumper.x,
                bumper.y,
                bumper.r,
                GOLF_BALL_RADIUS,
                bumper.boost ?? 1.18,
              );
              if (imp > maxBumperImpact) {
                maxBumperImpact = imp;
                bumperImpactPt = { x: b.x, y: b.y };
              }
            }
          }

          // Rotating spinners (pinwheel kick bumpers & rotating solid blades)
          if (course.spinners) {
            for (const spinner of course.spinners) {
              if (spinner.kind === 'pinwheel') {
                const dx = b.x - spinner.x;
                const dy = b.y - spinner.y;
                const minDist = spinner.radius + GOLF_BALL_RADIUS;
                const distSq = dx * dx + dy * dy;
                if (distSq < minDist * minDist) {
                  const dist = Math.sqrt(distSq) || 0.001;
                  const nx = dx / dist;
                  const ny = dy / dist;
                  b.x = spinner.x + nx * (minDist + 0.3);
                  b.y = spinner.y + ny * (minDist + 0.3);

                  const vn = b.vx * nx + b.vy * ny;
                  if (vn < 0) {
                    b.vx -= 1.95 * vn * nx;
                    b.vy -= 1.95 * vn * ny;
                  }
                  const kick = spinner.kickSpeed ?? 260;
                  const spinDir = spinner.angularSpeed >= 0 ? 1 : -1;
                  const tx = -ny * spinDir;
                  const ty = nx * spinDir;
                  b.vx += nx * kick * 0.7 + tx * kick * 0.5;
                  b.vy += ny * kick * 0.7 + ty * kick * 0.5;
                  const sp = Math.hypot(b.vx, b.vy);
                  if (sp > GOLF_MAX_SHOT_SPEED * 1.1) {
                    const cap = (GOLF_MAX_SHOT_SPEED * 1.1) / sp;
                    b.vx *= cap;
                    b.vy *= cap;
                  }
                  if (kick > maxSpinnerImpact) {
                    maxSpinnerImpact = kick;
                    spinnerImpactPt = { x: b.x, y: b.y };
                  }
                }
              } else {
                const bar = getSpinnerBarEndpoints(spinner, clockSec);
                const imp = resolveCircleVsSegment(
                  b,
                  bar.x1,
                  bar.y1,
                  bar.x2,
                  bar.y2,
                  (spinner.thickness ?? 14) / 2,
                  GOLF_BALL_RADIUS,
                  0.92,
                );
                if (imp > 0) {
                  const rx = b.x - spinner.x;
                  const ry = b.y - spinner.y;
                  b.vx += -ry * spinner.angularSpeed * 0.45;
                  b.vy += rx * spinner.angularSpeed * 0.45;
                  if (imp + 90 > maxSpinnerImpact) {
                    maxSpinnerImpact = imp + 90;
                    spinnerImpactPt = { x: b.x, y: b.y };
                  }
                }
              }
            }
          }
        }
      }

      // 3. Portals & Hole Capture inside sub-step so fast shots never skip over a cup!
      for (const b of bodies) {
        if (b.sunk || b.waterHazard || !b.awoken) continue;

        if (course.portals && b.portalCooldown <= 0) {
          for (const portal of course.portals) {
            if (!portal.targetId) continue;
            const dx = b.x - portal.x;
            const dy = b.y - portal.y;
            const triggerR = portal.r + GOLF_BALL_RADIUS * 0.35;
            if (dx * dx + dy * dy <= triggerR * triggerR) {
              const dest = course.portals.find((p) => p.id === portal.targetId);
              if (dest) {
                const inSpeed = Math.max(165, Math.hypot(b.vx, b.vy));
                const outSpeed = Math.min(
                  GOLF_MAX_SHOT_SPEED * 0.92,
                  inSpeed * (portal.exitSpeedMultiplier ?? 1),
                );
                const outAngle =
                  portal.exitAngle !== undefined
                    ? portal.exitAngle
                    : Math.atan2(b.vy, b.vx);
                const offset = dest.r * 0.35;
                b.x = Math.max(minX, Math.min(maxX, dest.x + Math.cos(outAngle) * offset));
                b.y = Math.max(minY, Math.min(maxY, dest.y + Math.sin(outAngle) * offset));
                b.vx = Math.cos(outAngle) * outSpeed;
                b.vy = Math.sin(outAngle) * outSpeed;
                b.portalCooldown = 0.28;
                if (b.isShooter) usedPortal = true;
                events.push({ t: subT, type: 'portal', x: dest.x, y: dest.y, intensity: 1 });
                frames.push({
                  t: subT,
                  x: shooter.x,
                  y: shooter.y,
                  vx: shooter.vx,
                  vy: shooter.vy,
                  terrain: sampleCourseTerrain(course, shooter.x, shooter.y),
                  others: snapshotOthers(),
                });
                break;
              }
            }
          }
        }

        const curSpeed = Math.hypot(b.vx, b.vy);
        for (const cup of courseHoles) {
          const hdx = cup.x - b.x;
          const hdy = cup.y - b.y;
          const holeDist = Math.hypot(hdx, hdy);

          if (holeDist < GOLF_HOLE_RADIUS - 1.5) {
            if (curSpeed <= GOLF_HOLE_CAPTURE_SPEED) {
              b.sunk = true;
              b.x = cup.x;
              b.y = cup.y;
              b.vx = 0;
              b.vy = 0;
              b.awoken = false;
              events.push({
                t: subT,
                type: 'hole',
                x: cup.x,
                y: cup.y,
                intensity: 1,
              });
              break;
            } else {
              b.vx *= 0.86;
              b.vy *= 0.86;
              if (subT - lastWallSoundT > 0.14) {
                lastWallSoundT = subT;
                events.push({ t: subT, type: 'lipout', x: b.x, y: b.y, intensity: 0.7 });
              }
            }
          }
        }
      }
    }

    if (maxBallImpact > 14 && ballImpactPt && t - lastBallSoundT > 0.045) {
      ballCollisions++;
      lastBallSoundT = t;
      events.push({
        t,
        type: 'ball',
        x: ballImpactPt.x,
        y: ballImpactPt.y,
        intensity: Math.min(1, maxBallImpact / 500),
      });
    }

    if (maxWallImpact > 35 && t - lastWallSoundT > 0.06) {
      wallBounces++;
      lastWallSoundT = t;
      events.push({
        t,
        type: 'wall',
        x: wallImpactPt.x,
        y: wallImpactPt.y,
        intensity: Math.min(1, maxWallImpact / 550),
      });
    }

    if (maxBumperImpact > 20 && t - lastBumperSoundT > 0.07) {
      lastBumperSoundT = t;
      events.push({
        t,
        type: 'bumper',
        x: bumperImpactPt.x,
        y: bumperImpactPt.y,
        intensity: Math.min(1, maxBumperImpact / 450),
      });
    }

    if (maxSpinnerImpact > 20 && t - lastSpinnerSoundT > 0.08) {
      lastSpinnerSoundT = t;
      events.push({
        t,
        type: 'spinner',
        x: spinnerImpactPt.x,
        y: spinnerImpactPt.y,
        intensity: Math.min(1, maxSpinnerImpact / 420),
      });
    }

    // 4. Clean Billiards-style full-stop check (instant crisp stop off-conveyor; wall-pinned conveyor safeguard)
    let anyBallStillMoving = false;
    for (const b of bodies) {
      if (b.sunk || b.waterHazard || !b.awoken) continue;
      const curSpeed = Math.hypot(b.vx, b.vy);
      const { conveyorAx, conveyorAy, inConveyor } = sampleCourseAcceleration(
        course,
        b.x,
        b.y,
      );
      const convForceMag = Math.hypot(conveyorAx, conveyorAy);
      if (curSpeed <= GOLF_STOP_SPEED) {
        if (!inConveyor || convForceMag < 60) {
          b.vx = 0;
          b.vy = 0;
          b.awoken = false;
        } else {
          b.lowSpeedDuration += GOLF_FIXED_DT;
          if (b.lowSpeedDuration >= 0.22) {
            b.vx = 0;
            b.vy = 0;
            b.awoken = false;
          } else {
            anyBallStillMoving = true;
          }
        }
      } else {
        b.lowSpeedDuration = 0;
        anyBallStillMoving = true;
      }
    }

    if (step % sampleEverySteps === 0) {
      frames.push({
        t,
        x: shooter.x,
        y: shooter.y,
        vx: shooter.vx,
        vy: shooter.vy,
        terrain: sampleCourseTerrain(course, shooter.x, shooter.y),
        others: snapshotOthers(),
      });
    }

    if (!anyBallStillMoving) {
      frames.push({
        t,
        x: shooter.x,
        y: shooter.y,
        vx: 0,
        vy: 0,
        terrain: sampleCourseTerrain(course, shooter.x, shooter.y),
        others: snapshotOthers(),
      });
      break;
    }
  }

  // Ensure final rest frame is recorded
  const lastFrame = frames[frames.length - 1];
  if (!lastFrame || lastFrame.x !== shooter.x || lastFrame.y !== shooter.y) {
    frames.push({
      t,
      x: shooter.x,
      y: shooter.y,
      vx: 0,
      vy: 0,
      terrain: sampleCourseTerrain(course, shooter.x, shooter.y),
      others: snapshotOthers(),
    });
  }

  // Final safety check for water at rest point for all moved balls
  for (const b of bodies) {
    if (!b.sunk && !b.waterHazard && b.moved && sampleCourseTerrain(course, b.x, b.y) === 'water') {
      b.waterHazard = true;
      events.push({ t, type: 'water', x: b.x, y: b.y, intensity: 1 });
    }
  }

  const otherBallsFinal: Record<string, GolfOtherBallOutcome> = {};
  for (let i = 1; i < bodies.length; i++) {
    const b = bodies[i];
    if (b.moved) {
      otherBallsFinal[b.id] = {
        x: roundGolfCoord(b.x),
        y: roundGolfCoord(b.y),
        sunk: b.sunk,
        waterHazard: b.waterHazard,
        moved: true,
      };
    }
  }

  const durationSec = Math.max(0.18, t);

  return {
    frames,
    events,
    durationSec,
    simDurationMs: Math.round(durationSec * 1000),
    finalX: shooter.x,
    finalY: shooter.y,
    sunk: shooter.sunk,
    waterHazard: shooter.waterHazard,
    usedPortal,
    wallBounces,
    ballCollisions,
    otherBallsFinal,
  };
}

/**
 * Interpolates a simulated trajectory cleanly at any elapsed time (seconds) for 60fps canvas rendering.
 */
export function sampleSimFrameAt(
  sim: GolfShotSimResult,
  elapsedSec: number,
): GolfSimFrame {
  const frames = sim.frames;
  if (frames.length === 0) {
    return { t: 0, x: sim.finalX, y: sim.finalY, vx: 0, vy: 0, terrain: 'grass' };
  }
  if (elapsedSec <= 0) return frames[0];
  const last = frames[frames.length - 1];
  if (elapsedSec >= last.t) return last;

  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= elapsedSec) lo = mid;
    else hi = mid;
  }

  const a = frames[lo];
  const b = frames[hi];
  const span = Math.max(1e-5, b.t - a.t);
  if (Math.hypot(b.x - a.x, b.y - a.y) > 90) {
    return elapsedSec - a.t < b.t - elapsedSec ? a : b;
  }

  const alpha = Math.max(0, Math.min(1, (elapsedSec - a.t) / span));

  let others: Record<string, { x: number; y: number; sunk?: boolean }> | undefined;
  if (a.others || b.others) {
    others = {};
    const keys = new Set([
      ...Object.keys(a.others ?? {}),
      ...Object.keys(b.others ?? {}),
    ]);
    for (const k of keys) {
      const oa = a.others?.[k];
      const ob = b.others?.[k];
      if (oa && ob) {
        if (Math.hypot(ob.x - oa.x, ob.y - oa.y) > 90) {
          others[k] = alpha < 0.5 ? oa : ob;
        } else {
          others[k] = {
            x: oa.x + (ob.x - oa.x) * alpha,
            y: oa.y + (ob.y - oa.y) * alpha,
            sunk: alpha > 0.5 ? ob.sunk : oa.sunk,
          };
        }
      } else if (ob) {
        others[k] = ob;
      } else if (oa) {
        others[k] = oa;
      }
    }
  }

  return {
    t: elapsedSec,
    x: a.x + (b.x - a.x) * alpha,
    y: a.y + (b.y - a.y) * alpha,
    vx: a.vx + (b.vx - a.vx) * alpha,
    vy: a.vy + (b.vy - a.vy) * alpha,
    terrain: a.terrain,
    others,
  };
}

/**
 * Computes a short dotted aim trajectory preview with up to 1 wall/triangle bounce.
 */
export function computeAimPreviewPoints(
  course: MiniGolfCourse,
  startX: number,
  startY: number,
  angle: number,
  power: number,
  clockSec: number,
): GolfPoint[] {
  const maxDist = 58 + power * 195;
  const stepDist = 4;
  const pts: GolfPoint[] = [{ x: startX, y: startY }];

  const state = {
    x: startX,
    y: startY,
    vx: Math.cos(angle) * 400,
    vy: Math.sin(angle) * 400,
  };

  const minX = GOLF_WALL_THICKNESS + GOLF_BALL_RADIUS;
  const maxX = GOLF_WORLD_W - GOLF_WALL_THICKNESS - GOLF_BALL_RADIUS;
  const minY = GOLF_WALL_THICKNESS + GOLF_BALL_RADIUS;
  const maxY = GOLF_WORLD_H - GOLF_WALL_THICKNESS - GOLF_BALL_RADIUS;

  let traveled = 0;
  let bounces = 0;

  while (traveled < maxDist) {
    const speed = Math.hypot(state.vx, state.vy) || 1;
    state.x += (state.vx / speed) * stepDist;
    state.y += (state.vy / speed) * stepDist;
    traveled += stepDist;

    let hit = false;

    if (state.x < minX) {
      state.x = minX;
      state.vx = Math.abs(state.vx);
      hit = true;
    } else if (state.x > maxX) {
      state.x = maxX;
      state.vx = -Math.abs(state.vx);
      hit = true;
    }
    if (state.y < minY) {
      state.y = minY;
      state.vy = Math.abs(state.vy);
      hit = true;
    } else if (state.y > maxY) {
      state.y = maxY;
      state.vy = -Math.abs(state.vy);
      hit = true;
    }

    if (course.rectObstacles) {
      for (const rect of course.rectObstacles) {
        if (resolveCircleVsRect(state, rect, GOLF_BALL_RADIUS, 1) > 0) hit = true;
      }
    }
    if (course.triangleObstacles) {
      for (const tri of course.triangleObstacles) {
        if (resolveCircleVsTriangle(state, tri, GOLF_BALL_RADIUS, 1) > 0) hit = true;
      }
    }
    if (course.segmentWalls) {
      for (const seg of course.segmentWalls) {
        if (
          resolveCircleVsSegment(
            state,
            seg.x1,
            seg.y1,
            seg.x2,
            seg.y2,
            (seg.thickness ?? 14) / 2,
            GOLF_BALL_RADIUS,
            1,
          ) > 0
        ) {
          hit = true;
        }
      }
    }
    if (course.movingGates) {
      for (const gate of course.movingGates) {
        const gRect = getMovingGateRectAt(gate, clockSec);
        if (resolveCircleVsRect(state, gRect, GOLF_BALL_RADIUS, 1) > 0) hit = true;
      }
    }
    if (course.bumpers) {
      for (const b of course.bumpers) {
        if (resolveCircleVsCircle(state, b.x, b.y, b.r, GOLF_BALL_RADIUS, 1) > 0) {
          hit = true;
        }
      }
    }
    if (course.props) {
      for (const pr of course.props) {
        if (!pr.solid) continue;
        if (
          resolveCircleVsCircle(
            state,
            pr.x,
            pr.y,
            pr.radius ?? 14,
            GOLF_BALL_RADIUS,
            1,
          ) > 0
        ) {
          hit = true;
        }
      }
    }

    if (hit) {
      pts.push({ x: state.x, y: state.y });
      bounces++;
      if (bounces >= 2) break;
    } else if (Math.round(traveled) % 12 === 0) {
      pts.push({ x: state.x, y: state.y });
    }
  }

  pts.push({ x: state.x, y: state.y });
  return pts;
}
