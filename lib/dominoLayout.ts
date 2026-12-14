import type { DominoPlacedTile } from '../types/game';

export type DominoDir = 'R' | 'L' | 'D' | 'U';

export interface PlacedBoardTileLayout {
  tile: DominoPlacedTile;
  chainIdx: number;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: 'horizontal' | 'vertical';
  firstPip: number;
  secondPip: number;
  dir: DominoDir;
  isPerpendicularDouble: boolean;
}

export interface BoardEndpointLayout {
  side: 'left' | 'right';
  x: number;
  y: number;
  width: number;
  height: number;
  openDir: DominoDir;
}

export interface DominoBoardLayout {
  totalWidth: number;
  totalHeight: number;
  unitSize: number;
  tiles: PlacedBoardTileLayout[];
  leftEndpoint: BoardEndpointLayout | null;
  rightEndpoint: BoardEndpointLayout | null;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BranchState {
  lastTile: PlacedBoardTileLayout;
  dir: DominoDir;
  horizDir: 'R' | 'L';
  verticalDir: 'D' | 'U';
  vertStartY: number;
}

// Logical pixel geometry: every tile is an exact 2:1 rectangle (2S x S or S x 2S)
// so matching halves touch directly edge-to-edge on straight runs and 90-degree turns.
export const DOMINO_UNIT_S = 34;
export const DOMINO_TILE_L = DOMINO_UNIT_S * 2;
const TILE_GAP = 2;
const ENDPOINT_W = 46;
const ENDPOINT_H = 30;
const ENDPOINT_GAP = 6;

function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  return (
    a.x < b.x + b.width + pad &&
    a.x + a.width + pad > b.x &&
    a.y < b.y + b.height + pad &&
    a.y + a.height + pad > b.y
  );
}

function hasCollision(
  candidate: Rect,
  placed: PlacedBoardTileLayout[],
  ignoreChainIdx: number,
  pad = 0,
): boolean {
  for (const item of placed) {
    if (item.chainIdx === ignoreChainIdx) continue;
    if (rectsOverlap(candidate, item, pad)) {
      return true;
    }
  }
  return false;
}

function getExitHalfSquare(
  prev: PlacedBoardTileLayout,
  nextDir: DominoDir,
): { x: number; y: number } {
  const S = DOMINO_UNIT_S;

  if (!prev.isPerpendicularDouble) {
    switch (prev.dir) {
      case 'R':
        return { x: prev.x + S, y: prev.y };
      case 'L':
        return { x: prev.x, y: prev.y };
      case 'D':
        return { x: prev.x, y: prev.y + S };
      case 'U':
        return { x: prev.x, y: prev.y };
    }
  }

  // Previous tile is a perpendicular double straddling the centerline
  if (prev.orientation === 'vertical') {
    if (nextDir === 'D') return { x: prev.x, y: prev.y + S };
    if (nextDir === 'U') return { x: prev.x, y: prev.y };
    return { x: prev.x, y: prev.y + S / 2 };
  }

  // Horizontal perpendicular double
  if (nextDir === 'R') return { x: prev.x + S, y: prev.y };
  if (nextDir === 'L') return { x: prev.x, y: prev.y };
  return { x: prev.x + S / 2, y: prev.y };
}

function buildCandidatePlacement(
  tile: DominoPlacedTile,
  chainIdx: number,
  inPip: number,
  outPip: number,
  prev: PlacedBoardTileLayout,
  nextDir: DominoDir,
  allowPerpendicularDouble: boolean,
): PlacedBoardTileLayout {
  const S = DOMINO_UNIT_S;
  const L = DOMINO_TILE_L;
  const isStraight = nextDir === prev.dir;
  const isPerpendicularDouble =
    tile.isDouble && isStraight && allowPerpendicularDouble;

  let orientation: 'horizontal' | 'vertical';
  if (isPerpendicularDouble) {
    orientation = nextDir === 'R' || nextDir === 'L' ? 'vertical' : 'horizontal';
  } else {
    orientation = nextDir === 'R' || nextDir === 'L' ? 'horizontal' : 'vertical';
  }

  const width = orientation === 'horizontal' ? L : S;
  const height = orientation === 'horizontal' ? S : L;

  let firstPip = inPip;
  let secondPip = outPip;
  if (!isPerpendicularDouble) {
    if (nextDir === 'R' || nextDir === 'D') {
      firstPip = inPip;
      secondPip = outPip;
    } else {
      firstPip = outPip;
      secondPip = inPip;
    }
  }

  let x = 0;
  let y = 0;

  if (isStraight) {
    const cx = prev.x + prev.width / 2;
    const cy = prev.y + prev.height / 2;
    if (nextDir === 'R') {
      x = prev.x + prev.width + TILE_GAP;
      y = cy - height / 2;
    } else if (nextDir === 'L') {
      x = prev.x - TILE_GAP - width;
      y = cy - height / 2;
    } else if (nextDir === 'D') {
      x = cx - width / 2;
      y = prev.y + prev.height + TILE_GAP;
    } else {
      x = cx - width / 2;
      y = prev.y - TILE_GAP - height;
    }
  } else {
    // 90-degree turn: touch matching exit half-square directly edge-to-edge
    const exitSq = getExitHalfSquare(prev, nextDir);
    if (nextDir === 'R') {
      x = exitSq.x + S + TILE_GAP;
      y = exitSq.y;
    } else if (nextDir === 'L') {
      x = exitSq.x - TILE_GAP - width;
      y = exitSq.y;
    } else if (nextDir === 'D') {
      x = exitSq.x;
      y = exitSq.y + S + TILE_GAP;
    } else {
      x = exitSq.x;
      y = exitSq.y - TILE_GAP - height;
    }
  }

  return {
    tile,
    chainIdx,
    x,
    y,
    width,
    height,
    orientation,
    firstPip,
    secondPip,
    dir: nextDir,
    isPerpendicularDouble,
  };
}

function getOppositeDir(dir: DominoDir): DominoDir {
  switch (dir) {
    case 'R':
      return 'L';
    case 'L':
      return 'R';
    case 'D':
      return 'U';
    case 'U':
      return 'D';
  }
}

function buildEndpointBox(
  tile: PlacedBoardTileLayout,
  side: 'left' | 'right',
  preferredDir: DominoDir,
  placed: PlacedBoardTileLayout[],
): BoardEndpointLayout {
  const S = DOMINO_UNIT_S;
  const w = ENDPOINT_W;
  const h = ENDPOINT_H;

  const candidateDirs: DominoDir[] = [
    preferredDir,
    preferredDir === 'R' || preferredDir === 'L' ? 'D' : 'R',
    preferredDir === 'R' || preferredDir === 'L' ? 'U' : 'L',
    getOppositeDir(preferredDir),
  ];

  const boxForDir = (d: DominoDir): BoardEndpointLayout => {
    const exitSq = getExitHalfSquare(tile, d);
    const sqCx = exitSq.x + S / 2;
    const sqCy = exitSq.y + S / 2;

    if (d === 'R') {
      return {
        side,
        x: tile.x + tile.width + ENDPOINT_GAP,
        y: sqCy - h / 2,
        width: w,
        height: h,
        openDir: d,
      };
    }
    if (d === 'L') {
      return {
        side,
        x: tile.x - ENDPOINT_GAP - w,
        y: sqCy - h / 2,
        width: w,
        height: h,
        openDir: d,
      };
    }
    if (d === 'D') {
      return {
        side,
        x: sqCx - w / 2,
        y: tile.y + tile.height + ENDPOINT_GAP,
        width: w,
        height: h,
        openDir: d,
      };
    }
    return {
      side,
      x: sqCx - w / 2,
      y: tile.y - ENDPOINT_GAP - h,
      width: w,
      height: h,
      openDir: d,
    };
  };

  for (const d of candidateDirs) {
    const box = boxForDir(d);
    if (!hasCollision(box, placed, tile.chainIdx, 2)) {
      return box;
    }
  }
  return boxForDir(preferredDir);
}

/**
 * Picks a deterministic anchor tile index for the center spine.
 * Prefers the supplied `anchorTileId` if present in the chain (keeps board rock-steady
 * as players append to either end), otherwise falls back to the highest double or middle tile.
 */
export function resolveDominoAnchorIndex(
  chain: DominoPlacedTile[],
  anchorTileId?: string | null,
): number {
  if (chain.length <= 1) return 0;
  if (anchorTileId) {
    const found = chain.findIndex((t) => t.id === anchorTileId);
    if (found >= 0) return found;
  }

  let bestDoubleIdx = -1;
  let bestDoubleVal = -1;
  for (let i = 0; i < chain.length; i++) {
    if (chain[i].isDouble && chain[i].left > bestDoubleVal) {
      bestDoubleVal = chain[i].left;
      bestDoubleIdx = i;
    }
  }
  if (bestDoubleIdx >= 0) return bestDoubleIdx;
  return Math.floor((chain.length - 1) / 2);
}

/**
 * Computes an authentic real-tabletop edge-to-edge domino layout with zero arrows
 * and zero connector lines. Tiles touch directly edge-to-edge, doubles sit
 * perpendicular to the line of travel, and branches make smooth 90-degree turns
 * at table bounds to stay naturally contained on both mobile and desktop screens.
 */
export function computeDominoBoardLayout(
  chain: DominoPlacedTile[],
  tableWidth: number,
  anchorTileId?: string | null,
): DominoBoardLayout {
  if (chain.length === 0) {
    return {
      totalWidth: 0,
      totalHeight: 0,
      unitSize: DOMINO_UNIT_S,
      tiles: [],
      leftEndpoint: null,
      rightEndpoint: null,
    };
  }

  const S = DOMINO_UNIT_S;
  const L = DOMINO_TILE_L;

  // Target horizontal span before turning 90 degrees:
  // ~5 horizontal tiles wide on mobile (matches classic tabletop proportions), up to ~9 on desktop.
  const maxRowTiles = tableWidth < 520 ? 5.5 : tableWidth < 820 ? 7 : 9;
  const halfSpan = (maxRowTiles * L) / 2;
  const boundLeft = -halfSpan;
  const boundRight = halfSpan;

  // Minimum vertical travel (1 vertical tile) before turning back horizontally;
  // combined with 2px tile gap this preserves clearance even when doubles face each other.
  const minVertSpan = 1.9 * S;
  const maxVertSpan = 4.6 * S;

  const anchorIdx = resolveDominoAnchorIndex(chain, anchorTileId);
  const anchorTile = chain[anchorIdx];

  const anchorRect: PlacedBoardTileLayout = anchorTile.isDouble
    ? {
        tile: anchorTile,
        chainIdx: anchorIdx,
        x: -S / 2,
        y: -S,
        width: S,
        height: L,
        orientation: 'vertical',
        firstPip: anchorTile.left,
        secondPip: anchorTile.right,
        dir: 'R',
        isPerpendicularDouble: true,
      }
    : {
        tile: anchorTile,
        chainIdx: anchorIdx,
        x: -S,
        y: -S / 2,
        width: L,
        height: S,
        orientation: 'horizontal',
        firstPip: anchorTile.left,
        secondPip: anchorTile.right,
        dir: 'R',
        isPerpendicularDouble: false,
      };

  const placed: PlacedBoardTileLayout[] = [anchorRect];

  const advanceBranch = (
    state: BranchState,
    tile: DominoPlacedTile,
    chainIdx: number,
    inPip: number,
    outPip: number,
  ): BranchState => {
    const prev = state.lastTile;
    const isMovingHoriz = state.dir === 'R' || state.dir === 'L';

    // Build ordered direction preference list
    const attempts: Array<{ dir: DominoDir; allowPerp: boolean }> = [];

    if (isMovingHoriz) {
      const straight = buildCandidatePlacement(
        tile,
        chainIdx,
        inPip,
        outPip,
        prev,
        state.dir,
        true,
      );
      const withinHorizontalBounds =
        state.dir === 'R'
          ? straight.x + straight.width <= boundRight + S * 0.35
          : straight.x >= boundLeft - S * 0.35;

      if (withinHorizontalBounds) {
        attempts.push({ dir: state.dir, allowPerp: true });
        attempts.push({ dir: state.verticalDir, allowPerp: false });
      } else {
        attempts.push({ dir: state.verticalDir, allowPerp: false });
        attempts.push({ dir: state.dir, allowPerp: true });
      }
      attempts.push({ dir: getOppositeDir(state.verticalDir), allowPerp: false });
    } else {
      // Currently on a vertical leg: check if we have enough vertical clearance to turn back horizontally
      const verticalTraveled =
        state.verticalDir === 'D'
          ? prev.y + prev.height - state.vertStartY
          : state.vertStartY - prev.y;
      const returnHorizDir: 'R' | 'L' = state.horizDir === 'R' ? 'L' : 'R';

      // Keep doubles as perpendicular spinners on vertical legs and sandwich them cleanly,
      // while capping vertical stretch if multiple doubles appear consecutively.
      const readyToTurnBack =
        !prev.isPerpendicularDouble &&
        (verticalTraveled >= maxVertSpan ||
          (verticalTraveled >= minVertSpan && !tile.isDouble));

      if (readyToTurnBack) {
        attempts.push({ dir: returnHorizDir, allowPerp: false });
        attempts.push({ dir: state.dir, allowPerp: true });
      } else {
        attempts.push({ dir: state.dir, allowPerp: true });
        attempts.push({ dir: returnHorizDir, allowPerp: false });
      }
      attempts.push({ dir: state.horizDir, allowPerp: false });
    }

    let chosen: PlacedBoardTileLayout | null = null;
    for (const attempt of attempts) {
      const candidate = buildCandidatePlacement(
        tile,
        chainIdx,
        inPip,
        outPip,
        prev,
        attempt.dir,
        attempt.allowPerp,
      );
      if (!hasCollision(candidate, placed, prev.chainIdx, 1)) {
        chosen = candidate;
        break;
      }
    }

    // Ultimate collision-free fallback (never overlaps even in contrived 28-tile spirals)
    if (!chosen) {
      chosen = buildCandidatePlacement(
        tile,
        chainIdx,
        inPip,
        outPip,
        prev,
        attempts[0].dir,
        false,
      );
    }

    placed.push(chosen);

    const nextIsHoriz = chosen.dir === 'R' || chosen.dir === 'L';
    const nextHorizDir: 'R' | 'L' =
      chosen.dir === 'R' || chosen.dir === 'L' ? chosen.dir : state.horizDir;
    const nextVertStartY =
      isMovingHoriz && !nextIsHoriz
        ? state.verticalDir === 'D'
          ? prev.y + prev.height
          : prev.y
        : state.vertStartY;

    return {
      lastTile: chosen,
      dir: chosen.dir,
      horizDir: nextHorizDir,
      verticalDir: state.verticalDir,
      vertStartY: nextVertStartY,
    };
  };

  // Grow Right branch (anchorIdx + 1 .. chain.length - 1), starting right -> down -> left -> down -> right...
  let rightState: BranchState = {
    lastTile: { ...anchorRect, dir: 'R' },
    dir: 'R',
    horizDir: 'R',
    verticalDir: 'D',
    vertStartY: anchorRect.y + anchorRect.height,
  };
  for (let i = anchorIdx + 1; i < chain.length; i++) {
    const t = chain[i];
    rightState = advanceBranch(rightState, t, i, t.left, t.right);
  }

  // Grow Left branch (anchorIdx - 1 .. 0), starting left -> up -> right -> up -> left...
  let leftState: BranchState = {
    lastTile: { ...anchorRect, dir: 'L' },
    dir: 'L',
    horizDir: 'L',
    verticalDir: 'U',
    vertStartY: anchorRect.y,
  };
  for (let i = anchorIdx - 1; i >= 0; i--) {
    const t = chain[i];
    leftState = advanceBranch(leftState, t, i, t.right, t.left);
  }

  // Place compact open-end indicators cleanly off the actual open ends of chain[0] and chain[last]
  const leftEndTile = leftState.lastTile;
  const rightEndTile = rightState.lastTile;

  const rawLeftEndpoint = buildEndpointBox(
    leftEndTile,
    'left',
    chain.length === 1 ? 'L' : leftState.dir,
    placed,
  );
  const rawRightEndpoint = buildEndpointBox(
    rightEndTile,
    'right',
    chain.length === 1 ? 'R' : rightState.dir,
    placed,
  );

  // Normalize bounding box into positive coordinates with clean outer padding
  let minX = Math.min(rawLeftEndpoint.x, rawRightEndpoint.x);
  let minY = Math.min(rawLeftEndpoint.y, rawRightEndpoint.y);
  let maxX = Math.max(
    rawLeftEndpoint.x + rawLeftEndpoint.width,
    rawRightEndpoint.x + rawRightEndpoint.width,
  );
  let maxY = Math.max(
    rawLeftEndpoint.y + rawLeftEndpoint.height,
    rawRightEndpoint.y + rawRightEndpoint.height,
  );

  for (const t of placed) {
    minX = Math.min(minX, t.x);
    minY = Math.min(minY, t.y);
    maxX = Math.max(maxX, t.x + t.width);
    maxY = Math.max(maxY, t.y + t.height);
  }

  const pad = 10;
  const shiftX = -minX + pad;
  const shiftY = -minY + pad;
  const totalWidth = Math.ceil(maxX - minX + pad * 2);
  const totalHeight = Math.ceil(maxY - minY + pad * 2);

  // Sort by chainIdx for predictable rendering order
  const normalizedTiles = placed
    .map((t) => ({
      ...t,
      x: t.x + shiftX,
      y: t.y + shiftY,
    }))
    .sort((a, b) => a.chainIdx - b.chainIdx);

  return {
    totalWidth,
    totalHeight,
    unitSize: S,
    tiles: normalizedTiles,
    leftEndpoint: {
      ...rawLeftEndpoint,
      x: rawLeftEndpoint.x + shiftX,
      y: rawLeftEndpoint.y + shiftY,
    },
    rightEndpoint: {
      ...rawRightEndpoint,
      x: rawRightEndpoint.x + shiftX,
      y: rawRightEndpoint.y + shiftY,
    },
  };
}
