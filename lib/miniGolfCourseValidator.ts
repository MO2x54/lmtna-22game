import {
  GOLF_BALL_RADIUS,
  GOLF_HOLE_RADIUS,
  GOLF_WALL_THICKNESS,
  GOLF_WORLD_H,
  GOLF_WORLD_W,
  MINI_GOLF_COURSES,
  getCourseHoles,
  getCourseStartZones,
  type GolfPoint,
  type GolfZoneShape,
  type MiniGolfCourse,
} from '../data/miniGolfCourses';

const GRID_CELL = 10;
const GRID_COLS = Math.ceil(GOLF_WORLD_W / GRID_CELL);
const GRID_ROWS = Math.ceil(GOLF_WORLD_H / GRID_CELL);

const VALIDATOR_CELL = 6;
const VAL_COLS = Math.ceil(GOLF_WORLD_W / VALIDATOR_CELL);
const VAL_ROWS = Math.ceil(GOLF_WORLD_H / VALIDATOR_CELL);

export const GOLF_BALL_DIAMETER = GOLF_BALL_RADIUS * 2; // 22px
export const MIN_CORRIDOR_WIDTH_PX = GOLF_BALL_DIAMETER * 2.8; // 61.6px
export const MIN_CORRIDOR_HALF_WIDTH_PX = MIN_CORRIDOR_WIDTH_PX * 0.5; // 30.8px
export const MIN_CUP_EDGE_CLEARANCE_PX = GOLF_BALL_RADIUS * 1.5; // 16.5px
export const MIN_START_TO_CUP_PATH_PX = Math.round(GOLF_WORLD_H * 0.45); // 414px (45% of 920px)
export const MIN_START_TO_CUP_EUCLIDEAN_PX = 160;
export const MIN_COURSE_MAX_STROKES = 5;
export const MAX_COURSE_MAX_STROKES = 7;

export interface CourseValidationIssue {
  courseId: string;
  courseName: string;
  rule:
    | 'bounds'
    | 'distance'
    | 'corridor'
    | 'trap'
    | 'overlap'
    | 'hazard'
    | 'maxShots';
  message: string;
}

export interface CourseValidationReport {
  courseId: string;
  courseName: string;
  index: number;
  passed: boolean;
  minPathPx: number;
  minEuclideanPx: number;
  widePathReachable: boolean;
  maxStrokes: number;
  issues: CourseValidationIssue[];
}

export interface CourseDistanceField {
  cols: number;
  rows: number;
  cell: number;
  /** Shortest walkable BFS distance (in pixels) from each grid cell to the nearest cup; Infinity if unreachable/blocked */
  distPx: Float32Array;
}

const distanceFieldCache = new Map<string, CourseDistanceField>();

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

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t =
    lenSq > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq)) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function pointInZone(px: number, py: number, z: GolfZoneShape): boolean {
  if (z.kind === 'rect') {
    return px >= z.x && px <= z.x + z.w && py >= z.y && py <= z.y + z.h;
  }
  if (z.kind === 'circle') {
    return Math.hypot(px - z.x, py - z.y) <= z.r;
  }
  if (z.kind === 'ellipse') {
    return ((px - z.cx) / z.rx) ** 2 + ((py - z.cy) / z.ry) ** 2 <= 1;
  }
  return pointInPolygon(px, py, z.points);
}

/** Returns 0 if (px, py) is inside the zone, or the Euclidean distance to its outer boundary. */
function distanceToZone(px: number, py: number, z: GolfZoneShape): number {
  if (pointInZone(px, py, z)) return 0;
  if (z.kind === 'rect') {
    const cx = Math.max(z.x, Math.min(px, z.x + z.w));
    const cy = Math.max(z.y, Math.min(py, z.y + z.h));
    return Math.hypot(px - cx, py - cy);
  }
  if (z.kind === 'circle') {
    return Math.max(0, Math.hypot(px - z.x, py - z.y) - z.r);
  }
  if (z.kind === 'ellipse') {
    const dx = px - z.cx;
    const dy = py - z.cy;
    const ang = Math.atan2(dy, dx);
    const ex = z.cx + Math.cos(ang) * z.rx;
    const ey = z.cy + Math.sin(ang) * z.ry;
    return Math.hypot(px - ex, py - ey);
  }
  let best = Number.POSITIVE_INFINITY;
  const pts = z.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const d = distToSegment(px, py, a.x, a.y, b.x, b.y);
    if (d < best) best = d;
  }
  return best;
}

function isPointInSafeIsland(course: MiniGolfCourse, x: number, y: number): boolean {
  if (!course.safeIslands) return false;
  for (const isl of course.safeIslands) {
    if (pointInZone(x, y, isl)) return true;
  }
  return false;
}

/**
 * Checks whether a point (x, y) is blocked by outer walls, water hazards, brick walls,
 * triangles, segment walls, solid props, or (optionally) bumpers & spinners within `clearance`.
 */
export function isCourseCellBlocked(
  course: MiniGolfCourse,
  x: number,
  y: number,
  clearance = GOLF_BALL_RADIUS,
  includeDynamicBumpers = false,
): boolean {
  const B = GOLF_WALL_THICKNESS;
  if (
    x < B + clearance ||
    x > GOLF_WORLD_W - B - clearance ||
    y < B + clearance ||
    y > GOLF_WORLD_H - B - clearance
  ) {
    return true;
  }

  // Water hazards (inflated by clearance unless on a safe island)
  if (course.waterZones && !isPointInSafeIsland(course, x, y)) {
    for (const wz of course.waterZones) {
      if (distanceToZone(x, y, wz) < clearance) {
        return true;
      }
    }
  }

  // Rectangular brick walls
  if (course.rectObstacles) {
    for (const r of course.rectObstacles) {
      const cx = Math.max(r.x, Math.min(x, r.x + r.w));
      const cy = Math.max(r.y, Math.min(y, r.y + r.h));
      if (Math.hypot(x - cx, y - cy) < clearance) return true;
    }
  }

  // Triangle brick obstacles
  if (course.triangleObstacles) {
    for (const tri of course.triangleObstacles) {
      const [a, b, c] = tri.points;
      if (pointInPolygon(x, y, [a, b, c])) return true;
      if (distToSegment(x, y, a.x, a.y, b.x, b.y) < clearance) return true;
      if (distToSegment(x, y, b.x, b.y, c.x, c.y) < clearance) return true;
      if (distToSegment(x, y, c.x, c.y, a.x, a.y) < clearance) return true;
    }
  }

  // Angled segment walls
  if (course.segmentWalls) {
    for (const seg of course.segmentWalls) {
      const halfT = (seg.thickness ?? 14) * 0.5;
      if (distToSegment(x, y, seg.x1, seg.y1, seg.x2, seg.y2) < halfT + clearance) {
        return true;
      }
    }
  }

  // Solid 2.5D props
  if (course.props) {
    for (const prop of course.props) {
      if (!prop.solid) continue;
      if (Math.hypot(x - prop.x, y - prop.y) < (prop.radius ?? 14) + clearance) {
        return true;
      }
    }
  }

  if (includeDynamicBumpers) {
    if (course.bumpers) {
      for (const b of course.bumpers) {
        if (Math.hypot(x - b.x, y - b.y) < b.r + clearance) {
          return true;
        }
      }
    }
    if (course.spinners) {
      for (const sp of course.spinners) {
        if (Math.hypot(x - sp.x, y - sp.y) < sp.radius + clearance) {
          return true;
        }
      }
    }
  }

  return false;
}

function getAllSoftHazardZones(course: MiniGolfCourse): { label: string; zone: GolfZoneShape }[] {
  const out: { label: string; zone: GolfZoneShape }[] = [];
  for (const z of course.sandZones ?? []) out.push({ label: 'sand', zone: z });
  for (const z of course.iceZones ?? []) out.push({ label: 'ice', zone: z });
  for (const z of course.pinkZones ?? []) out.push({ label: 'pink', zone: z });
  for (const z of course.darkZones ?? []) out.push({ label: 'dark', zone: z });
  for (const z of course.sludgeZones ?? []) out.push({ label: 'sludge', zone: z });
  return out;
}

/** Checks whether the straight line from (x1, y1) to (x2, y2) is unobstructed by walls or water. */
function isStraightLineClear(
  course: MiniGolfCourse,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(8, Math.ceil(dist / 8));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (isCourseCellBlocked(course, x, y, GOLF_BALL_RADIUS, false)) {
      return false;
    }
  }
  return true;
}

/**
 * Computes (and memoizes) a reverse-BFS walkable distance field from every cup on the course.
 * Used both for build/test reachability validation and smart maze-aware bot aiming.
 */
export function getCourseDistanceField(
  course: MiniGolfCourse,
): CourseDistanceField {
  const cached = distanceFieldCache.get(course.id);
  if (cached) return cached;

  const total = GRID_COLS * GRID_ROWS;
  const blocked = new Uint8Array(total);
  for (let r = 0; r < GRID_ROWS; r++) {
    const cy = r * GRID_CELL + GRID_CELL * 0.5;
    for (let c = 0; c < GRID_COLS; c++) {
      const cx = c * GRID_CELL + GRID_CELL * 0.5;
      if (isCourseCellBlocked(course, cx, cy, GOLF_BALL_RADIUS, false)) {
        blocked[r * GRID_COLS + c] = 1;
      }
    }
  }

  const distPx = new Float32Array(total);
  distPx.fill(Number.POSITIVE_INFINITY);

  // Dijkstra-lite BFS with 8-connected neighbors (cardinal = 10px, diagonal = 14.14px)
  const queue: number[] = [];
  const holes = getCourseHoles(course);
  for (const h of holes) {
    const hc = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(h.x / GRID_CELL)));
    const hr = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(h.y / GRID_CELL)));
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nc = hc + dc;
        const nr = hr + dr;
        if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
        const idx = nr * GRID_COLS + nc;
        if (blocked[idx]) continue;
        const d = Math.hypot(
          nc * GRID_CELL + GRID_CELL * 0.5 - h.x,
          nr * GRID_CELL + GRID_CELL * 0.5 - h.y,
        );
        if (d < distPx[idx]) {
          distPx[idx] = d;
          queue.push(idx);
        }
      }
    }
  }

  const dirs = [
    [1, 0, GRID_CELL],
    [-1, 0, GRID_CELL],
    [0, 1, GRID_CELL],
    [0, -1, GRID_CELL],
    [1, 1, GRID_CELL * Math.SQRT2],
    [1, -1, GRID_CELL * Math.SQRT2],
    [-1, 1, GRID_CELL * Math.SQRT2],
    [-1, -1, GRID_CELL * Math.SQRT2],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const cr = Math.floor(idx / GRID_COLS);
    const cc = idx % GRID_COLS;
    const baseDist = distPx[idx];

    for (const [dc, dr, stepCost] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
      const ni = nr * GRID_COLS + nc;
      if (blocked[ni]) continue;
      // Avoid diagonal corner-cutting through solid walls
      if (dc !== 0 && dr !== 0) {
        if (blocked[cr * GRID_COLS + nc] || blocked[nr * GRID_COLS + cc]) continue;
      }
      const nextDist = baseDist + stepCost;
      if (nextDist + 0.5 < distPx[ni]) {
        distPx[ni] = nextDist;
        queue.push(ni);
      }
    }
  }

  const field: CourseDistanceField = {
    cols: GRID_COLS,
    rows: GRID_ROWS,
    cell: GRID_CELL,
    distPx,
  };
  distanceFieldCache.set(course.id, field);
  return field;
}

/**
 * Fine-grid (6px) wide-corridor BFS verifying an unobstructed playable lane
 * of width >= 2.8x ball diameter (61.6px -> centerline clearance >= 30.8px)
 * from a starting coordinate to target coordinates.
 */
function runWideCorridorBFS(
  course: MiniGolfCourse,
  seedX: number,
  seedY: number,
  clearance: number,
  includeDynamicBumpers: boolean,
): Uint8Array {
  const total = VAL_COLS * VAL_ROWS;
  const blocked = new Uint8Array(total);
  for (let r = 0; r < VAL_ROWS; r++) {
    const cy = r * VALIDATOR_CELL + VALIDATOR_CELL * 0.5;
    for (let c = 0; c < VAL_COLS; c++) {
      const cx = c * VALIDATOR_CELL + VALIDATOR_CELL * 0.5;
      if (isCourseCellBlocked(course, cx, cy, clearance, includeDynamicBumpers)) {
        blocked[r * VAL_COLS + c] = 1;
      }
    }
  }

  const visited = new Uint8Array(total);
  const queue: number[] = [];
  const sc = Math.max(0, Math.min(VAL_COLS - 1, Math.floor(seedX / VALIDATOR_CELL)));
  const sr = Math.max(0, Math.min(VAL_ROWS - 1, Math.floor(seedY / VALIDATOR_CELL)));

  // Seed closest unblocked cells within 24px of start/cup center
  const seedRadius = 4;
  for (let dr = -seedRadius; dr <= seedRadius; dr++) {
    for (let dc = -seedRadius; dc <= seedRadius; dc++) {
      const nc = sc + dc;
      const nr = sr + dr;
      if (nc < 0 || nc >= VAL_COLS || nr < 0 || nr >= VAL_ROWS) continue;
      const idx = nr * VAL_COLS + nc;
      if (!blocked[idx] && !visited[idx]) {
        visited[idx] = 1;
        queue.push(idx);
      }
    }
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const cr = Math.floor(idx / VAL_COLS);
    const cc = idx % VAL_COLS;
    for (const [dc, dr] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= VAL_COLS || nr < 0 || nr >= VAL_ROWS) continue;
      const ni = nr * VAL_COLS + nc;
      if (blocked[ni] || visited[ni]) continue;
      if (dc !== 0 && dr !== 0) {
        if (blocked[cr * VAL_COLS + nc] || blocked[nr * VAL_COLS + cc]) continue;
      }
      visited[ni] = 1;
      queue.push(ni);
    }
  }

  return visited;
}

function isPointReachedInGrid(visited: Uint8Array, x: number, y: number): boolean {
  const c = Math.max(0, Math.min(VAL_COLS - 1, Math.floor(x / VALIDATOR_CELL)));
  const r = Math.max(0, Math.min(VAL_ROWS - 1, Math.floor(y / VALIDATOR_CELL)));
  for (let dr = -4; dr <= 4; dr++) {
    for (let dc = -4; dc <= 4; dc++) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= VAL_COLS || nr < 0 || nr >= VAL_ROWS) continue;
      if (visited[nr * VAL_COLS + nc]) return true;
    }
  }
  return false;
}

/**
 * Samples the maze-aware shortest walkable path distance (in px) from (x, y) to the nearest cup.
 */
export function sampleCoursePathDistance(
  course: MiniGolfCourse,
  x: number,
  y: number,
): number {
  const field = getCourseDistanceField(course);
  const c = Math.max(0, Math.min(field.cols - 1, Math.floor(x / field.cell)));
  const r = Math.max(0, Math.min(field.rows - 1, Math.floor(y / field.cell)));
  let best = field.distPx[r * field.cols + c];
  if (Number.isFinite(best)) return best;

  // Check immediate 1-cell ring if ball rests right against a brick wall edge
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= field.cols || nr < 0 || nr >= field.rows) continue;
      const d = field.distPx[nr * field.cols + nc];
      if (d < best) best = d;
    }
  }
  return best;
}

/**
 * Computes the local maze-aware descent direction (angle in radians) from (x, y) toward the nearest cup.
 */
export function sampleCourseFlowAngle(
  course: MiniGolfCourse,
  x: number,
  y: number,
): number | null {
  const field = getCourseDistanceField(course);
  const c = Math.max(0, Math.min(field.cols - 1, Math.floor(x / field.cell)));
  const r = Math.max(0, Math.min(field.rows - 1, Math.floor(y / field.cell)));

  // Look 4 cells ahead for the lowest-distance reachable cell to get a smooth corridor heading
  let bestDist = sampleCoursePathDistance(course, x, y);
  let bestDx = 0;
  let bestDy = 0;
  const radius = 4;

  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      if (dc === 0 && dr === 0) continue;
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= field.cols || nr < 0 || nr >= field.rows) continue;
      const d = field.distPx[nr * field.cols + nc];
      if (d < bestDist - 2) {
        bestDist = d;
        bestDx = dc;
        bestDy = dr;
      }
    }
  }

  if (bestDx === 0 && bestDy === 0) return null;
  return Math.atan2(bestDy, bestDx);
}

/**
 * Strictly validates a single Mini Golf course against all 6 map-design rules:
 * 1. Minimum Start-to-Cup Distance (>= 45% course length walkable path; >= 414px if unobstructed)
 * 2. Clear Playable Path (>= 2.8x ball diameter = 61.6px unobstructed corridor)
 * 3. No Closed Boxes / Impossible Traps (all start zones & cups connect cleanly)
 * 4. No Overlapping Elements & >= 1.5x ball radius clearance around cups & safe start/respawn points
 * 5. Fair Hazard Placement (hazards & bumpers leave a real wide bypass or bank-shot corridor)
 * 6. Balanced maxShots (5–7)
 */
export function validateMiniGolfCourseDetailed(
  course: MiniGolfCourse,
): CourseValidationReport {
  const issues: CourseValidationIssue[] = [];
  const startZones = getCourseStartZones(course);
  const holes = getCourseHoles(course);
  const softHazards = getAllSoftHazardZones(course);
  const B = GOLF_WALL_THICKNESS;

  const pushIssue = (rule: CourseValidationIssue['rule'], message: string) => {
    issues.push({
      courseId: course.id,
      courseName: course.name,
      rule,
      message,
    });
  };

  // Rule 6: Balanced maxShots (5–7)
  if (
    course.maxStrokes < MIN_COURSE_MAX_STROKES ||
    course.maxStrokes > MAX_COURSE_MAX_STROKES
  ) {
    pushIssue(
      'maxShots',
      `maxStrokes=${course.maxStrokes} is outside balanced range [${MIN_COURSE_MAX_STROKES}..${MAX_COURSE_MAX_STROKES}]`,
    );
  }

  let minPathPx = Number.POSITIVE_INFINITY;
  let minEuclideanPx = Number.POSITIVE_INFINITY;
  let widePathReachable = true;

  // Track which cups are reachable via the wide 2.8x-ball-diameter corridor
  const cupReachedByWide = holes.map(() => false);

  for (let i = 0; i < startZones.length; i++) {
    const sz = startZones[i];
    const sx = sz.x + sz.w * 0.5;
    const sy = sz.y + sz.h * 0.5;

    // Bounds check
    if (
      sz.x < B ||
      sz.y < B ||
      sz.x + sz.w > GOLF_WORLD_W - B ||
      sz.y + sz.h > GOLF_WORLD_H - B
    ) {
      pushIssue('bounds', `StartZone[${i}] extends outside playable wall bounds`);
    }

    // Rule 4: Start zone must NOT overlap walls, water, sand, ice, pink, dark, sludge, bumpers, spinners, solid props
    const sampleFracs = [0.15, 0.5, 0.85];
    let startOverlapsHard = false;
    let startOverlapsSoft: string | null = null;
    for (const fx of sampleFracs) {
      for (const fy of sampleFracs) {
        const px = sz.x + sz.w * fx;
        const py = sz.y + sz.h * fy;
        if (isCourseCellBlocked(course, px, py, 2, true)) {
          startOverlapsHard = true;
        }
        for (const hz of softHazards) {
          if (pointInZone(px, py, hz.zone)) {
            startOverlapsSoft = hz.label;
          }
        }
      }
    }
    if (startOverlapsHard) {
      pushIssue(
        'overlap',
        `StartZone[${i}] overlaps a wall, water hazard, bumper, spinner, or solid prop`,
      );
    }
    if (startOverlapsSoft) {
      pushIssue(
        'overlap',
        `StartZone[${i}] overlaps a ${startOverlapsSoft} hazard zone`,
      );
    }

    // Safe respawn point clearance (>= 1.5x ball radius around start center)
    if (isCourseCellBlocked(course, sx, sy, MIN_CUP_EDGE_CLEARANCE_PX, true)) {
      pushIssue(
        'overlap',
        `StartZone[${i}] respawn center (${sx}, ${sy}) has < ${MIN_CUP_EDGE_CLEARANCE_PX}px clearance`,
      );
    }

    // Rule 3: Standard reachability (no closed boxes)
    const pathDist = sampleCoursePathDistance(course, sx, sy);
    if (!Number.isFinite(pathDist)) {
      pushIssue('trap', `StartZone[${i}] is trapped with NO walkable path to any cup`);
    } else {
      minPathPx = Math.min(minPathPx, pathDist);
      // Rule 1: Minimum Start-to-Cup Path Distance (>= 45% course length = 414px)
      if (pathDist < MIN_START_TO_CUP_PATH_PX) {
        pushIssue(
          'distance',
          `StartZone[${i}] walkable path to cup is ${Math.round(pathDist)}px (< ${MIN_START_TO_CUP_PATH_PX}px minimum)`,
        );
      }
    }

    // Rule 1: Direct Euclidean & unobstructed line distance check
    for (let hIdx = 0; hIdx < holes.length; hIdx++) {
      const h = holes[hIdx];
      const euclid = Math.hypot(h.x - sx, h.y - sy);
      minEuclideanPx = Math.min(minEuclideanPx, euclid);
      if (euclid < MIN_START_TO_CUP_EUCLIDEAN_PX) {
        pushIssue(
          'distance',
          `StartZone[${i}] is only ${Math.round(euclid)}px from Hole[${hIdx}] (< ${MIN_START_TO_CUP_EUCLIDEAN_PX}px)`,
        );
      } else if (
        euclid < MIN_START_TO_CUP_PATH_PX &&
        isStraightLineClear(course, sx, sy, h.x, h.y)
      ) {
        pushIssue(
          'distance',
          `StartZone[${i}] has an unobstructed ${Math.round(euclid)}px straight shot to Hole[${hIdx}] (< ${MIN_START_TO_CUP_PATH_PX}px)`,
        );
      }
    }

    // Rule 2 & Rule 5: Wide unobstructed playable path (>= 2.8x ball diameter = 61.6px)
    // Check with walls/water/solid props/bumpers/spinners inflated by 30.8px (full 61.6px corridor!)
    const wideVisited = runWideCorridorBFS(
      course,
      sx,
      sy,
      MIN_CORRIDOR_HALF_WIDTH_PX,
      true,
    );
    let anyCupWide = false;
    for (let hIdx = 0; hIdx < holes.length; hIdx++) {
      if (isPointReachedInGrid(wideVisited, holes[hIdx].x, holes[hIdx].y)) {
        anyCupWide = true;
        cupReachedByWide[hIdx] = true;
      }
    }
    if (!anyCupWide) {
      widePathReachable = false;
      pushIssue(
        'corridor',
        `StartZone[${i}] lacks a clear >= ${MIN_CORRIDOR_WIDTH_PX.toFixed(1)}px (2.8x ball diameter) corridor to any cup`,
      );
    }
  }

  // Rule 4: Cup non-overlap & >= 1.5x ball radius clearance around every cup
  const cupHardClearance = GOLF_HOLE_RADIUS + MIN_CUP_EDGE_CLEARANCE_PX; // 15 + 16.5 = 31.5px from cup center
  for (let i = 0; i < holes.length; i++) {
    const h = holes[i];
    if (isCourseCellBlocked(course, h.x, h.y, cupHardClearance, true)) {
      pushIssue(
        'overlap',
        `Hole[${i}] (${h.x}, ${h.y}) violates >= ${MIN_CUP_EDGE_CLEARANCE_PX}px rim clearance from a wall, water, bumper, spinner, or solid prop`,
      );
    }
    for (const hz of softHazards) {
      const d = distanceToZone(h.x, h.y, hz.zone);
      if (d < MIN_CUP_EDGE_CLEARANCE_PX) {
        pushIssue(
          'overlap',
          `Hole[${i}] (${h.x}, ${h.y}) is ${Math.round(d)}px from ${hz.label} hazard (< ${MIN_CUP_EDGE_CLEARANCE_PX}px clearance)`,
        );
      }
    }
    if (!cupReachedByWide[i]) {
      widePathReachable = false;
      pushIssue(
        'hazard',
        `Hole[${i}] (${h.x}, ${h.y}) is sealed or lacks a clear >= ${MIN_CORRIDOR_WIDTH_PX.toFixed(1)}px approach lane`,
      );
    }
  }

  // Tee respawn safety check
  if (isCourseCellBlocked(course, course.tee.x, course.tee.y, MIN_CUP_EDGE_CLEARANCE_PX, true)) {
    pushIssue(
      'overlap',
      `Tee (${course.tee.x}, ${course.tee.y}) violates >= ${MIN_CUP_EDGE_CLEARANCE_PX}px clearance`,
    );
  }

  // Arrow zone bounds check
  if (course.arrowZones) {
    for (let i = 0; i < course.arrowZones.length; i++) {
      const az = course.arrowZones[i];
      if (
        az.x < B ||
        az.y < B ||
        az.x + az.w > GOLF_WORLD_W - B ||
        az.y + az.h > GOLF_WORLD_H - B
      ) {
        pushIssue('bounds', `ArrowZone[${i}] extends outside interior course bounds`);
      }
    }
  }

  return {
    courseId: course.id,
    courseName: course.name,
    index: course.index,
    passed: issues.length === 0,
    minPathPx: Number.isFinite(minPathPx) ? Math.round(minPathPx) : -1,
    minEuclideanPx: Number.isFinite(minEuclideanPx) ? Math.round(minEuclideanPx) : -1,
    widePathReachable,
    maxStrokes: course.maxStrokes,
    issues,
  };
}

export function validateMiniGolfCourse(
  course: MiniGolfCourse,
): CourseValidationIssue[] {
  return validateMiniGolfCourseDetailed(course).issues;
}

/**
 * Audits ALL courses in MINI_GOLF_COURSES and returns detailed per-hole reports.
 */
export function validateAllMiniGolfCoursesDetailed(): CourseValidationReport[] {
  distanceFieldCache.clear();
  return MINI_GOLF_COURSES.map((course) => validateMiniGolfCourseDetailed(course));
}

/**
 * Audits all courses in MINI_GOLF_COURSES and returns every discovered issue.
 */
export function validateAllMiniGolfCourses(): CourseValidationIssue[] {
  const allIssues: CourseValidationIssue[] = [];
  for (const report of validateAllMiniGolfCoursesDetailed()) {
    allIssues.push(...report.issues);
  }
  return allIssues;
}
