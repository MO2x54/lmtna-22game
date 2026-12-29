import {
  GOLF_BALL_RADIUS,
  GOLF_HOLE_RADIUS,
  GOLF_WALL_THICKNESS,
  GOLF_WORLD_H,
  GOLF_WORLD_W,
  getCourseHoles,
  getCourseStartZones,
  type GolfPoint,
  type GolfProp,
  type GolfZoneShape,
  type MiniGolfCourse,
} from '../data/miniGolfCourses';
import { getMovingGateRectAt, getSpinnerBarEndpoints } from './miniGolfPhysics';

export interface BallColorPalette {
  fill: string;
  rim: string;
  accent: string;
}

export const GOLF_CONVEYOR_VISUAL_SCROLL_PX_PER_SEC = 16;

export interface BallTrailPoint {
  x: number;
  y: number;
}

/**
 * Draws any GolfZoneShape path onto ctx.
 * For 'blob', generates a smooth closed quadratic midpoint Bezier spline so lakes,
 * sand dunes, dark tar zones, and pink sticky blobs have organic curved shorelines.
 */
export function drawZonePath(
  ctx: CanvasRenderingContext2D,
  zone: GolfZoneShape,
): void {
  ctx.beginPath();
  if (zone.kind === 'rect') {
    ctx.roundRect(zone.x, zone.y, zone.w, zone.h, 8);
    return;
  }
  if (zone.kind === 'circle') {
    ctx.arc(zone.x, zone.y, zone.r, 0, Math.PI * 2);
    return;
  }
  if (zone.kind === 'ellipse') {
    ctx.ellipse(zone.cx, zone.cy, zone.rx, zone.ry, 0, 0, Math.PI * 2);
    return;
  }
  const pts = zone.points;
  const n = pts.length;
  if (n < 3) return;

  const firstMidX = (pts[n - 1].x + pts[0].x) * 0.5;
  const firstMidY = (pts[n - 1].y + pts[0].y) * 0.5;
  ctx.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < n; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const midX = (curr.x + next.x) * 0.5;
    const midY = (curr.y + next.y) * 0.5;
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  ctx.closePath();
}

/**
 * Draws a 2.5D extruded terracotta brick wall rectangle with:
 * - Soft offset ground drop shadow
 * - 6px dark vertical front face below the top bevel
 * - Staggered brick mortar courses & warm tile shade variation
 * - Crisp top highlight bevel
 */
export function drawBrickRect25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseColor: string,
  frontFaceColor: string,
  darkColor: string,
  mortarColor: string,
  extrudeDepth = 6,
): void {
  const depth = Math.min(extrudeDepth, Math.max(3, h * 0.28));

  ctx.save();
  // Ground contact shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.fillRect(x + 3, y + 4 + depth * 0.4, w, h);

  // 2.5D extruded vertical front face (lower edge lip)
  if (depth > 0 && h >= 8) {
    ctx.fillStyle = frontFaceColor;
    ctx.fillRect(x, y + h - depth, w, depth + 2);
    // Subtle vertical mortar ticks on front face
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.lineWidth = 1;
    for (let bx = x + 12; bx < x + w - 4; bx += 18) {
      ctx.beginPath();
      ctx.moveTo(bx, y + h - depth);
      ctx.lineTo(bx, y + h + 2);
      ctx.stroke();
    }
    // Bottom rim outline
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + h + 2);
    ctx.lineTo(x + w, y + h + 2);
    ctx.stroke();
  }

  const topH = Math.max(4, h - depth);

  // Top surface fill
  ctx.fillStyle = baseColor;
  ctx.fillRect(x, y, w, topH);

  // Brick mortar texture clipped to top surface
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, topH);
  ctx.clip();

  const rowH = 9;
  const brickW = 18;
  // Subtle brick tile variation for organic warmth
  for (let row = 0; row * rowH < topH + rowH; row++) {
    const ry = y + row * rowH;
    const offset = row % 2 === 0 ? 0 : brickW * 0.5;
    for (let bx = x - brickW + offset; bx < x + w + brickW; bx += brickW) {
      const hash = Math.abs(Math.floor(bx * 13 + ry * 29)) % 5;
      if (hash === 0) {
        ctx.fillStyle = 'rgba(255, 240, 210, 0.12)';
        ctx.fillRect(bx + 1, ry + 1, brickW - 2, rowH - 2);
      } else if (hash === 3) {
        ctx.fillStyle = 'rgba(92, 38, 6, 0.11)';
        ctx.fillRect(bx + 1, ry + 1, brickW - 2, rowH - 2);
      }
    }
  }

  ctx.strokeStyle = mortarColor;
  ctx.lineWidth = 1;
  for (let row = 0; row * rowH < topH + rowH; row++) {
    const ry = y + row * rowH;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + w, ry);
    ctx.stroke();

    const offset = row % 2 === 0 ? 0 : brickW * 0.5;
    for (let bx = x - brickW + offset; bx < x + w + brickW; bx += brickW) {
      ctx.beginPath();
      ctx.moveTo(bx, ry);
      ctx.lineTo(bx, ry + rowH);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Crisp sunlit top-left bevel highlight
  ctx.strokeStyle = 'rgba(255, 250, 235, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 0.8, y + topH - 0.8);
  ctx.lineTo(x + 0.8, y + 0.8);
  ctx.lineTo(x + w - 0.8, y + 0.8);
  ctx.stroke();

  // Crisp shaded bottom-right lip between top surface and front face
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + w - 0.5, y);
  ctx.lineTo(x + w - 0.5, y + topH);
  ctx.lineTo(x, y + topH);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a 2.5D brick triangle (sawtooth teeth, 45° beveled corners, diamond wedges).
 */
export function drawBrickTriangle25D(
  ctx: CanvasRenderingContext2D,
  points: [GolfPoint, GolfPoint, GolfPoint],
  baseColor: string,
  frontFaceColor: string,
  darkColor: string,
  mortarColor: string,
): void {
  const [a, b, c] = points;
  const minX = Math.min(a.x, b.x, c.x);
  const maxX = Math.max(a.x, b.x, c.x);
  const minY = Math.min(a.y, b.y, c.y);
  const maxY = Math.max(a.y, b.y, c.y);
  const depth = 5;

  ctx.save();
  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.moveTo(a.x + 3, a.y + depth + 2);
  ctx.lineTo(b.x + 3, b.y + depth + 2);
  ctx.lineTo(c.x + 3, c.y + depth + 2);
  ctx.closePath();
  ctx.fill();

  // 2.5D extruded vertical skirt
  ctx.fillStyle = frontFaceColor;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y + depth);
  ctx.lineTo(b.x, b.y + depth);
  ctx.lineTo(c.x, c.y + depth);
  ctx.closePath();
  ctx.fill();

  // Connect original vertices to extruded vertices for solid side faces
  const verts = [a, b, c];
  for (let i = 0; i < 3; i++) {
    const p1 = verts[i];
    const p2 = verts[(i + 1) % 3];
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y + depth);
    ctx.lineTo(p1.x, p1.y + depth);
    ctx.closePath();
    ctx.fill();
  }

  // Top brick surface
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.closePath();
  ctx.fillStyle = baseColor;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = mortarColor;
  ctx.lineWidth = 1;
  const rowH = 9;
  const brickW = 18;
  for (let row = 0; minY + row * rowH < maxY + rowH; row++) {
    const ry = minY + row * rowH;
    ctx.beginPath();
    ctx.moveTo(minX, ry);
    ctx.lineTo(maxX, ry);
    ctx.stroke();
    const offset = row % 2 === 0 ? 0 : brickW * 0.5;
    for (let bx = minX - brickW + offset; bx < maxX + brickW; bx += brickW) {
      ctx.beginPath();
      ctx.moveTo(bx, ry);
      ctx.lineTo(bx, ry + rowH);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws layered 2.5D environmental props matching video_1.mp4's playful rural/arcade aesthetic.
 */
export function draw25DProp(
  ctx: CanvasRenderingContext2D,
  prop: GolfProp,
  clockSec: number,
): void {
  const s = prop.scale ?? 1;
  const flip = prop.flipX ? -1 : 1;

  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(s * flip, s);

  switch (prop.kind) {
    case 'house': {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(4, 15, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Front cream wall
      ctx.fillStyle = '#FFF6E5';
      ctx.fillRect(-19, -8, 25, 22);
      // Shaded right wall (2.5D side face)
      ctx.fillStyle = '#E5D3B3';
      ctx.beginPath();
      ctx.moveTo(6, -8);
      ctx.lineTo(19, -14);
      ctx.lineTo(19, 8);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.fill();

      // Pitched red roof (front slope)
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-22, -7);
      ctx.lineTo(-6, -24);
      ctx.lineTo(9, -7);
      ctx.closePath();
      ctx.fill();

      // Pitched red roof (right 2.5D slope)
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(8, -29);
      ctx.lineTo(22, -13);
      ctx.lineTo(9, -7);
      ctx.closePath();
      ctx.fill();

      // Crisp gable trim
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-21, -7);
      ctx.lineTo(-6, -23);
      ctx.lineTo(8, -7);
      ctx.stroke();

      // Chimney
      ctx.fillStyle = '#9A3412';
      ctx.fillRect(4, -27, 5, 9);

      // Door & sky-blue window
      ctx.fillStyle = '#854D0E';
      ctx.fillRect(-10, 2, 7, 12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-16, -3, 6, 5);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.strokeRect(-16, -3, 6, 5);
      // Side window
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(10, -4, 5, 5);
      break;
    }

    case 'barn': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
      ctx.beginPath();
      ctx.ellipse(5, 18, 32, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shaded right wall
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(10, -10);
      ctx.lineTo(25, -17);
      ctx.lineTo(25, 9);
      ctx.lineTo(10, 16);
      ctx.closePath();
      ctx.fill();

      // Main front red barn facade
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-24, 16);
      ctx.lineTo(-24, -8);
      ctx.lineTo(-16, -20);
      ctx.lineTo(-7, -26);
      ctx.lineTo(3, -20);
      ctx.lineTo(10, -8);
      ctx.lineTo(10, 16);
      ctx.closePath();
      ctx.fill();

      // Gambrel roof side
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.moveTo(-7, -26);
      ctx.lineTo(9, -32);
      ctx.lineTo(27, -15);
      ctx.lineTo(10, -8);
      ctx.closePath();
      ctx.fill();

      // White roof trim
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-25, -7);
      ctx.lineTo(-16, -20);
      ctx.lineTo(-7, -26);
      ctx.lineTo(3, -20);
      ctx.lineTo(11, -7);
      ctx.stroke();

      // Classic white X barn doors
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-16, 0, 18, 16);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-16, 0, 18, 16);
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(2, 16);
      ctx.moveTo(2, 0);
      ctx.lineTo(-16, 16);
      ctx.stroke();

      // Hayloft window
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-10, -15, 7, 7);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-10, -15, 7, 7);
      break;
    }

    case 'windmill': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(4, 18, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tapered 2.5D timber tower
      ctx.fillStyle = '#D99B52';
      ctx.beginPath();
      ctx.moveTo(-12, 16);
      ctx.lineTo(-7, -18);
      ctx.lineTo(7, -18);
      ctx.lineTo(12, 16);
      ctx.closePath();
      ctx.fill();

      // Right shaded facet
      ctx.fillStyle = '#B57630';
      ctx.beginPath();
      ctx.moveTo(1, -18);
      ctx.lineTo(7, -18);
      ctx.lineTo(12, 16);
      ctx.lineTo(2, 16);
      ctx.closePath();
      ctx.fill();

      // Dark arched doorway
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.roundRect(-4, 4, 8, 12, [4, 4, 0, 0]);
      ctx.fill();

      // Red conical cap
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-9, -17);
      ctx.lineTo(0, -28);
      ctx.lineTo(9, -17);
      ctx.closePath();
      ctx.fill();

      // Rotating 4-blade wooden sails
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(clockSec * 1.15);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        // Sail spar
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -24);
        ctx.stroke();
        // Cream cloth lattice sail
        ctx.fillStyle = 'rgba(255, 251, 235, 0.92)';
        ctx.fillRect(1, -22, 6, 15);
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(1, -22, 6, 15);
      }
      // Hub pin
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'tractor': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(2, 12, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear large wheel (back)
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-10, 6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-10, 6, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Blue chassis & engine hood
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.roundRect(-14, -6, 28, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(-13, -6, 26, 4);

      // Cab & windshield
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(-14, -17, 13, 11);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(-11, -15, 8, 7);
      ctx.fillStyle = '#1E40AF';
      ctx.fillRect(-16, -19, 17, 3);

      // Exhaust stack
      ctx.fillStyle = '#475569';
      ctx.fillRect(7, -14, 3, 9);

      // Front small wheel
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(10, 8, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(10, 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'truck': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(2, 11, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cargo bed (left/back)
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(-20, -4, 18, 11);
      ctx.fillStyle = '#7F1D1D';
      ctx.fillRect(-18, -2, 14, 4);

      // Pickup cab (right/front)
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(-3, -12, 19, 19, 3);
      ctx.fill();
      // Windshield
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(3, -10, 9, 6);
      // Headlight
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(14, -1, 3, 4);

      // Wheels
      for (const wx of [-12, 9]) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(wx, 8, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(wx, 8, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'tree-green': {
      // Soft ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(4, 12, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sturdy brown trunk
      ctx.fillStyle = '#7C431D';
      ctx.fillRect(-3.5, 0, 7, 12);
      ctx.fillStyle = '#5B2F12';
      ctx.fillRect(0.5, 0, 3, 12);

      // Isometric blocky/layered green canopy (Plato voxel-lite style!)
      // Left sunlit face
      ctx.fillStyle = '#38A126';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-15, -14);
      ctx.lineTo(-15, 1);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();

      // Right shaded face
      ctx.fillStyle = '#247318';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(15, -14);
      ctx.lineTo(15, 1);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();

      // Bright top diamond crown
      ctx.fillStyle = '#65C932';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(15, -18);
      ctx.lineTo(0, -9);
      ctx.lineTo(-15, -18);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'tree-autumn': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(4, 12, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7C431D';
      ctx.fillRect(-3.5, 0, 7, 12);
      ctx.fillStyle = '#5B2F12';
      ctx.fillRect(0.5, 0, 3, 12);

      // Left sunlit warm orange face
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-15, -14);
      ctx.lineTo(-15, 1);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();

      // Right shaded burnt-amber face
      ctx.fillStyle = '#C2410C';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(15, -14);
      ctx.lineTo(15, 1);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();

      // Bright golden-orange top crown
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(15, -18);
      ctx.lineTo(0, -9);
      ctx.lineTo(-15, -18);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'pine': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(4, 12, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#6D3B18';
      ctx.fillRect(-3, 2, 6, 10);

      // Three layered evergreen cone tiers
      const tiers = [
        { y: 4, w: 15, h: 14 },
        { y: -4, w: 12, h: 13 },
        { y: -12, w: 9, h: 12 },
      ];
      for (const tier of tiers) {
        // Left sunlit slope
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.moveTo(0, tier.y - tier.h);
        ctx.lineTo(-tier.w, tier.y);
        ctx.lineTo(0, tier.y + 3);
        ctx.closePath();
        ctx.fill();

        // Right shaded slope
        ctx.fillStyle = '#14532D';
        ctx.beginPath();
        ctx.moveTo(0, tier.y - tier.h);
        ctx.lineTo(tier.w, tier.y);
        ctx.lineTo(0, tier.y + 3);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'tent': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(4, 12, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Right shaded side roof
      ctx.fillStyle = '#4D7C0F';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(16, -12);
      ctx.lineTo(22, 9);
      ctx.lineTo(6, 13);
      ctx.closePath();
      ctx.fill();

      // Front olive-lime A-frame
      ctx.fillStyle = '#84CC16';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(-16, 13);
      ctx.lineTo(6, 13);
      ctx.closePath();
      ctx.fill();

      // Dark doorway flap
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(-10, 13);
      ctx.lineTo(1, 13);
      ctx.closePath();
      ctx.fill();

      // Golden ridge pole
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(16, -12);
      ctx.stroke();
      break;
    }

    case 'cow': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(2, 9, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-9, 2, 3, 7);
      ctx.fillRect(-3, 3, 3, 6);
      ctx.fillRect(4, 2, 3, 7);
      ctx.fillRect(9, 3, 3, 6);

      // White body
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-12, -7, 22, 11, 4);
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Black dairy spots
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(-5, -3, 3.8, 0, Math.PI * 2);
      ctx.arc(4, -1, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Head & pink snout
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(7, -10, 8, 8, 2.5);
      ctx.fill();
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(11, -5, 4.5, 3.5);
      // Eye
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(10, -8, 1.8, 1.8);
      break;
    }

    case 'sheep': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(1, 8, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.fillStyle = '#334155';
      ctx.fillRect(-6, 2, 2.5, 6);
      ctx.fillRect(4, 2, 2.5, 6);

      // Fluffy cream wool cloud
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(-5, -2, 6, 0, Math.PI * 2);
      ctx.arc(1, -4, 6.5, 0, Math.PI * 2);
      ctx.arc(6, -1, 5.5, 0, Math.PI * 2);
      ctx.arc(0, 1, 6, 0, Math.PI * 2);
      ctx.fill();

      // Dark face
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(9, -2, 4.2, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // White eye dot
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(9.5, -3.5, 1.6, 1.6);
      break;
    }

    case 'chicken': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.beginPath();
      ctx.ellipse(1, 6, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, 2);
      ctx.lineTo(-2, 6);
      ctx.moveTo(2, 2);
      ctx.lineTo(2, 6);
      ctx.stroke();

      // Plump body
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, -1, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Red comb & orange beak
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(4, -7, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(6.5, -3);
      ctx.lineTo(10.5, -1.5);
      ctx.lineTo(6.5, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'boat': {
      const bob = Math.sin(clockSec * 2.2 + prop.x * 0.05) * 2.2;
      ctx.translate(0, bob);

      // Gentle water ripple ring around hull
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 10, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Hull shadow
      ctx.fillStyle = 'rgba(12, 74, 110, 0.35)';
      ctx.beginPath();
      ctx.ellipse(2, 5, 19, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Orange 2.5D inflatable/wooden rowboat hull
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(-19, -2);
      ctx.lineTo(-10, -9);
      ctx.lineTo(12, -9);
      ctx.lineTo(20, -1);
      ctx.lineTo(12, 7);
      ctx.lineTo(-11, 7);
      ctx.closePath();
      ctx.fill();

      // Crisp white side bumper stripes
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-10, -8, 4, 5);
      ctx.fillRect(3, -8, 4, 5);

      // Inner cockpit deck
      ctx.fillStyle = '#9A3412';
      ctx.beginPath();
      ctx.roundRect(-10, -4, 20, 7, 3);
      ctx.fill();
      // Wooden bench seat
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(-3, -4, 6, 7);

      // Tiny fishing rod & bobber ripple in water
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.lineTo(19, -11);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(19, -11);
      ctx.lineTo(24, 9);
      ctx.stroke();

      const ringR = 3 + ((clockSec * 5) % 6);
      ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.15, 1 - ringR / 10)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(24, 10, ringR * 1.4, ringR * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'signpost': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(3, 12, 9, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden post
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-2.5, -18, 5, 30);

      // Upper arrow board (right)
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-11, -15);
      ctx.lineTo(10, -15);
      ctx.lineTo(15, -11.5);
      ctx.lineTo(10, -8);
      ctx.lineTo(-11, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Lower arrow board (left)
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(11, -5);
      ctx.lineTo(-9, -5);
      ctx.lineTo(-14, -1.5);
      ctx.lineTo(-9, 2);
      ctx.lineTo(11, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/**
 * Renders the complete 2.5D course: grass/snow turf, organic water/sand/dark/ice/pink zones,
 * 8-dir conveyors, multi start pads, extruded brick walls, props, spinners, bumpers, portals & twin cups.
 */
export function drawCourse25D(
  ctx: CanvasRenderingContext2D,
  course: MiniGolfCourse,
  clockSec: number,
  highlightStartZone: boolean,
  maxStrokesForHole: number,
): void {
  const B = GOLF_WALL_THICKNESS;
  const W = GOLF_WORLD_W;
  const H = GOLF_WORLD_H;

  let turfA = '#7CC41B';
  let turfB = '#73BC17';
  let wallBase = '#D9822B';
  let wallFront = '#A45414';
  let wallDark = '#7D3C0A';
  let mortar = 'rgba(116, 52, 10, 0.34)';

  if (course.theme === 'snow') {
    turfA = '#CFEAF9';
    turfB = '#DCF0FC';
  } else if (course.theme === 'desert') {
    turfA = '#7CB23D';
    turfB = '#74AA37';
    wallBase = '#CC742D';
    wallFront = '#964C15';
    wallDark = '#70370B';
  } else if (course.theme === 'night') {
    turfA = '#276B4B';
    turfB = '#226143';
    wallBase = '#947256';
    wallFront = '#654B36';
    wallDark = '#483424';
  }

  // 1. Base playing turf
  ctx.fillStyle = turfA;
  ctx.fillRect(B, B, W - B * 2, H - B * 2);

  if (course.theme === 'snow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    const step = 26;
    for (let y = B + 13; y < H - B; y += step) {
      for (let x = B + 13; x < W - B; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x + 4, y);
        ctx.lineTo(x, y + 4);
        ctx.lineTo(x - 4, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    // Subtle mowed fairway stripes
    const stripeW = 44;
    ctx.fillStyle = turfB;
    for (let x = B; x < W - B; x += stripeW * 2) {
      ctx.fillRect(x, B, Math.min(stripeW, W - B - x), H - B * 2);
    }

    // Tiny subtle grass texture flecks (matching video_1.mp4's bright crisp turf feel)
    ctx.fillStyle = 'rgba(176, 236, 74, 0.42)';
    for (let gy = B + 28; gy < H - B - 20; gy += 74) {
      for (let gx = B + 26; gx < W - B - 20; gx += 78) {
        const jx = ((gx * 23 + gy * 17) % 34) - 17;
        const jy = ((gx * 13 + gy * 31) % 30) - 15;
        ctx.fillRect(gx + jx, gy + jy, 4.5, 2.2);
        ctx.fillRect(gx + jx + 6, gy + jy + 4, 3.5, 2);
      }
    }
  }

  // 2. Grass terraces on snow stages
  if (course.grassTerraces) {
    for (const terrace of course.grassTerraces) {
      ctx.save();
      ctx.fillStyle = '#7CC41B';
      ctx.fillRect(terrace.x, terrace.y, terrace.w, terrace.h);
      ctx.fillStyle = '#65A614';
      ctx.fillRect(terrace.x, terrace.y + terrace.h - 4, terrace.w, 4);
      ctx.restore();
    }
  }

  // 3. Water lakes & rivers (vivid sky-blue with animated white wave bars & shore rim)
  if (course.waterZones) {
    for (const wz of course.waterZones) {
      ctx.save();
      drawZonePath(ctx, wz);
      ctx.fillStyle = '#1EA2FC';
      ctx.fill();
      ctx.clip();

      // Subtle depth gradient
      const wGrad = ctx.createLinearGradient(0, B, 0, H - B);
      wGrad.addColorStop(0, 'rgba(125, 211, 252, 0.16)');
      wGrad.addColorStop(1, 'rgba(12, 108, 206, 0.26)');
      ctx.fillStyle = wGrad;
      ctx.fillRect(0, 0, W, H);

      // Animated crisp white wave streaks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      const shift = Math.sin(clockSec * 1.45) * 7;
      for (let wy = B + 18; wy < H - B; wy += 44) {
        for (let wx = B + 14; wx < W - B; wx += 96) {
          const offset = (Math.floor(wy / 44) % 2) * 42;
          ctx.beginPath();
          ctx.roundRect(wx + offset + shift, wy, 28, 5.5, 3);
          ctx.fill();
        }
      }
      ctx.restore();

      // Shore rim
      ctx.save();
      drawZonePath(ctx, wz);
      ctx.strokeStyle = 'rgba(14, 116, 198, 0.48)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Safe islands / bridges over water
  if (course.safeIslands) {
    for (const isl of course.safeIslands) {
      ctx.save();
      drawZonePath(ctx, isl);
      ctx.fillStyle = turfA;
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawZonePath(ctx, isl);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Dark navy/charcoal shadow-tar zone (Hole 3 video match!)
  if (course.darkZones) {
    for (const dz of course.darkZones) {
      ctx.save();
      drawZonePath(ctx, dz);
      ctx.fillStyle = '#384054';
      ctx.fill();
      ctx.clip();

      // Subtle pale-slate animated horizontal ripple dashes
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      const dShift = Math.sin(clockSec * 1.1) * 4;
      for (let dy = B + 20; dy < H - B; dy += 36) {
        for (let dx = B + 18; dx < W - B; dx += 72) {
          const off = (Math.floor(dy / 36) % 2) * 28;
          ctx.beginPath();
          ctx.roundRect(dx + off + dShift, dy, 22, 4, 2);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.save();
      drawZonePath(ctx, dz);
      ctx.strokeStyle = '#232938';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6. Localized sparkling pale-blue slippery ice patches (Holes 10 & 17)
  if (course.iceZones) {
    for (const iz of course.iceZones) {
      ctx.save();
      drawZonePath(ctx, iz);
      ctx.fillStyle = '#C7E9FD';
      ctx.fill();
      ctx.clip();

      // Glossy diagonal sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W * 0.58, H);
      ctx.lineTo(0, H * 0.65);
      ctx.closePath();
      ctx.fill();

      // Crisp white diamond sparkles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      const step = 22;
      for (let iy = B + 11; iy < H - B; iy += step) {
        for (let ix = B + 11; ix < W - B; ix += step) {
          const twinkle =
            0.78 + 0.22 * Math.sin(clockSec * 2.4 + ix * 0.08 + iy * 0.06);
          const r = 3.5 * twinkle;
          ctx.beginPath();
          ctx.moveTo(ix, iy - r);
          ctx.lineTo(ix + r, iy);
          ctx.lineTo(ix, iy + r);
          ctx.lineTo(ix - r, iy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.save();
      drawZonePath(ctx, iz);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 7. Organic sand dunes with warm multi-tone speckled grains
  if (course.sandZones) {
    for (const sz of course.sandZones) {
      ctx.save();
      drawZonePath(ctx, sz);
      ctx.fillStyle = '#F3DC92';
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = 'rgba(176, 138, 56, 0.38)';
      for (let sy = B + 8; sy < H - B; sy += 15) {
        for (let sx = B + 8; sx < W - B; sx += 16) {
          const jx = ((sx * 17 + sy * 31) % 11) - 5;
          const jy = ((sx * 29 + sy * 13) % 9) - 4;
          ctx.fillRect(sx + jx, sy + jy, 2.4, 2.4);
        }
      }
      ctx.restore();

      ctx.save();
      drawZonePath(ctx, sz);
      ctx.strokeStyle = 'rgba(196, 158, 76, 0.62)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 8. Grounded pastel pink sticky zones (crisp recessed rim & non-floating contact)
  if (course.pinkZones) {
    for (const pz of course.pinkZones) {
      ctx.save();
      drawZonePath(ctx, pz);
      ctx.fillStyle = '#F2ABC6';
      ctx.fill();
      ctx.clip();

      // Subtle grounded inner recess depth along top-left edge so the zone sits flush in the turf
      ctx.strokeStyle = 'rgba(157, 63, 102, 0.24)';
      ctx.lineWidth = 6;
      drawZonePath(ctx, pz);
      ctx.stroke();

      // Matte sticky-gel surface patches anchored flush on the ground (no floating drift)
      ctx.fillStyle = 'rgba(255, 240, 246, 0.56)';
      for (let py = B + 18; py < H - B; py += 40) {
        for (let px = B + 16; px < W - B; px += 46) {
          const ox = ((px * 7 + py * 11) % 9) - 4;
          ctx.beginPath();
          ctx.roundRect(px + ox, py, 14, 3.8, 2);
          ctx.roundRect(px + ox + 4, py + 6.5, 9, 3.0, 1.5);
          ctx.fill();
        }
      }
      ctx.restore();

      // Crisp grounded outer contact border
      ctx.save();
      drawZonePath(ctx, pz);
      ctx.strokeStyle = '#C96F95';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 9. Sludge / bog zones
  if (course.sludgeZones) {
    for (const sl of course.sludgeZones) {
      ctx.save();
      drawZonePath(ctx, sl);
      ctx.fillStyle = '#3F4B32';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = 'rgba(134, 165, 92, 0.28)';
      for (let sy = B + 16; sy < H - B; sy += 24) {
        for (let sx = B + 16; sx < W - B; sx += 26) {
          ctx.beginPath();
          ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.save();
      drawZonePath(ctx, sl);
      ctx.strokeStyle = 'rgba(110, 130, 80, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 10. 8-Direction Animated Conveyor Arrow Zones (calm visual scroll speed decoupled from brisk physics push)
  if (course.arrowZones) {
    for (const az of course.arrowZones) {
      const ang = Math.atan2(az.fy, az.fx);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(az.x, az.y, az.w, az.h, 6);
      ctx.fillStyle =
        course.theme === 'snow'
          ? 'rgba(56, 130, 185, 0.22)'
          : 'rgba(34, 72, 12, 0.28)';
      ctx.fill();
      ctx.clip();

      const spacing = 30;
      const flow = (clockSec * GOLF_CONVEYOR_VISUAL_SCROLL_PX_PER_SEC) % spacing;
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);

      ctx.strokeStyle =
        course.theme === 'snow'
          ? 'rgba(255, 255, 255, 0.94)'
          : 'rgba(236, 255, 206, 0.92)';
      ctx.lineWidth = 2.7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let y = az.y - spacing; y <= az.y + az.h + spacing; y += spacing) {
        for (let x = az.x - spacing; x <= az.x + az.w + spacing; x += spacing) {
          const px = x + ux * flow;
          const py = y + uy * flow;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-6.5, 0);
          ctx.lineTo(5.5, 0);
          ctx.moveTo(0.8, -4.8);
          ctx.lineTo(6.5, 0);
          ctx.lineTo(0.8, 4.8);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }

  // 11. Slopes (calm decoupled chevron motion)
  if (course.slopes) {
    for (const sl of course.slopes) {
      const ang = Math.atan2(sl.fy, sl.fx);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(sl.x, sl.y, sl.w, sl.h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2;
      ctx.translate(sl.x + sl.w / 2, sl.y + sl.h / 2);
      ctx.rotate(ang);
      for (let k = -1; k <= 1; k++) {
        const ox = k * 22 + ((clockSec * 12) % 22) - 11;
        ctx.beginPath();
        ctx.moveTo(ox - 5, -8);
        ctx.lineTo(ox + 5, 0);
        ctx.lineTo(ox - 5, 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 12. Checkered Start Placement Pad(s) — supports single AND dual start pads (Holes 1 & 2)
  const startZones = getCourseStartZones(course);
  for (const sz of startZones) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(sz.x, sz.y, sz.w, sz.h);
    ctx.clip();
    const cell = 14;
    for (let cy = sz.y; cy < sz.y + sz.h; cy += cell) {
      for (let cx = sz.x; cx < sz.x + sz.w; cx += cell) {
        const even =
          (Math.floor((cx - sz.x) / cell) + Math.floor((cy - sz.y) / cell)) %
            2 ===
          0;
        if (course.theme === 'snow') {
          ctx.fillStyle = even
            ? 'rgba(92, 128, 156, 0.36)'
            : 'rgba(155, 190, 214, 0.34)';
        } else {
          ctx.fillStyle = even
            ? 'rgba(26, 60, 14, 0.44)'
            : 'rgba(68, 122, 30, 0.32)';
        }
        ctx.fillRect(cx, cy, cell, cell);
      }
    }
    ctx.restore();

    ctx.save();
    if (highlightStartZone) {
      const pulse = 0.55 + 0.45 * Math.sin(clockSec * 5.2);
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.58 + pulse * 0.42})`;
      ctx.lineWidth = 4.5;
      ctx.strokeRect(sz.x - 2, sz.y - 2, sz.w + 4, sz.h + 4);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(sz.x, sz.y, sz.w, sz.h);
    ctx.restore();
  }

  // 13. Rainbow Vortex Portals
  if (course.portals) {
    const spiralPalettes = [
      ['#EF4444', '#F59E0B', '#22C55E', '#06B6D4', '#8B5CF6'],
      ['#EC4899', '#A855F7', '#3B82F6', '#10B981', '#FACC15'],
      ['#F97316', '#EAB308', '#14B8A6', '#6366F1', '#F43F5E'],
    ];
    for (const portal of course.portals) {
      const palette =
        spiralPalettes[(portal.colorIndex ?? 0) % spiralPalettes.length];
      const spin = clockSec * (portal.targetId ? 3.2 : -3.2);
      ctx.save();
      ctx.translate(portal.x, portal.y);

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, portal.r + 7);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
      glow.addColorStop(0.7, 'rgba(99, 102, 241, 0.28)');
      glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, portal.r + 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(spin);
      for (let i = 0; i < palette.length; i++) {
        const a0 = (i * Math.PI * 2) / palette.length;
        const a1 = a0 + (Math.PI * 2) / palette.length + 0.12;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, portal.r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = palette[i];
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k <= 20; k++) {
        const u = k / 20;
        const r = u * (portal.r - 2);
        const a = u * Math.PI * 3.5;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 14. Outer 2.5D Brick Border Walls
  drawBrickRect25D(ctx, 0, 0, W, B, wallBase, wallFront, wallDark, mortar, 5);
  drawBrickRect25D(
    ctx,
    0,
    H - B,
    W,
    B,
    wallBase,
    wallFront,
    wallDark,
    mortar,
    4,
  );
  drawBrickRect25D(
    ctx,
    0,
    B,
    B,
    H - B * 2,
    wallBase,
    wallFront,
    wallDark,
    mortar,
    0,
  );
  drawBrickRect25D(
    ctx,
    W - B,
    B,
    B,
    H - B * 2,
    wallBase,
    wallFront,
    wallDark,
    mortar,
    0,
  );

  // Integrated beveled wooden MAX SHOTS plaque centered on top brick border
  ctx.save();
  const plaqueW = 148;
  const plaqueH = 20;
  const plaqueX = (W - plaqueW) / 2;
  const plaqueY = Math.max(1, (B - plaqueH) / 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.roundRect(plaqueX + 1, plaqueY + 2, plaqueW, plaqueH, 6);
  ctx.fill();

  const plaqueGrad = ctx.createLinearGradient(
    plaqueX,
    plaqueY,
    plaqueX,
    plaqueY + plaqueH,
  );
  plaqueGrad.addColorStop(0, '#C07E42');
  plaqueGrad.addColorStop(1, '#8D5220');
  ctx.fillStyle = plaqueGrad;
  ctx.beginPath();
  ctx.roundRect(plaqueX, plaqueY, plaqueW, plaqueH, 6);
  ctx.fill();
  ctx.strokeStyle = '#5F320F';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#FFFBEB';
  ctx.font = '800 11px "Cairo", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`أقصى ضربات: ${maxStrokesForHole}`, W / 2, plaqueY + plaqueH / 2 + 0.5);
  ctx.restore();

  // 15. Interior 2.5D Brick Rectangular Walls
  if (course.rectObstacles) {
    for (const r of course.rectObstacles) {
      drawBrickRect25D(
        ctx,
        r.x,
        r.y,
        r.w,
        r.h,
        wallBase,
        wallFront,
        wallDark,
        mortar,
        6,
      );
    }
  }

  // 16. Interior 2.5D Brick Triangle Obstacles (sawtooth & 45° diamonds)
  if (course.triangleObstacles) {
    for (const tri of course.triangleObstacles) {
      drawBrickTriangle25D(
        ctx,
        tri.points,
        wallBase,
        wallFront,
        wallDark,
        mortar,
      );
    }
  }

  // 17. Angled Segment Walls
  if (course.segmentWalls) {
    for (const seg of course.segmentWalls) {
      const th = seg.thickness ?? 14;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = th + 3;
      ctx.beginPath();
      ctx.moveTo(seg.x1 + 2, seg.y1 + 5);
      ctx.lineTo(seg.x2 + 2, seg.y2 + 5);
      ctx.stroke();

      ctx.strokeStyle = wallFront;
      ctx.lineWidth = th;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1 + 3);
      ctx.lineTo(seg.x2, seg.y2 + 3);
      ctx.stroke();

      ctx.strokeStyle = wallBase;
      ctx.lineWidth = th;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 18. Moving Gates
  if (course.movingGates) {
    for (const gate of course.movingGates) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gate.x1, gate.y1);
      ctx.lineTo(gate.x2, gate.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      const gRect = getMovingGateRectAt(gate, clockSec);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.roundRect(gRect.x + 2, gRect.y + 5, gRect.w, gRect.h, 5);
      ctx.fill();

      // 2.5D front face
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(gRect.x, gRect.y + 3, gRect.w, gRect.h, 5);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.roundRect(gRect.x, gRect.y, gRect.w, Math.max(6, gRect.h - 3), 5);
      ctx.fill();
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 19. Static Red-White Striped Bumpers
  if (course.bumpers) {
    for (const b of course.bumpers) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(2.5, 4.5, b.r + 0.5, b.r * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const a0 = (i * Math.PI * 2) / 8;
        const a1 = a0 + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, b.r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#EF4444' : '#FFFFFF';
        ctx.fill();
      }
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 20. Rotating Candy-Swirl Pinwheels & Blades
  if (course.spinners) {
    for (const sp of course.spinners) {
      if (sp.kind === 'pinwheel') {
        const rot = (sp.phase ?? 0) + clockSec * sp.angularSpeed;
        const colors = [
          '#EF4444',
          '#FFFFFF',
          '#F97316',
          '#FFFFFF',
          '#EF4444',
          '#FFFFFF',
          '#F97316',
          '#FFFFFF',
        ];
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.beginPath();
        ctx.ellipse(3, 5, sp.radius + 1, sp.radius * 0.94, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(rot);
        for (let i = 0; i < 8; i++) {
          const a0 = (i * Math.PI * 2) / 8;
          const a1 = a0 + Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, sp.radius, a0, a1);
          ctx.closePath();
          ctx.fillStyle = colors[i];
          ctx.fill();
        }
        ctx.strokeStyle = '#B91C1C';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      } else {
        const bar = getSpinnerBarEndpoints(sp, clockSec);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.lineWidth = (sp.thickness ?? 14) + 3;
        ctx.beginPath();
        ctx.moveTo(bar.x1 + 3, bar.y1 + 5);
        ctx.lineTo(bar.x2 + 3, bar.y2 + 5);
        ctx.stroke();

        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = sp.thickness ?? 14;
        ctx.beginPath();
        ctx.moveTo(bar.x1, bar.y1);
        ctx.lineTo(bar.x2, bar.y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bar.x1, bar.y1);
        ctx.lineTo(bar.x2, bar.y2);
        ctx.stroke();

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 21. Y-Sorted 2.5D Environmental Props (houses, barns, windmills, tractors, trees, boats, animals)
  if (course.props && course.props.length > 0) {
    const sortedProps = [...course.props].sort((a, b) => a.y - b.y);
    for (const prop of sortedProps) {
      draw25DProp(ctx, prop, clockSec);
    }
  }

  // 22. Wind streamlines overlay
  if (course.wind && (course.wind.x !== 0 || course.wind.y !== 0)) {
    const wMag = Math.hypot(course.wind.x, course.wind.y);
    const wAng = Math.atan2(course.wind.y, course.wind.x);
    const ux = Math.cos(wAng);
    const uy = Math.sin(wAng);
    ctx.save();
    ctx.strokeStyle =
      course.theme === 'snow'
        ? 'rgba(30, 64, 175, 0.22)'
        : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const seedX = ((i * 97 + clockSec * wMag * 0.9) % (W - 70)) + 35;
      const seedY = ((i * 113 + clockSec * wMag * 0.5) % (H - 80)) + 40;
      ctx.beginPath();
      ctx.moveTo(seedX - ux * 16, seedY - uy * 16);
      ctx.lineTo(seedX + ux * 16, seedY + uy * 16);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 23. Hole Cup(s) & Fluttering Red Pennants — supports single AND twin-cup holes (Holes 14 & 17)
  const holes = getCourseHoles(course);
  for (let i = 0; i < holes.length; i++) {
    const hole = holes[i];
    const hx = hole.x;
    const hy = hole.y;
    ctx.save();
    // Bright subtle lip rim
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(hx, hy, GOLF_HOLE_RADIUS + 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Recessed deep cup
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(hx, hy, GOLF_HOLE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    // Inner top shadow crescent for 2.5D depth
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Flagpole & fluttering red pennant
    const wave = Math.sin(clockSec * 4.4 + i * 1.3) * 2.6;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 2);
    ctx.lineTo(hx, hy - 35);
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(hx + 1, hy - 35);
    ctx.lineTo(hx + 23, hy - 27 + wave);
    ctx.lineTo(hx + 1, hy - 19);
    ctx.closePath();
    ctx.fill();

    // Crisp flag highlight stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 33);
    ctx.lineTo(hx + 15, hy - 28 + wave * 0.6);
    ctx.lineTo(hx + 2, hy - 29);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws a translucent smooth motion trail ribbon behind a moving golf ball.
 */
export function drawBallMotionTrail(
  ctx: CanvasRenderingContext2D,
  trail: BallTrailPoint[],
  accentColor: string,
): void {
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i++) {
    const t = i / trail.length;
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = t * 0.36;
    ctx.lineWidth = Math.max(2, GOLF_BALL_RADIUS * 1.35 * t);
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a glossy 2.5D golf ball with:
 * - Offset grounded contact shadow
 * - Locked base color, spherical gradient & specular highlight (NEVER spins colors!)
 * - Subtle displacement-driven rolling equator seam & faint dimple cue shifting along travel direction
 */
export function drawGolfBall25D(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  palette: BallColorPalette,
  options: {
    isActive: boolean;
    isPlacing: boolean;
    isRolling: boolean;
    clockSec: number;
    rollPhase?: number;
    rollDirX?: number;
    rollDirY?: number;
  },
): void {
  const {
    isActive,
    isPlacing,
    isRolling,
    clockSec,
    rollPhase = 0,
    rollDirX = 0,
    rollDirY = -1,
  } = options;

  ctx.save();

  // Pulsing active turn halo
  if (isActive && !isRolling) {
    const pulse = 0.5 + 0.5 * Math.sin(clockSec * 4.4);
    ctx.strokeStyle = isPlacing
      ? `rgba(250, 204, 21, ${0.58 + pulse * 0.42})`
      : `rgba(255, 255, 255, ${0.5 + pulse * 0.45})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(bx, by, GOLF_BALL_RADIUS + 4 + pulse * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Offset grounded contact shadow (keeps the ball firmly seated on the turf)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.beginPath();
  ctx.ellipse(
    bx + 2.4,
    by + 3.6,
    GOLF_BALL_RADIUS * 0.96,
    GOLF_BALL_RADIUS * 0.78,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Locked base color & spherical gradient in screen/ball-local space (never rotates!)
  const grad = ctx.createRadialGradient(
    bx - 3.6,
    by - 3.8,
    1.4,
    bx,
    by,
    GOLF_BALL_RADIUS,
  );
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.32, palette.fill);
  grad.addColorStop(1, palette.rim);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(bx, by, GOLF_BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  // Subtle displacement-driven rolling seam & dimple cue (shifts smoothly along travel axis, frozen when idle)
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, GOLF_BALL_RADIUS - 0.9, 0, Math.PI * 2);
  ctx.clip();

  const travelAngle = Math.atan2(rollDirY, rollDirX);
  const rInner = GOLF_BALL_RADIUS - 1.2;

  // Two opposite hemisphere bands/dimples smoothly traverse the visible top dome as rollPhase advances
  for (let side = 0; side < 2; side++) {
    const p = rollPhase + side * Math.PI;
    const visibility = Math.cos(p);
    if (visibility <= 0.04) continue;
    const shift = Math.sin(p) * (rInner * 0.74);

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(travelAngle);

    // Faint curved latitude/equator seam perpendicular to travel direction
    const seamHalfSpan = Math.sqrt(Math.max(1, rInner * rInner - shift * shift)) * 0.85;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(visibility * 0.24).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(shift, -seamHalfSpan);
    ctx.quadraticCurveTo(shift + visibility * 1.4, 0, shift, seamHalfSpan);
    ctx.stroke();

    // Soft golf-ball dimple dot riding along the travel centerline
    ctx.fillStyle = `rgba(15, 23, 42, ${(visibility * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(shift, 0, 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Locked centered player emblem dot (stable identity, zero color spin)
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = isActive ? 0.9 : 0.78;
  ctx.beginPath();
  ctx.arc(bx + 0.5, by + 0.7, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Locked top-left glossy specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.beginPath();
  ctx.ellipse(bx - 3.6, by - 4.2, 2.7, 1.7, -Math.PI / 5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer rim
  ctx.strokeStyle = isActive ? '#0F172A' : 'rgba(15, 23, 42, 0.76)';
  ctx.lineWidth = isActive ? 2.1 : 1.5;
  ctx.beginPath();
  ctx.arc(bx, by, GOLF_BALL_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
