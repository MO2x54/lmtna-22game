export const GOLF_WORLD_W = 540;
export const GOLF_WORLD_H = 920;
export const GOLF_WALL_THICKNESS = 22;
export const GOLF_BALL_RADIUS = 11;
export const GOLF_HOLE_RADIUS = 15;

export type GolfCourseDifficulty = 'easy' | 'medium' | 'hard';
export type GolfCourseTheme = 'grass' | 'snow' | 'desert' | 'night';
export type ArrowDirection8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export interface GolfPoint {
  x: number;
  y: number;
}

export interface GolfRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type GolfZoneShape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number }
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { kind: 'blob'; points: GolfPoint[] };

export interface GolfSegmentWall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness?: number;
}

export interface GolfTriangleObstacle {
  points: [GolfPoint, GolfPoint, GolfPoint];
}

export interface GolfBumper {
  x: number;
  y: number;
  r: number;
  boost?: number;
}

export interface GolfSlopeZone {
  x: number;
  y: number;
  w: number;
  h: number;
  fx: number;
  fy: number;
}

export interface GolfArrowZone {
  x: number;
  y: number;
  w: number;
  h: number;
  fx: number;
  fy: number;
}

export interface GolfPortal {
  id: string;
  x: number;
  y: number;
  r: number;
  targetId?: string;
  exitAngle?: number;
  exitSpeedMultiplier?: number;
  colorIndex?: number;
}

export interface GolfSpinner {
  x: number;
  y: number;
  kind: 'pinwheel' | 'blade';
  radius: number;
  angularSpeed: number;
  phase?: number;
  thickness?: number;
  kickSpeed?: number;
}

export interface GolfMovingGate {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  h: number;
  periodSec: number;
  phase?: number;
}

export type GolfPropKind =
  | 'house'
  | 'barn'
  | 'windmill'
  | 'tractor'
  | 'truck'
  | 'tree-green'
  | 'tree-autumn'
  | 'pine'
  | 'tent'
  | 'cow'
  | 'sheep'
  | 'chicken'
  | 'boat'
  | 'signpost';

export interface GolfProp {
  kind: GolfPropKind;
  x: number;
  y: number;
  scale?: number;
  flipX?: boolean;
  /** If true, acts as a physical solid obstacle with circular hitbox */
  solid?: boolean;
  radius?: number;
}

export interface MiniGolfCourse {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  difficulty: GolfCourseDifficulty;
  theme: GolfCourseTheme;
  par: number;
  maxStrokes: number;
  isReference?: boolean;
  isTestHole?: boolean;
  allowStartPlacement: boolean;
  startZone: GolfRect;
  /** Optional multiple checkered start boxes (e.g., bottom-left + bottom-right) */
  startZones?: GolfRect[];
  tee: GolfPoint;
  hole: GolfPoint;
  /** Optional multi-cup holes (single cup defaults to [hole]) */
  holes?: GolfPoint[];
  wind?: GolfPoint;
  grassTerraces?: GolfRect[];
  rectObstacles?: GolfRect[];
  triangleObstacles?: GolfTriangleObstacle[];
  segmentWalls?: GolfSegmentWall[];
  sandZones?: GolfZoneShape[];
  sludgeZones?: GolfZoneShape[];
  /** Dark navy/charcoal shadow-tar high-drag zones (Hole 3) */
  darkZones?: GolfZoneShape[];
  /** Pastel pink sticky zones */
  pinkZones?: GolfZoneShape[];
  /** Sparkling pale-blue localized slippery ice zones */
  iceZones?: GolfZoneShape[];
  waterZones?: GolfZoneShape[];
  safeIslands?: GolfZoneShape[];
  arrowZones?: GolfArrowZone[];
  slopes?: GolfSlopeZone[];
  portals?: GolfPortal[];
  bumpers?: GolfBumper[];
  spinners?: GolfSpinner[];
  movingGates?: GolfMovingGate[];
  props?: GolfProp[];
}

export const MINIGOLF_DIFFICULTY_LABELS: Record<GolfCourseDifficulty, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
};

const ARROW_DIR_VECTORS: Record<ArrowDirection8, { ux: number; uy: number }> = {
  N: { ux: 0, uy: -1 },
  NE: { ux: Math.SQRT1_2, uy: -Math.SQRT1_2 },
  E: { ux: 1, uy: 0 },
  SE: { ux: Math.SQRT1_2, uy: Math.SQRT1_2 },
  S: { ux: 0, uy: 1 },
  SW: { ux: -Math.SQRT1_2, uy: Math.SQRT1_2 },
  W: { ux: -1, uy: 0 },
  NW: { ux: -Math.SQRT1_2, uy: -Math.SQRT1_2 },
};

export function makeArrowZone(
  x: number,
  y: number,
  w: number,
  h: number,
  direction: ArrowDirection8,
  force = 310,
): GolfArrowZone {
  const v = ARROW_DIR_VECTORS[direction];
  return {
    x,
    y,
    w,
    h,
    fx: Math.round(v.ux * force),
    fy: Math.round(v.uy * force),
  };
}

/** Builds a smooth organic closed blob polygon around (cx, cy) for sand/water/pink/dark zones */
function makeOrganicBlob(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lobes: number[] = [1, 1.08, 0.94, 1.05, 0.96, 1.09, 0.92, 1.04, 0.97, 1.06],
): GolfZoneShape {
  const pts: GolfPoint[] = [];
  const n = lobes.length;
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n;
    const m = lobes[i];
    pts.push({
      x: Math.round(cx + Math.cos(a) * rx * m),
      y: Math.round(cy + Math.sin(a) * ry * m),
    });
  }
  return { kind: 'blob', points: pts };
}

/** Builds a 45° rotated brick diamond as two triangles (used in Hole 8's 2x2 diamond cluster) */
function makeDiamondTriangles(
  cx: number,
  cy: number,
  halfDiag: number,
): GolfTriangleObstacle[] {
  const top = { x: cx, y: cy - halfDiag };
  const right = { x: cx + halfDiag, y: cy };
  const bottom = { x: cx, y: cy + halfDiag };
  const left = { x: cx - halfDiag, y: cy };
  return [
    { points: [top, right, left] },
    { points: [bottom, right, left] },
  ];
}

export function getCourseHoles(course: MiniGolfCourse): GolfPoint[] {
  return course.holes && course.holes.length > 0 ? course.holes : [course.hole];
}

export function getCourseStartZones(course: MiniGolfCourse): GolfRect[] {
  return course.startZones && course.startZones.length > 0
    ? course.startZones
    : [course.startZone];
}

export function getCourseHazardBadges(course: MiniGolfCourse): string[] {
  const badges: string[] = [];
  if (course.holes && course.holes.length > 1) badges.push('كأسان');
  if (course.startZones && course.startZones.length > 1) badges.push('منطقتا انطلاق');
  if (course.arrowZones?.length) badges.push('أسهم توجيه');
  if (course.iceZones?.length) badges.push('جليد منزلق');
  if (course.waterZones?.length) badges.push('بحيرات وأنهار');
  if (course.sandZones?.length) badges.push('رمال');
  if (course.pinkZones?.length) badges.push('شريط وردي');
  if (course.darkZones?.length) badges.push('منطقة ظل');
  if (course.spinners?.length) badges.push('مراوح دوارة');
  if (course.bumpers?.length) badges.push('مصدات');
  if (course.triangleObstacles?.length) badges.push('جدران مائلة');
  return badges;
}

const B = GOLF_WALL_THICKNESS; // 22
const W = GOLF_WORLD_W; // 540
const H = GOLF_WORLD_H; // 920

/**
 * Full 23-hole portrait progression (17 audited video_1.mp4 courses + 6 new 2.5D courses).
 * All coordinates live inside playable interior [22..518] x [22..898] and pass strict map validation.
 */
export const MINI_GOLF_COURSES: MiniGolfCourse[] = [
  // ===================== HOLE 1 (00:00) — Arrow-Lane House Corridor =====================
  {
    id: 'video-01-house-corridor',
    index: 1,
    name: 'ممر البيوت والأسهم',
    subtitle: 'منطقتا انطلاق: ممر طوب يساري أو مراوح يمينية نحو قرية الأسهم',
    difficulty: 'easy',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 422, y: 806, w: 66, h: 66 },
    startZones: [
      { x: 52, y: 806, w: 66, h: 66 },
      { x: 422, y: 806, w: 66, h: 66 },
    ],
    tee: { x: 455, y: 839 },
    hole: { x: 270, y: 782 },
    arrowZones: [makeArrowZone(186, B, 168, 636, 'S', 260)],
    rectObstacles: [
      // Long left-side & right-side vertical brick dividers routing BOTH start pads up into the center arrow village
      { x: 170, y: 186, w: 16, h: 712 },
      { x: 354, y: 186, w: 16, h: 712 },
      // Staggered horizontal brick baffles inside left corridor (72px+ wide clean openings!)
      { x: B, y: 272, w: 74, h: 16 },
      { x: 96, y: 392, w: 74, h: 16 },
      { x: B, y: 506, w: 74, h: 16 },
      { x: 96, y: 618, w: 74, h: 16 },
      { x: B, y: 726, w: 74, h: 16 },
    ],
    spinners: [
      { x: 484, y: 304, kind: 'pinwheel', radius: 19, angularSpeed: 2.3, kickSpeed: 390 },
      { x: 398, y: 424, kind: 'pinwheel', radius: 19, angularSpeed: -2.4, kickSpeed: 390 },
      { x: 484, y: 544, kind: 'pinwheel', radius: 19, angularSpeed: 2.5, kickSpeed: 390 },
      { x: 398, y: 664, kind: 'pinwheel', radius: 19, angularSpeed: -2.4, kickSpeed: 390 },
    ],
    props: [
      // Village rows of 2.5D red-roofed houses inside the center arrow lane (clean >= 72px slalom!)
      { kind: 'house', x: 214, y: 318, scale: 0.85, solid: true, radius: 9 },
      { kind: 'house', x: 326, y: 318, scale: 0.85, solid: true, radius: 9 },
      { kind: 'house', x: 270, y: 414, scale: 0.85, solid: true, radius: 9 },
      { kind: 'house', x: 214, y: 510, scale: 0.85, solid: true, radius: 9 },
      { kind: 'house', x: 326, y: 510, scale: 0.85, solid: true, radius: 9 },
      { kind: 'house', x: 270, y: 604, scale: 0.85, solid: true, radius: 9 },
    ],
  },

  // ===================== HOLE 2 (00:15) — Dual-Sand Lake with Boats =====================
  {
    id: 'video-02-dual-sand-lake',
    index: 2,
    name: 'بحيرة القوارب والرمال',
    subtitle: 'رمال عضوية مزدوجة وبحيرة قوارب ومصدات حلوى تحرس الكأس',
    difficulty: 'easy',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 432, y: 786, w: 66, h: 66 },
    startZones: [
      { x: 42, y: 786, w: 66, h: 66 },
      { x: 432, y: 786, w: 66, h: 66 },
    ],
    tee: { x: 465, y: 819 },
    hole: { x: 270, y: 242 },
    waterZones: [
      makeOrganicBlob(270, 96, 86, 62, [1.02, 1.05, 0.96, 1.02, 0.98, 1.04, 0.95, 1.0]),
    ],
    sandZones: [
      // Upper-left and upper-right organic sand lobes
      makeOrganicBlob(114, 212, 72, 68, [1.04, 0.96, 1.08, 0.95, 1.02, 0.92, 1.05, 0.98]),
      makeOrganicBlob(426, 212, 72, 68, [0.98, 1.05, 0.94, 1.06, 0.96, 1.04, 0.95, 1.02]),
      // Huge central organic kidney sand bunker
      {
        kind: 'blob',
        points: [
          { x: 156, y: 312 },
          { x: 222, y: 326 },
          { x: 318, y: 326 },
          { x: 386, y: 312 },
          { x: 424, y: 374 },
          { x: 396, y: 454 },
          { x: 312, y: 492 },
          { x: 212, y: 484 },
          { x: 136, y: 434 },
          { x: 120, y: 364 },
        ],
      },
    ],
    rectObstacles: [
      // Lower H-shaped brick enclosure around dual start pads (wide 74px inner doorways & 86px side exits!)
      { x: 262, y: 656, w: 16, h: 122 },
      { x: 262, y: 826, w: 16, h: 72 },
      { x: B, y: 742, w: 166, h: 16 },
      { x: 352, y: 742, w: 166, h: 16 },
      { x: 108, y: 650, w: 324, h: 16 },
    ],
    bumpers: [
      // Small red-white candy pegs arcing cleanly around the hole cup (>= 42px rim clearance)
      { x: 204, y: 222, r: 9, boost: 1.15 },
      { x: 214, y: 268, r: 9, boost: 1.15 },
      { x: 244, y: 292, r: 8, boost: 1.12 },
      { x: 300, y: 290, r: 9, boost: 1.15 },
      { x: 330, y: 262, r: 9, boost: 1.15 },
      { x: 336, y: 214, r: 9, boost: 1.15 },
    ],
    spinners: [
      { x: 270, y: 594, kind: 'pinwheel', radius: 19, angularSpeed: 2.4, kickSpeed: 370 },
    ],
    props: [
      { kind: 'boat', x: 294, y: 90, scale: 1.05 },
      { kind: 'tree-autumn', x: 146, y: 486, scale: 1.0, solid: true, radius: 13 },
      { kind: 'truck', x: 196, y: 522, scale: 1.05, solid: true, radius: 15 },
      { kind: 'tree-autumn', x: 334, y: 544, scale: 1.0, solid: true, radius: 13 },
      { kind: 'tractor', x: 386, y: 528, scale: 1.05, solid: true, radius: 15 },
    ],
  },

  // ===================== HOLE 3 (00:41) — Dark Shadow Zone & Pinwheels =====================
  {
    id: 'video-03-shadow-pinwheels',
    index: 3,
    name: 'منطقة الظل والمراوح',
    subtitle: 'ممر أسهم معكوسة، منطقة ظل ثقيلة، وسبع مراوح دوارة حول الكأس',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 40, y: 806, w: 120, h: 66 },
    tee: { x: 100, y: 839 },
    hole: { x: 336, y: 626 },
    darkZones: [
      {
        kind: 'blob',
        points: [
          { x: B, y: B },
          { x: 368, y: B },
          { x: 344, y: 122 },
          { x: 298, y: 204 },
          { x: 222, y: 274 },
          { x: 132, y: 316 },
          { x: B, y: 326 },
        ],
      },
    ],
    arrowZones: [
      makeArrowZone(B, 512, 148, 224, 'S', 270),
      makeArrowZone(B, 424, 198, 52, 'E', 320),
    ],
    rectObstacles: [
      { x: 170, y: 476, w: 16, h: 422 },
    ],
    spinners: [
      { x: 266, y: 336, kind: 'pinwheel', radius: 22, angularSpeed: 2.5, kickSpeed: 400 },
      { x: 392, y: 276, kind: 'pinwheel', radius: 22, angularSpeed: -2.4, kickSpeed: 400 },
      { x: 428, y: 446, kind: 'pinwheel', radius: 22, angularSpeed: 2.6, kickSpeed: 400 },
      { x: 234, y: 504, kind: 'pinwheel', radius: 22, angularSpeed: -2.4, kickSpeed: 400 },
      { x: 338, y: 570, kind: 'pinwheel', radius: 22, angularSpeed: 2.5, kickSpeed: 400 },
      { x: 266, y: 718, kind: 'pinwheel', radius: 22, angularSpeed: -2.3, kickSpeed: 400 },
      { x: 392, y: 786, kind: 'pinwheel', radius: 22, angularSpeed: 2.4, kickSpeed: 400 },
    ],
    props: [
      { kind: 'truck', x: 378, y: 126, scale: 1.05, solid: true, radius: 15 },
      { kind: 'truck', x: 448, y: 112, scale: 1.05, solid: true, radius: 15 },
      { kind: 'truck', x: 398, y: 190, scale: 1.05, solid: true, radius: 15 },
      { kind: 'truck', x: 468, y: 176, scale: 1.05, solid: true, radius: 15 },
    ],
  },

  // ===================== HOLE 4 (00:52) — Farm L-Maze =====================
  {
    id: 'video-04-farm-l-maze',
    index: 4,
    name: 'متاهة المزرعة',
    subtitle: 'اصعد بممر الأسهم للأعلى وانعطف نحو الحظيرة والرمال',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 36, y: 804, w: 72, h: 68 },
    tee: { x: 72, y: 838 },
    hole: { x: 280, y: 656 },
    arrowZones: [
      // Left ascending conveyor lane
      makeArrowZone(B, 286, 94, 152, 'N', 280),
      makeArrowZone(B, 560, 94, 126, 'N', 250),
      // Right descending chute leading directly into the open lower barn chamber
      makeArrowZone(434, 404, 82, 166, 'S', 260),
    ],
    pinkZones: [
      makeOrganicBlob(448, 86, 46, 32, [1.05, 0.94, 1.08, 0.96, 1.04, 0.92, 1.06, 0.95]),
    ],
    sandZones: [
      makeOrganicBlob(330, 596, 34, 34, [1.02, 0.95, 1.06, 0.98, 1.04, 0.92, 1.02, 0.96]),
    ],
    rectObstacles: [
      // Left vertical lane wall (top doorway y: 22..132 is 110px wide)
      { x: 118, y: 132, w: 16, h: 766 },
      // Mid-upper horizontal divider (right doorway x: 432..518 is 86px wide!)
      { x: 134, y: 382, w: 298, h: 16 },
      // Middle-right vertical divider guiding balls down the open right chute
      { x: 416, y: 398, w: 16, h: 148 },
      // Lower chamber ceiling (leaves right doorway x: 432..518 wide open straight into the barn!)
      { x: 134, y: 546, w: 298, h: 16 },
    ],
    props: [
      { kind: 'tree-autumn', x: 168, y: 322, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-autumn', x: 210, y: 342, scale: 0.95, solid: true, radius: 12 },
      { kind: 'chicken', x: 236, y: 240, scale: 1.0 },
      { kind: 'chicken', x: 226, y: 286, scale: 0.95 },
      { kind: 'barn', x: 184, y: 634, scale: 1.12, solid: true, radius: 17 },
      { kind: 'sheep', x: 168, y: 716, scale: 0.95 },
      { kind: 'cow', x: 386, y: 604, scale: 1.05 },
    ],
  },

  // ===================== HOLE 5 (01:12) — Island Lake & Sand Loop =====================
  {
    id: 'video-05-island-lake-loop',
    index: 5,
    name: 'بحيرة الجزيرة والرمال',
    subtitle: 'التفّ حول بحيرة القوارب وتجنّب الشريط الوردي للوصول إلى التل الرملي',
    difficulty: 'easy',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 234, y: 742, w: 72, h: 72 },
    tee: { x: 270, y: 778 },
    hole: { x: 454, y: 112 },
    waterZones: [
      // Large center-lower organic lake
      {
        kind: 'blob',
        points: [
          { x: 158, y: 492 },
          { x: 248, y: 462 },
          { x: 344, y: 494 },
          { x: 404, y: 572 },
          { x: 384, y: 678 },
          { x: 288, y: 716 },
          { x: 168, y: 704 },
          { x: 108, y: 636 },
          { x: 118, y: 544 },
        ],
      },
      // Small right-side pond
      makeOrganicBlob(468, 474, 38, 36, [1.04, 0.96, 1.08, 0.92, 1.05, 0.94, 1.02, 0.97]),
    ],
    sandZones: [
      {
        kind: 'blob',
        points: [
          { x: 346, y: 204 },
          { x: 416, y: 186 },
          { x: 518, y: 182 },
          { x: 518, y: 284 },
          { x: 432, y: 294 },
          { x: 356, y: 262 },
        ],
      },
    ],
    pinkZones: [
      {
        kind: 'blob',
        points: [
          { x: B, y: 694 },
          { x: 96, y: 736 },
          { x: 112, y: 834 },
          { x: 94, y: 898 },
          { x: B, y: 898 },
        ],
      },
    ],
    spinners: [
      { x: 274, y: 282, kind: 'pinwheel', radius: 20, angularSpeed: 2.3, kickSpeed: 370 },
    ],
    props: [
      { kind: 'boat', x: 236, y: 594, scale: 1.1 },
      { kind: 'tent', x: 96, y: 92, scale: 1.0, solid: true, radius: 14 },
      { kind: 'truck', x: 64, y: 166, scale: 1.0, solid: true, radius: 14 },
      { kind: 'tent', x: 408, y: 368, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tent', x: 472, y: 348, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-autumn', x: 166, y: 716, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 342, y: 716, scale: 0.95, solid: true, radius: 13 },
      { kind: 'sheep', x: 122, y: 244, scale: 0.9 },
      { kind: 'sheep', x: 170, y: 266, scale: 0.9 },
    ],
  },

  // ===================== HOLE 6 (01:28) — River Bridge with Side Lanes =====================
  {
    id: 'video-06-river-bridge',
    index: 6,
    name: 'جسر النهر والممرات',
    subtitle: 'اعبر الجسر العلوي للمزرعة وتفادَ النهر اليميني والبحيرة الوسطى',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 96, y: 794, w: 72, h: 64 },
    tee: { x: 132, y: 826 },
    hole: { x: 412, y: 794 },
    sandZones: [
      { kind: 'rect', x: B, y: B, w: 34, h: H - B * 2 },
      { kind: 'rect', x: 468, y: B, w: 18, h: H - B * 2 },
    ],
    waterZones: [
      // Right-edge vertical river
      { kind: 'rect', x: 486, y: B, w: 32, h: H - B * 2 },
      // Central tall river-lake extending to bottom wall so players MUST cross the upper bridge!
      { kind: 'rect', x: 198, y: 404, w: 146, h: H - B - 404 },
    ],
    arrowZones: [
      makeArrowZone(62, 466, 120, 120, 'S', 260),
      makeArrowZone(62, 650, 120, 118, 'S', 260),
      makeArrowZone(354, 620, 108, 112, 'S', 260),
    ],
    rectObstacles: [
      // Upper twin bridge rails separating pasture lane
      { x: 162, y: 178, w: 210, h: 16 },
      { x: 162, y: 318, w: 210, h: 16 },
    ],
    props: [
      { kind: 'boat', x: 268, y: 586, scale: 1.05 },
      { kind: 'boat', x: 268, y: 760, scale: 0.95 },
      { kind: 'cow', x: 184, y: 120, scale: 1.05 },
      { kind: 'chicken', x: 312, y: 126, scale: 0.95 },
      { kind: 'chicken', x: 218, y: 248, scale: 0.95 },
      { kind: 'tractor', x: 318, y: 244, scale: 1.05, solid: true, radius: 14 },
    ],
  },

  // ===================== HOLE 7 (01:53) — Long Conveyor Canyon (Sawtooth Wall) =====================
  {
    id: 'video-07-conveyor-canyon',
    index: 7,
    name: 'وادي الأسهم والمنشار',
    subtitle: 'جدار المنشار اليساري ومروحة علوية وحزام أسهم يدفع نحو البحيرة',
    difficulty: 'hard',
    theme: 'grass',
    par: 4,
    maxStrokes: 7,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 36, y: 794, w: 72, h: 68 },
    tee: { x: 72, y: 828 },
    hole: { x: 410, y: 774 },
    arrowZones: [makeArrowZone(176, 250, 128, 536, 'E', 320)],
    sandZones: [
      makeOrganicBlob(302, 118, 42, 26, [1.05, 0.95, 1.05, 0.95, 1.04, 0.96, 1.02, 0.98]),
      makeOrganicBlob(302, 184, 42, 26, [0.96, 1.05, 0.95, 1.04, 0.98, 1.04, 0.96, 1.02]),
    ],
    waterZones: [
      {
        kind: 'blob',
        points: [
          { x: 356, y: 416 },
          { x: 438, y: 386 },
          { x: 518, y: 396 },
          { x: 518, y: 694 },
          { x: 416, y: 702 },
          { x: 326, y: 642 },
          { x: 314, y: 526 },
        ],
      },
    ],
    rectObstacles: [
      // Long L-shaped brick canyon divider extending to bottom wall (76px left canyon & 88px top-right entrance!)
      { x: 132, y: 176, w: 16, h: H - B - 176 },
      { x: 132, y: 176, w: 298, h: 16 },
    ],
    triangleObstacles: [
      // Iconic sawtooth zig-zag brick teeth along left wall (clean 76px playable corridor!)
      { points: [{ x: B, y: 230 }, { x: 54, y: 274 }, { x: B, y: 318 }] },
      { points: [{ x: B, y: 318 }, { x: 54, y: 362 }, { x: B, y: 406 }] },
      { points: [{ x: B, y: 406 }, { x: 54, y: 450 }, { x: B, y: 494 }] },
      { points: [{ x: B, y: 494 }, { x: 54, y: 538 }, { x: B, y: 582 }] },
      { points: [{ x: B, y: 582 }, { x: 54, y: 626 }, { x: B, y: 670 }] },
      { points: [{ x: B, y: 670 }, { x: 54, y: 714 }, { x: B, y: 758 }] },
    ],
    spinners: [
      { x: 194, y: 72, kind: 'pinwheel', radius: 19, angularSpeed: 2.6, kickSpeed: 400 },
    ],
    props: [
      { kind: 'boat', x: 412, y: 560, scale: 1.0 },
      { kind: 'boat', x: 472, y: 476, scale: 0.9 },
      { kind: 'tree-autumn', x: 368, y: 640, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-autumn', x: 414, y: 664, scale: 0.95, solid: true, radius: 13 },
    ],
  },

  // ===================== HOLE 8 (02:01) — Fenced Sand Yard & Diamonds =====================
  {
    id: 'video-08-fenced-sand-yard',
    index: 8,
    name: 'ساحة الرمال والمزرعة',
    subtitle: 'معينات طوب حادة وساحة مزرعة رملية شاسعة نحو التل العلوي',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 34, y: 686, w: 54, h: 174 },
    tee: { x: 61, y: 773 },
    hole: { x: 108, y: 162 },
    sandZones: [
      // Huge fenced rectangular farm yard sand area
      { kind: 'rect', x: B, y: 318, w: 342, h: 320 },
      // Top-center organic sand dune beside the hole
      makeOrganicBlob(252, 134, 114, 62, [1.05, 0.95, 1.06, 0.94, 1.04, 0.96, 1.05, 0.95]),
    ],
    rectObstacles: [
      // Right-wall horizontal brick stub
      { x: 392, y: 476, w: 126, h: 16 },
    ],
    triangleObstacles: [
      // 2x2 cluster of 45° rotated brick diamonds in bottom-center!
      ...makeDiamondTriangles(268, 706, 36),
      ...makeDiamondTriangles(216, 758, 36),
      ...makeDiamondTriangles(320, 758, 36),
      ...makeDiamondTriangles(268, 810, 36),
    ],
    props: [
      { kind: 'barn', x: 96, y: 418, scale: 1.15, solid: true, radius: 18 },
      { kind: 'tractor', x: 256, y: 398, scale: 1.05, solid: true, radius: 15 },
      { kind: 'chicken', x: 192, y: 468, scale: 0.95 },
      { kind: 'chicken', x: 128, y: 540, scale: 0.95 },
      { kind: 'chicken', x: 280, y: 586, scale: 0.95 },
      { kind: 'signpost', x: 446, y: 340, scale: 1.05 },
      { kind: 'tent', x: 464, y: 112, scale: 1.0, solid: true, radius: 14 },
      { kind: 'tree-green', x: 494, y: 124, scale: 0.9, solid: true, radius: 12 },
    ],
  },

  // ===================== HOLE 9 (02:23) — Multi-Row Arrow Field =====================
  {
    id: 'video-09-multi-arrow-field',
    index: 9,
    name: 'حقل الأسهم المتعدد',
    subtitle: 'عبر النهر الجانبي بحذر واركب شريط الأسهم السفلي نحو الكأس',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 34, y: 74, w: 66, h: 66 },
    tee: { x: 67, y: 107 },
    hole: { x: 112, y: 726 },
    waterZones: [
      // Narrow vertical blue river along the entire right wall
      { kind: 'rect', x: 492, y: B, w: 26, h: H - B * 2 },
    ],
    sandZones: [
      { kind: 'rect', x: 412, y: B, w: 80, h: 48 },
    ],
    arrowZones: [
      // Wide upward arrow field leaving a generous 68px grass corridor beside the right river!
      makeArrowZone(B, 152, 402, 480, 'N', 225),
      // Bottom-right leftward conveyor feeding straight toward the cup
      makeArrowZone(244, 676, 236, 108, 'W', 285),
    ],
    props: [
      { kind: 'tent', x: 372, y: 84, scale: 1.0, solid: true, radius: 14 },
      { kind: 'tent', x: 314, y: 112, scale: 1.0, solid: true, radius: 14 },
      { kind: 'tent', x: 48, y: 696, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 124, y: 658, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tent', x: 88, y: 830, scale: 0.95, solid: true, radius: 13 },
      { kind: 'sheep', x: 392, y: 832, scale: 0.95 },
      { kind: 'sheep', x: 446, y: 816, scale: 0.95 },
    ],
  },

  // ===================== HOLE 10 (02:47) — Brick U-Maze with Ice =====================
  {
    id: 'video-10-brick-ice-maze',
    index: 10,
    name: 'متاهة الطوب والجليد',
    subtitle: 'اصعد بممر الأسهم اليميني وتزلج فوق الجليد الماسي نحو الكأس',
    difficulty: 'hard',
    theme: 'grass',
    par: 4,
    maxStrokes: 7,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 34, y: 740, w: 94, h: 112 },
    tee: { x: 81, y: 796 },
    hole: { x: 134, y: 608 },
    arrowZones: [
      makeArrowZone(452, 134, 66, 764, 'N', 290),
    ],
    iceZones: [
      // Localized pale-blue diamond ice patch across mid-left chamber
      { kind: 'rect', x: B, y: 312, w: 192, h: 174 },
    ],
    rectObstacles: [
      // Lower horizontal wall separating start from upper maze (leaves 68px right chute!)
      { x: B, y: 706, w: 424, h: 16 },
      // Vertical middle-left wall beside ice patch
      { x: 214, y: 244, w: 16, h: 462 },
      // Upper horizontal maze ceiling (leaves 68px right chute!)
      { x: 214, y: 244, w: 232, h: 16 },
      // Mid-right baffle creating U-turn
      { x: 322, y: 472, w: 124, h: 16 },
    ],
    props: [
      { kind: 'tree-autumn', x: 54, y: 126, scale: 1.0, solid: true, radius: 13 },
      { kind: 'tree-autumn', x: 96, y: 100, scale: 1.0, solid: true, radius: 13 },
      { kind: 'tree-green', x: 64, y: 654, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-green', x: 248, y: 644, scale: 0.95, solid: true, radius: 12 },
    ],
  },

  // ===================== HOLE 11 (03:19) — Windmill & Twin Lakes =====================
  {
    id: 'video-11-windmill-twin-lakes',
    index: 11,
    name: 'الطاحونة والبحيرتين',
    subtitle: 'اضرب حول حاجز البداية وعبْر الكثبان الرملية نحو شريط الأسهم بين البحيرتين',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 230, y: 808, w: 80, h: 46 },
    tee: { x: 270, y: 831 },
    hole: { x: 266, y: 184 },
    waterZones: [
      makeOrganicBlob(104, 192, 64, 86, [1.05, 0.95, 1.04, 0.96, 1.06, 0.92, 1.02, 0.98]),
      makeOrganicBlob(428, 204, 62, 84, [0.98, 1.06, 0.94, 1.05, 0.96, 1.04, 0.95, 1.02]),
    ],
    arrowZones: [
      makeArrowZone(190, 108, 160, 178, 'W', 295),
    ],
    sandZones: [
      makeOrganicBlob(192, 412, 66, 78, [1.04, 0.96, 1.05, 0.95, 1.03, 0.97, 1.02, 0.98]),
      makeOrganicBlob(368, 434, 72, 66, [0.96, 1.04, 0.95, 1.06, 0.97, 1.03, 0.96, 1.02]),
    ],
    rectObstacles: [
      // Iconic horizontal brick bar right above start box (forces angled bank shot!)
      { x: 106, y: 766, w: 328, h: 16 },
    ],
    props: [
      { kind: 'windmill', x: 374, y: 626, scale: 1.15, solid: true, radius: 18 },
      { kind: 'tractor', x: 326, y: 668, scale: 1.0, solid: true, radius: 14 },
      { kind: 'chicken', x: 132, y: 584, scale: 0.95 },
      { kind: 'chicken', x: 166, y: 564, scale: 0.9 },
      { kind: 'tree-green', x: 76, y: 298, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tent', x: 422, y: 298, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 468, y: 312, scale: 0.95, solid: true, radius: 12 },
    ],
  },

  // ===================== HOLE 12 (03:37) — Bumper Row Gauntlet =====================
  {
    id: 'video-12-bumper-gauntlet',
    index: 12,
    name: 'ممر المصدات الستة',
    subtitle: 'اخترق صف الجدران والمراوح الدوارة الست نحو الزاوية العلوية',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 234, y: 802, w: 72, h: 66 },
    tee: { x: 270, y: 835 },
    hole: { x: 470, y: 96 },
    rectObstacles: [
      // Row of 3 wide-spaced brick pillars creating generous >= 110px playable gateways across center!
      { x: 76, y: 458, w: 54, h: 14 },
      { x: 243, y: 458, w: 54, h: 14 },
      { x: 410, y: 458, w: 54, h: 14 },
      // Upper guide bar row
      { x: 76, y: 342, w: 54, h: 14 },
      { x: 243, y: 342, w: 54, h: 14 },
      { x: 410, y: 342, w: 54, h: 14 },
    ],
    spinners: [
      // Dramatic gauntlet of 5 staggered candy-swirl pinwheels with wide >= 95px lanes!
      { x: 103, y: 400, kind: 'pinwheel', radius: 20, angularSpeed: 2.5, kickSpeed: 390 },
      { x: 270, y: 400, kind: 'pinwheel', radius: 20, angularSpeed: -2.5, kickSpeed: 390 },
      { x: 437, y: 400, kind: 'pinwheel', radius: 20, angularSpeed: 2.5, kickSpeed: 390 },
      { x: 186, y: 246, kind: 'pinwheel', radius: 20, angularSpeed: -2.4, kickSpeed: 390 },
      { x: 354, y: 246, kind: 'pinwheel', radius: 20, angularSpeed: 2.4, kickSpeed: 390 },
    ],
    props: [
      { kind: 'barn', x: 108, y: 142, scale: 1.15, solid: true, radius: 18 },
      { kind: 'tree-autumn', x: 72, y: 92, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-autumn', x: 148, y: 88, scale: 0.95, solid: true, radius: 12 },
      { kind: 'truck', x: 64, y: 218, scale: 1.0, solid: true, radius: 14 },
      { kind: 'chicken', x: 192, y: 178, scale: 0.95 },
      { kind: 'chicken', x: 164, y: 256, scale: 0.95 },
      { kind: 'tent', x: 56, y: 816, scale: 0.95, solid: true, radius: 13 },
      { kind: 'pine', x: 112, y: 760, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tent', x: 446, y: 780, scale: 0.95, solid: true, radius: 13 },
      { kind: 'pine', x: 486, y: 842, scale: 0.95, solid: true, radius: 12 },
    ],
  },

  // ===================== HOLE 13 (03:56) — T-Arrow Corridor =====================
  {
    id: 'video-13-t-arrow-corridor',
    index: 13,
    name: 'ممر الأسهم T',
    subtitle: 'اركب تيار الأسهم الصاعد فوق الشريط الوردي للانحدار نحو الكأس',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 100, y: 800, w: 72, h: 66 },
    tee: { x: 136, y: 833 },
    hole: { x: 320, y: 766 },
    pinkZones: [
      // Full-width top pink sticky cushion strip
      { kind: 'rect', x: B, y: B, w: W - B * 2, h: 48 },
    ],
    arrowZones: [
      // T-shaped conveyor: left half pushes UP, right half pushes DOWN!
      makeArrowZone(82, 104, 188, 220, 'N', 290),
      makeArrowZone(270, 104, 188, 220, 'S', 290),
    ],
    sandZones: [
      makeOrganicBlob(348, 622, 74, 82, [1.05, 0.94, 1.06, 0.96, 1.02, 0.94, 1.05, 0.98]),
    ],
    rectObstacles: [
      // Iconic T-bar brick wall dividing left and right corridors!
      { x: 262, y: 280, w: 16, h: 618 },
      { x: 198, y: 264, w: 144, h: 16 },
    ],
    props: [
      { kind: 'tent', x: 56, y: 120, scale: 0.9, solid: true, radius: 12 },
      { kind: 'house', x: 56, y: 212, scale: 0.9, solid: true, radius: 13 },
      { kind: 'chicken', x: 312, y: 588, scale: 0.95 },
      { kind: 'tree-green', x: 416, y: 786, scale: 0.95, solid: true, radius: 12 },
      { kind: 'house', x: 468, y: 836, scale: 0.95, solid: true, radius: 13 },
    ],
  },

  // ===================== HOLE 14 (04:17) — Twin-Cup Pond & Diagonal Arrows =====================
  {
    id: 'video-14-twin-cup-pond',
    index: 14,
    name: 'بركة الكأسين والأسهم',
    subtitle: 'كأسان متجاوران وحقل أسهم قطرية شمالية غربية فوق البحيرة',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 46, y: 696, w: 94, h: 158 },
    tee: { x: 93, y: 775 },
    hole: { x: 214, y: 318 },
    holes: [
      { x: 214, y: 318 },
      { x: 292, y: 264 },
    ],
    waterZones: [
      // Large mid-left organic lake
      {
        kind: 'blob',
        points: [
          { x: B, y: 396 },
          { x: 128, y: 368 },
          { x: 234, y: 398 },
          { x: 280, y: 482 },
          { x: 256, y: 586 },
          { x: 154, y: 622 },
          { x: B, y: 598 },
        ],
      },
      // Two tiny upper guard ponds beside the twin cups
      makeOrganicBlob(192, 268, 28, 22, [1.04, 0.96, 1.05, 0.94, 1.02, 0.98]),
      makeOrganicBlob(364, 304, 30, 22, [0.96, 1.05, 0.94, 1.06, 0.98, 1.02]),
    ],
    arrowZones: [
      // Huge diagonal NW conveyor field guiding balls toward BOTH cups!
      makeArrowZone(282, 344, 236, 266, 'NW', 300),
    ],
    props: [
      { kind: 'boat', x: 108, y: 530, scale: 1.05 },
      { kind: 'tractor', x: 84, y: 128, scale: 1.05, solid: true, radius: 15 },
      { kind: 'tree-autumn', x: 406, y: 106, scale: 0.95, solid: true, radius: 12 },
      { kind: 'windmill', x: 478, y: 132, scale: 1.1, solid: true, radius: 16 },
      { kind: 'cow', x: 408, y: 256, scale: 1.05 },
      { kind: 'pine', x: 56, y: 626, scale: 0.95, solid: true, radius: 12 },
      { kind: 'pine', x: 104, y: 626, scale: 0.95, solid: true, radius: 12 },
      { kind: 'pine', x: 152, y: 626, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-autumn', x: 424, y: 760, scale: 0.95, solid: true, radius: 12 },
      { kind: 'sheep', x: 454, y: 830, scale: 0.95 },
    ],
  },

  // ===================== HOLE 15 (04:26) — Pink-Ribbon Bumper Run =====================
  {
    id: 'video-15-pink-ribbon-run',
    index: 15,
    name: 'شريط الحلوى والمصدات',
    subtitle: 'شرائط وردية لزجة ومصدات حمراء مخططة تقودك نحو الزاوية العليا',
    difficulty: 'hard',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 52, y: 806, w: 68, h: 66 },
    tee: { x: 86, y: 839 },
    hole: { x: 448, y: 118 },
    arrowZones: [
      // Left full-height diagonal NE conveyor strip!
      makeArrowZone(B, 114, 134, 654, 'NE', 280),
    ],
    pinkZones: [
      // Upper vertical pink sticky ribbon
      {
        kind: 'blob',
        points: [
          { x: 184, y: B },
          { x: 274, y: B },
          { x: 294, y: 186 },
          { x: 278, y: 312 },
          { x: 214, y: 332 },
          { x: 176, y: 234 },
        ],
      },
      // Lower vertical pink sticky ribbon
      {
        kind: 'blob',
        points: [
          { x: 186, y: 454 },
          { x: 274, y: 444 },
          { x: 296, y: 644 },
          { x: 292, y: 898 },
          { x: 194, y: 898 },
          { x: 172, y: 696 },
        ],
      },
      // Top-right pink organic blob below the cup
      makeOrganicBlob(402, 224, 72, 74, [1.05, 0.94, 1.08, 0.92, 1.04, 0.95, 1.05, 0.96]),
      // Lower-right pink organic blob
      makeOrganicBlob(412, 746, 66, 68, [0.96, 1.06, 0.94, 1.05, 0.96, 1.04, 0.95, 1.02]),
    ],
    bumpers: [
      { x: 304, y: 318, r: 12, boost: 1.25 },
      { x: 462, y: 368, r: 12, boost: 1.25 },
      { x: 308, y: 434, r: 12, boost: 1.25 },
      { x: 410, y: 492, r: 12, boost: 1.25 },
      { x: 344, y: 582, r: 12, boost: 1.25 },
      { x: 438, y: 626, r: 12, boost: 1.25 },
    ],
    props: [
      { kind: 'tree-green', x: 146, y: 746, scale: 0.9, solid: true, radius: 12 },
      { kind: 'house', x: 156, y: 794, scale: 0.85, solid: true, radius: 12 },
      { kind: 'tree-green', x: 454, y: 444, scale: 0.95, solid: true, radius: 12 },
      { kind: 'house', x: 486, y: 468, scale: 0.85, solid: true, radius: 12 },
    ],
  },

  // ===================== HOLE 16 (04:40) — Centered Cup Courtyard =====================
  {
    id: 'video-16-centered-courtyard',
    index: 16,
    name: 'ساحة الكأس المركزية',
    subtitle: 'الكأس خلفك مباشرة داخل الساحة المغلقة — التفّ حول الجدران وادخل من الأسفل!',
    difficulty: 'hard',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 218, y: 202, w: 104, h: 52 },
    tee: { x: 270, y: 228 },
    hole: { x: 270, y: 432 },
    waterZones: [
      // Hug outer walls cleanly so both left and right bypass lanes are >= 76px wide!
      makeOrganicBlob(56, 492, 32, 48, [1.02, 0.95, 1.04, 0.95, 1.02, 0.96, 1.03, 0.95]),
      makeOrganicBlob(484, 492, 32, 48, [0.96, 1.04, 0.95, 1.04, 0.97, 1.02, 0.95, 1.02]),
    ],
    rectObstacles: [
      // Upside-down U-shaped brick courtyard around center cup (open at the bottom!)
      { x: 170, y: 300, w: 200, h: 16 },
      { x: 170, y: 300, w: 16, h: 288 },
      { x: 354, y: 300, w: 16, h: 288 },
    ],
    spinners: [
      { x: 74, y: 238, kind: 'pinwheel', radius: 20, angularSpeed: 2.5, kickSpeed: 390 },
      { x: 466, y: 238, kind: 'pinwheel', radius: 20, angularSpeed: -2.5, kickSpeed: 390 },
    ],
    props: [
      { kind: 'sheep', x: 332, y: 374, scale: 0.95 },
      { kind: 'tree-green', x: 66, y: 92, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 176, y: 96, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 338, y: 92, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tent', x: 432, y: 128, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 474, y: 96, scale: 0.95, solid: true, radius: 13 },
      { kind: 'windmill', x: 252, y: 816, scale: 1.15, solid: true, radius: 18 },
      { kind: 'tree-green', x: 96, y: 816, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 444, y: 816, scale: 0.95, solid: true, radius: 13 },
    ],
  },

  // ===================== HOLE 17 (04:57) — Twin-Cup Ice & Conveyor Stripes =====================
  {
    id: 'video-17-twin-cup-ice-stripes',
    index: 17,
    name: 'أشرطة الجليد والكأسين',
    subtitle: 'تزلج عبر أشرطة الجليد والأسهم المتعاكسة نحو أحد الكأسين في الوسط',
    difficulty: 'hard',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    isReference: true,
    allowStartPlacement: true,
    startZone: { x: 214, y: 800, w: 112, h: 66 },
    tee: { x: 270, y: 833 },
    hole: { x: 122, y: 416 },
    holes: [
      { x: 122, y: 416 },
      { x: 406, y: 416 },
    ],
    iceZones: [
      // Lower sparkling ice stripe
      { kind: 'rect', x: B, y: 636, w: W - B * 2, h: 98 },
      // Upper sparkling ice stripe
      { kind: 'rect', x: B, y: 146, w: W - B * 2, h: 102 },
    ],
    arrowZones: [
      // Lower leftward conveyor stripe
      makeArrowZone(B, 526, W - B * 2, 102, 'W', 270),
      // Upper rightward conveyor stripe
      makeArrowZone(B, 256, W - B * 2, 102, 'E', 270),
    ],
    props: [
      { kind: 'cow', x: 44, y: 856, scale: 0.95 },
      { kind: 'windmill', x: 468, y: 816, scale: 1.1, solid: true, radius: 16 },
      { kind: 'tent', x: 168, y: 576, scale: 0.95, solid: true, radius: 13 },
      { kind: 'tree-green', x: 352, y: 586, scale: 0.95, solid: true, radius: 12 },
      { kind: 'house', x: 270, y: 416, scale: 0.95, solid: true, radius: 14 },
      { kind: 'house', x: 184, y: 344, scale: 0.9, solid: true, radius: 13 },
      { kind: 'tree-green', x: 196, y: 294, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-autumn', x: 326, y: 236, scale: 0.95, solid: true, radius: 12 },
      { kind: 'house', x: 64, y: 188, scale: 0.85, solid: true, radius: 12 },
      { kind: 'tent', x: 482, y: 78, scale: 0.95, solid: true, radius: 13 },
    ],
  },

  // ===================== HOLE 18 (NEW) — Twin River Bridge (جسر النهرين) =====================
  {
    id: 'lamma-18-twin-river-bridge',
    index: 18,
    name: 'جسر النهرين',
    subtitle: 'اعبر الجسرين المتعاكسين فوق النهرين وتفادَ الكثيب الرملي الأوسط',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    allowStartPlacement: true,
    startZone: { x: 64, y: 782, w: 96, h: 70 },
    tee: { x: 112, y: 817 },
    hole: { x: 424, y: 124 },
    waterZones: [
      // Lower river crossing (leaves wide 116px right bridge x: 364..480)
      { kind: 'rect', x: B, y: 536, w: 342, h: 98 },
      { kind: 'rect', x: 480, y: 536, w: W - B - 480, h: 98 },
      // Upper river crossing (leaves wide 116px left bridge x: 60..176)
      { kind: 'rect', x: B, y: 254, w: 38, h: 98 },
      { kind: 'rect', x: 176, y: 254, w: W - B - 176, h: 98 },
    ],
    sandZones: [
      makeOrganicBlob(270, 444, 62, 34, [1.04, 0.96, 1.05, 0.94, 1.03, 0.97, 1.02, 0.98]),
    ],
    arrowZones: [
      makeArrowZone(372, 538, 100, 94, 'N', 250),
      makeArrowZone(68, 256, 100, 94, 'N', 250),
    ],
    triangleObstacles: [
      // 45° corner deflectors for crisp bank shots onto the upper green & lower bridge
      { points: [{ x: B, y: B }, { x: 96, y: B }, { x: B, y: 96 }] },
      { points: [{ x: W - B, y: 898 }, { x: W - B - 76, y: 898 }, { x: W - B, y: 822 }] },
    ],
    props: [
      { kind: 'boat', x: 152, y: 584, scale: 1.05 },
      { kind: 'boat', x: 356, y: 302, scale: 1.0 },
      { kind: 'windmill', x: 446, y: 744, scale: 1.1, solid: true, radius: 17 },
      { kind: 'pine', x: 74, y: 446, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-green', x: 266, y: 126, scale: 0.95, solid: true, radius: 12 },
      { kind: 'sheep', x: 312, y: 742, scale: 0.95 },
    ],
  },

  // ===================== HOLE 19 (NEW) — Bumper Slalom (سلالوم المصدات) =====================
  {
    id: 'lamma-19-bumper-slalom',
    index: 19,
    name: 'سلالوم المصدات',
    subtitle: 'ارسم ارتداداتك بين مصدات الحلوى والجدران المائلة نحو القمة',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 5,
    allowStartPlacement: true,
    startZone: { x: 222, y: 794, w: 96, h: 66 },
    tee: { x: 270, y: 827 },
    hole: { x: 270, y: 118 },
    rectObstacles: [
      // Alternating S-curve brick baffles with generous 220px+ turns
      { x: B, y: 636, w: 228, h: 16 },
      { x: 290, y: 454, w: 228, h: 16 },
      { x: B, y: 272, w: 228, h: 16 },
    ],
    triangleObstacles: [
      { points: [{ x: W - B, y: 636 }, { x: W - B - 62, y: 636 }, { x: W - B, y: 574 }] },
      { points: [{ x: B, y: 454 }, { x: B + 62, y: 454 }, { x: B, y: 392 }] },
      { points: [{ x: W - B, y: B }, { x: W - B - 70, y: B }, { x: W - B, y: B + 70 }] },
      { points: [{ x: B, y: B }, { x: B + 70, y: B }, { x: B, y: B + 70 }] },
    ],
    bumpers: [
      { x: 342, y: 716, r: 15, boost: 1.24 },
      { x: 416, y: 548, r: 15, boost: 1.24 },
      { x: 220, y: 548, r: 14, boost: 1.22 },
      { x: 148, y: 364, r: 15, boost: 1.24 },
      { x: 356, y: 364, r: 14, boost: 1.22 },
      { x: 386, y: 202, r: 15, boost: 1.24 },
    ],
    spinners: [
      { x: 140, y: 726, kind: 'pinwheel', radius: 19, angularSpeed: 2.3, kickSpeed: 375 },
    ],
    props: [
      { kind: 'tree-autumn', x: 74, y: 582, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-autumn', x: 468, y: 400, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tent', x: 84, y: 214, scale: 0.95, solid: true, radius: 13 },
      { kind: 'chicken', x: 162, y: 128, scale: 0.95 },
    ],
  },

  // ===================== HOLE 20 (NEW) — Split Arrow Fork (مفترق الأسهم) =====================
  {
    id: 'lamma-20-split-arrow-fork',
    index: 20,
    name: 'مفترق الأسهم',
    subtitle: 'اختر مسارك: حزام أسهم جانبي سريع أم اختصار الوسط المليء بالتحدي',
    difficulty: 'medium',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    allowStartPlacement: true,
    startZone: { x: 222, y: 796, w: 96, h: 66 },
    tee: { x: 270, y: 829 },
    hole: { x: 270, y: 112 },
    rectObstacles: [
      // Twin vertical splitters carving left conveyor lane, center shortcut, and right conveyor lane (all >= 120px wide!)
      { x: 168, y: 266, w: 16, h: 422 },
      { x: 356, y: 266, w: 16, h: 422 },
    ],
    triangleObstacles: [
      // Bottom splitter wedge guiding bank shots cleanly left or right
      { points: [{ x: 270, y: 694 }, { x: 222, y: 734 }, { x: 318, y: 734 }] },
      // Top corner bank ramps aiming into the center cup terrace
      { points: [{ x: B, y: B }, { x: B + 78, y: B }, { x: B, y: B + 78 }] },
      { points: [{ x: W - B, y: B }, { x: W - B - 78, y: B }, { x: W - B, y: B + 78 }] },
    ],
    arrowZones: [
      makeArrowZone(36, 286, 118, 384, 'N', 275),
      makeArrowZone(386, 286, 118, 384, 'N', 275),
      makeArrowZone(112, 168, 92, 54, 'E', 240),
      makeArrowZone(336, 168, 92, 54, 'W', 240),
    ],
    sandZones: [
      makeOrganicBlob(270, 566, 52, 46, [1.04, 0.96, 1.05, 0.95, 1.03, 0.97, 1.02, 0.98]),
    ],
    bumpers: [
      { x: 58, y: 468, r: 13, boost: 1.2 },
      { x: 482, y: 468, r: 13, boost: 1.2 },
    ],
    spinners: [
      { x: 242, y: 396, kind: 'pinwheel', radius: 20, angularSpeed: 2.5, kickSpeed: 390 },
    ],
    props: [
      { kind: 'house', x: 76, y: 816, scale: 0.9, solid: true, radius: 13 },
      { kind: 'barn', x: 454, y: 816, scale: 1.05, solid: true, radius: 16 },
      { kind: 'signpost', x: 270, y: 244, scale: 1.0 },
    ],
  },

  // ===================== HOLE 21 (NEW) — Sand Island Loop (جزيرة الرمال) =====================
  {
    id: 'lamma-21-sand-island-loop',
    index: 21,
    name: 'جزيرة الرمال',
    subtitle: 'التفّ عبر الممر العشبي السريع حول جزيرة الرمال الذهبية الكبرى',
    difficulty: 'hard',
    theme: 'desert',
    par: 3,
    maxStrokes: 6,
    allowStartPlacement: true,
    startZone: { x: 222, y: 794, w: 96, h: 66 },
    tee: { x: 270, y: 827 },
    hole: { x: 270, y: 118 },
    sandZones: [
      // Dramatic central golden sand island encircled by clean >= 112px perimeter loop!
      makeOrganicBlob(270, 468, 108, 168, [1.03, 0.97, 1.05, 0.95, 1.04, 0.96, 1.02, 0.98]),
      makeOrganicBlob(74, 214, 34, 42, [1.04, 0.96, 1.05, 0.95, 1.02, 0.98]),
      makeOrganicBlob(466, 214, 34, 42, [0.96, 1.04, 0.95, 1.05, 0.98, 1.02]),
    ],
    rectObstacles: [
      // Central stone spine inside the sand island rewarding clean perimeter bank shots
      { x: 262, y: 344, w: 16, h: 248 },
    ],
    triangleObstacles: [
      // 45° chamfered corners for crisp perimeter rebounds
      { points: [{ x: B, y: B }, { x: B + 72, y: B }, { x: B, y: B + 72 }] },
      { points: [{ x: W - B, y: B }, { x: W - B - 72, y: B }, { x: W - B, y: B + 72 }] },
      { points: [{ x: B, y: H - B }, { x: B + 64, y: H - B }, { x: B, y: H - B - 64 }] },
      { points: [{ x: W - B, y: H - B }, { x: W - B - 64, y: H - B }, { x: W - B, y: H - B - 64 }] },
    ],
    bumpers: [
      { x: 184, y: 204, r: 13, boost: 1.2 },
      { x: 356, y: 204, r: 13, boost: 1.2 },
    ],
    spinners: [
      { x: 444, y: 468, kind: 'pinwheel', radius: 19, angularSpeed: -2.4, kickSpeed: 380 },
    ],
    props: [
      { kind: 'windmill', x: 96, y: 696, scale: 1.1, solid: true, radius: 16 },
      { kind: 'tent', x: 448, y: 696, scale: 1.0, solid: true, radius: 14 },
      { kind: 'tractor', x: 222, y: 468, scale: 1.0, solid: true, radius: 14 },
      { kind: 'sheep', x: 320, y: 430, scale: 0.95 },
    ],
  },

  // ===================== HOLE 22 (NEW) — Stepped Courtyard (المتاهة المتدرجة) =====================
  {
    id: 'lamma-22-stepped-courtyard',
    index: 22,
    name: 'المتاهة المتدرجة',
    subtitle: 'تدرّج عبر الساحات الشتوية المصفوفة واستغل ألواح الجليد والارتدادات',
    difficulty: 'hard',
    theme: 'snow',
    par: 4,
    maxStrokes: 7,
    allowStartPlacement: true,
    startZone: { x: 42, y: 792, w: 86, h: 68 },
    tee: { x: 85, y: 826 },
    hole: { x: 108, y: 114 },
    iceZones: [
      // Localized sparkling diamond ice slides inside mid terraces (slippery ONLY inside bounds!)
      { kind: 'rect', x: 168, y: 556, w: 192, h: 116 },
      { kind: 'rect', x: 168, y: 242, w: 192, h: 116 },
    ],
    rectObstacles: [
      // Tier 1 ceiling (right opening x: 378..518 = 140px wide)
      { x: B, y: 706, w: 356, h: 16 },
      // Tier 2 ceiling (left opening x: 22..162 = 140px wide)
      { x: 162, y: 526, w: 356, h: 16 },
      // Tier 3 ceiling (right opening x: 378..518 = 140px wide)
      { x: B, y: 376, w: 356, h: 16 },
      // Tier 4 ceiling (left opening x: 22..162 = 140px wide)
      { x: 162, y: 212, w: 356, h: 16 },
    ],
    triangleObstacles: [
      // 45° bank deflectors on each turn corner (leaving >= 88px wide clean turns!)
      { points: [{ x: W - B, y: H - B }, { x: W - B - 56, y: H - B }, { x: W - B, y: H - B - 56 }] },
      { points: [{ x: B, y: 526 }, { x: B + 44, y: 526 }, { x: B, y: 482 }] },
      { points: [{ x: W - B, y: 376 }, { x: W - B - 44, y: 376 }, { x: W - B, y: 332 }] },
      { points: [{ x: B, y: B }, { x: B + 54, y: B }, { x: B, y: B + 54 }] },
    ],
    bumpers: [
      { x: 306, y: 450, r: 14, boost: 1.2 },
      { x: 306, y: 124, r: 14, boost: 1.2 },
    ],
    props: [
      { kind: 'pine', x: 220, y: 816, scale: 0.95, solid: true, radius: 12 },
      { kind: 'pine', x: 326, y: 816, scale: 0.95, solid: true, radius: 12 },
      { kind: 'house', x: 454, y: 118, scale: 0.95, solid: true, radius: 14 },
      { kind: 'pine', x: 468, y: 626, scale: 0.95, solid: true, radius: 12 },
    ],
  },

  // ===================== HOLE 23 (NEW) — Twin Cup Pond (تحدي الحفرتين) =====================
  {
    id: 'lamma-23-twin-cup-pond',
    index: 23,
    name: 'تحدي الحفرتين',
    subtitle: 'بحيرة مركزية تحرس كأسيْن: المصدات يساراً أم حزام الأسهم يميناً!',
    difficulty: 'hard',
    theme: 'grass',
    par: 3,
    maxStrokes: 6,
    allowStartPlacement: true,
    startZone: { x: 222, y: 796, w: 96, h: 66 },
    tee: { x: 270, y: 829 },
    hole: { x: 108, y: 132 },
    holes: [
      { x: 108, y: 132 },
      { x: 432, y: 132 },
    ],
    waterZones: [
      // Dramatic central organic pond leaving generous >= 125px grass corridors on BOTH left and right!
      makeOrganicBlob(270, 466, 92, 122, [1.04, 0.96, 1.05, 0.95, 1.03, 0.97, 1.04, 0.96]),
    ],
    sandZones: [
      makeOrganicBlob(270, 214, 58, 34, [1.04, 0.96, 1.05, 0.95, 1.02, 0.98]),
    ],
    arrowZones: [
      // Right-flank sweeping upward conveyor curve guiding balls toward the right cup
      makeArrowZone(398, 366, 102, 236, 'N', 270),
    ],
    rectObstacles: [
      // Short center upper divider separating the twin cup greens
      { x: 262, y: B, w: 16, h: 146 },
    ],
    triangleObstacles: [
      { points: [{ x: B, y: B }, { x: B + 64, y: B }, { x: B, y: B + 64 }] },
      { points: [{ x: W - B, y: B }, { x: W - B - 64, y: B }, { x: W - B, y: B + 64 }] },
    ],
    bumpers: [
      // Left-flank rhythmic bumper guard ahead of the left cup
      { x: 96, y: 386, r: 15, boost: 1.24 },
      { x: 156, y: 276, r: 14, boost: 1.22 },
      { x: 374, y: 276, r: 14, boost: 1.22 },
    ],
    spinners: [
      { x: 270, y: 664, kind: 'pinwheel', radius: 20, angularSpeed: 2.4, kickSpeed: 385 },
    ],
    props: [
      { kind: 'boat', x: 256, y: 446, scale: 1.1 },
      { kind: 'boat', x: 294, y: 516, scale: 0.9 },
      { kind: 'tree-green', x: 72, y: 744, scale: 0.95, solid: true, radius: 12 },
      { kind: 'tree-autumn', x: 468, y: 744, scale: 0.95, solid: true, radius: 12 },
      { kind: 'cow', x: 94, y: 662, scale: 1.0 },
    ],
  },
];

export function getMiniGolfCourseById(courseId: string): MiniGolfCourse {
  return (
    MINI_GOLF_COURSES.find((c) => c.id === courseId) ?? MINI_GOLF_COURSES[0]
  );
}
