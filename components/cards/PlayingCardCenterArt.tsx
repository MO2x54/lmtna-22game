import { memo, useId, type DragEvent } from 'react';
import type { ShayebSuit, SpadesSuit } from '../../types/game';

export type PlayingCardSuit = ShayebSuit | SpadesSuit;
export type PlayingCardSize = 'xs' | 'sm' | 'md' | 'lg';

const SUIT_SYMBOLS: Record<PlayingCardSuit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

const SUIT_LABELS_AR: Record<PlayingCardSuit, string> = {
  spades: 'بستوني',
  hearts: 'كوبة',
  diamonds: 'ديناري',
  clubs: 'سباتي',
};

const FACE_ARABIC_TITLES: Partial<Record<string, string>> = {
  A: 'آس',
  J: 'ولد',
  Q: 'بنت',
  K: 'ملك',
};

export function isNonNumericPlayingCard(rank: string): boolean {
  return rank === 'A' || rank === 'J' || rank === 'Q' || rank === 'K';
}

export function getPlayingCardArabicTitle(
  rank: string,
  isShayeb = false,
): string | null {
  if (isShayeb) return 'الشايب';
  return FACE_ARABIC_TITLES[rank] ?? null;
}

export function isRedSuit(suit: PlayingCardSuit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

function SuitVectorGlyph({
  suit,
  x,
  y,
  scale = 1,
  fill,
  rotate = 0,
}: {
  suit: PlayingCardSuit;
  x: number;
  y: number;
  scale?: number;
  fill: string;
  rotate?: number;
}) {
  return (
    <g
      transform={`translate(${x} ${y})${rotate ? ` rotate(${rotate})` : ''} scale(${scale})`}
    >
      {suit === 'spades' && (
        <path
          d="M0 -8.5 C-2.2 -5.2 -7.8 -1.8 -7.8 2.2 C-7.8 5 -5.4 6.7 -3.2 6.7 C-1.7 6.7 -0.7 5.8 -0.3 5 C-0.5 6.8 -1.4 8.2 -2.8 9.2 L2.8 9.2 C1.4 8.2 0.5 6.8 0.3 5 C0.7 5.8 1.7 6.7 3.2 6.7 C5.4 6.7 7.8 5 7.8 2.2 C7.8 -1.8 2.2 -5.2 0 -8.5 Z"
          fill={fill}
        />
      )}
      {suit === 'hearts' && (
        <path
          d="M0 8.2 C-1.2 6.9 -8.2 2.4 -8.2 -2.6 C-8.2 -5.8 -5.8 -8 -3.1 -8 C-1.4 -8 -0.3 -7 0 -5.8 C0.3 -7 1.4 -8 3.1 -8 C5.8 -8 8.2 -5.8 8.2 -2.6 C8.2 2.4 1.2 6.9 0 8.2 Z"
          fill={fill}
        />
      )}
      {suit === 'diamonds' && (
        <path
          d="M0 -9 C1.8 -5.2 4.8 -2 8 0 C4.8 2 1.8 5.2 0 9 C-1.8 5.2 -4.8 2 -8 0 C-4.8 -2 -1.8 -5.2 0 -9 Z"
          fill={fill}
        />
      )}
      {suit === 'clubs' && (
        <path
          d="M0 -8.4 C-2.4 -8.4 -4.3 -6.5 -4.3 -4.1 C-4.3 -2.9 -3.8 -1.9 -3 -1.2 C-3.6 -1.5 -4.2 -1.7 -4.9 -1.7 C-7.1 -1.7 -8.8 0 -8.8 2.1 C-8.8 4.3 -7.1 6 -4.9 6 C-3.1 6 -1.5 4.8 -1 3.2 C-1.1 5.6 -1.9 7.6 -3.3 8.8 L3.3 8.8 C1.9 7.6 1.1 5.6 1 3.2 C1.5 4.8 3.1 6 4.9 6 C7.1 6 8.8 4.3 8.8 2.1 C8.8 0 7.1 -1.7 4.9 -1.7 C4.2 -1.7 3.6 -1.5 3 -1.2 C3.8 -1.9 4.3 -2.9 4.3 -4.1 C4.3 -6.5 2.4 -8.4 0 -8.4 Z"
          fill={fill}
        />
      )}
    </g>
  );
}

/**
 * Classic playing-card pip coordinates inside viewBox 0 0 60 88
 * Matches authentic French/Bicycle card layouts for 2..10.
 */
const NUMBER_PIP_LAYOUTS: Record<string, Array<[number, number, boolean?]>> = {
  '2': [
    [30, 17],
    [30, 71, true],
  ],
  '3': [
    [30, 16],
    [30, 44],
    [30, 72, true],
  ],
  '4': [
    [18, 17],
    [42, 17],
    [18, 71, true],
    [42, 71, true],
  ],
  '5': [
    [18, 17],
    [42, 17],
    [30, 44],
    [18, 71, true],
    [42, 71, true],
  ],
  '6': [
    [18, 16],
    [42, 16],
    [18, 44],
    [42, 44],
    [18, 72, true],
    [42, 72, true],
  ],
  '7': [
    [18, 16],
    [42, 16],
    [30, 29],
    [18, 44],
    [42, 44],
    [18, 72, true],
    [42, 72, true],
  ],
  '8': [
    [18, 15],
    [42, 15],
    [30, 29],
    [18, 44],
    [42, 44],
    [30, 59, true],
    [18, 73, true],
    [42, 73, true],
  ],
  '9': [
    [18, 14],
    [42, 14],
    [18, 34],
    [42, 34],
    [30, 44],
    [18, 54, true],
    [42, 54, true],
    [18, 74, true],
    [42, 74, true],
  ],
  '10': [
    [18, 13],
    [42, 13],
    [30, 24],
    [18, 34],
    [42, 34],
    [18, 54, true],
    [42, 54, true],
    [30, 64, true],
    [18, 75, true],
    [42, 75, true],
  ],
};

/**
 * Classic illustrated French-deck court character inside an inner court frame.
 * ViewBox: 0 0 60 88 (matches authentic Bicycle/French court card proportions).
 */
function ClassicCourtIllustration({
  rank,
  suit,
  isShayeb,
}: {
  rank: 'J' | 'Q' | 'K';
  suit: PlayingCardSuit;
  isShayeb: boolean;
}) {
  const uid = useId();
  const topClipId = `court-top-${uid}`;
  const botClipId = `court-bot-${uid}`;
  const red = isRedSuit(suit);
  const suitColor = red ? '#C81E2B' : '#0F172A';
  const frameColor = isShayeb
    ? '#B45309'
    : red
      ? '#B91C1C'
      : '#1D4ED8';
  const primaryRobe = isShayeb
    ? '#1E293B'
    : red
      ? '#DC2626'
      : '#1D4ED8';
  const secondaryRobe = isShayeb
    ? '#B91C1C'
    : red
      ? '#1E3A8A'
      : '#DC2626';
  const gold = '#F59E0B';
  const goldBright = '#FCD34D';
  const ink = '#0F172A';
  const skin = '#FDE6C4';
  const hairColor =
    rank === 'K'
      ? isShayeb
        ? '#CBD5E1'
        : '#93C5FD'
      : rank === 'Q'
        ? '#FBBF24'
        : '#FACC15';

  // Reusable single-half royal bust so we can mirror it cleanly (classic double-headed French court style)
  const renderHalfCharacter = () => {
    if (rank === 'K') {
      return (
        <g>
          {/* Royal cape & shoulders */}
          <path
            d="M8 44 L10 31 C13 27 19 25.5 30 25.5 C41 25.5 47 27 50 31 L52 44 Z"
            fill={primaryRobe}
            stroke={ink}
            strokeWidth="1.1"
          />
          {/* Crimson & gold royal sash across chest */}
          <path
            d="M14 44 L23 26.5 L37 26.5 L46 44 Z"
            fill={secondaryRobe}
            stroke={goldBright}
            strokeWidth="1"
          />
          {/* Decorative gold embroidery belt & collar */}
          <path
            d="M17 36 Q30 41 43 36"
            stroke={goldBright}
            strokeWidth="2.1"
            fill="none"
          />
          <path
            d="M21 27 L30 33 L39 27"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="0.9"
          />
          {/* Gold diamond studs */}
          <circle cx="30" cy="37" r="2.2" fill={goldBright} stroke={ink} strokeWidth="0.7" />
          <circle cx="23" cy="39.5" r="1.4" fill={goldBright} />
          <circle cx="37" cy="39.5" r="1.4" fill={goldBright} />

          {/* Raised Royal Sword on right side */}
          <path
            d="M47 43 L48.5 14 L51 11 L52 14.5 L50.2 43 Z"
            fill="#E2E8F0"
            stroke={ink}
            strokeWidth="0.85"
          />
          <rect
            x="45"
            y="34"
            width="8.5"
            height="2.2"
            rx="1"
            fill={gold}
            stroke={ink}
            strokeWidth="0.7"
          />

          {/* Flowing curled royal hair */}
          <path
            d="M19 15 C16.5 19 16.5 24.5 20 27 L40 27 C43.5 24.5 43.5 19 41 15 Z"
            fill={hairColor}
            stroke={ink}
            strokeWidth="0.95"
          />
          {/* Face */}
          <ellipse
            cx="30"
            cy="19.5"
            rx="7.5"
            ry="7.8"
            fill={skin}
            stroke={ink}
            strokeWidth="0.95"
          />
          {/* Eyes & brows */}
          <circle cx="27.2" cy="18.2" r="0.95" fill={ink} />
          <circle cx="32.8" cy="18.2" r="0.95" fill={ink} />
          <path d="M25.5 16.4 Q27.2 15.6 28.8 16.4" stroke={ink} strokeWidth="0.75" fill="none" />
          <path d="M31.2 16.4 Q32.8 15.6 34.5 16.4" stroke={ink} strokeWidth="0.75" fill="none" />
          {/* Nose */}
          <path d="M30 18.2 L29.4 20.6 L30.6 20.6" stroke="#9A6B4C" strokeWidth="0.75" fill="none" />
          {/* Iconic Royal Mustache & Beard */}
          <path
            d="M22.8 22 C24.5 20.5 28 21 30 22.3 C32 21 35.5 20.5 37.2 22 C35.5 23.6 32.5 23.7 30 23.1 C27.5 23.7 24.5 23.6 22.8 22 Z"
            fill={isShayeb ? '#F8FAFC' : hairColor}
            stroke={ink}
            strokeWidth="0.75"
          />
          <path
            d="M22.5 22.8 C22.8 28 26.2 30.2 30 30.8 C33.8 30.2 37.2 28 37.5 22.8 C34.8 24 32.2 24.2 30 23.5 C27.8 24.2 25.2 24 22.5 22.8 Z"
            fill={isShayeb ? '#E2E8F0' : hairColor}
            stroke={ink}
            strokeWidth="0.85"
          />

          {/* Grand Crown with crimson velvet dome */}
          <path
            d="M21 13 C23 8 37 8 39 13 Z"
            fill="#DC2626"
            stroke={ink}
            strokeWidth="0.8"
          />
          <path
            d="M19.5 14 L21 6.8 L26 10.6 L30 5.4 L34 10.6 L39 6.8 L40.5 14 Z"
            fill={goldBright}
            stroke={ink}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <rect
            x="19.5"
            y="12.6"
            width="21"
            height="2.6"
            rx="1"
            fill={gold}
            stroke={ink}
            strokeWidth="0.75"
          />
          <circle cx="25" cy="13.9" r="0.95" fill="#DC2626" />
          <circle cx="30" cy="13.9" r="1.1" fill="#2563EB" />
          <circle cx="35" cy="13.9" r="0.95" fill="#DC2626" />
        </g>
      );
    }

    if (rank === 'Q') {
      return (
        <g>
          {/* Elegant Queen Gown & Cape */}
          <path
            d="M9 44 L12 31 C15 27.5 21 26 30 26 C39 26 45 27.5 48 31 L51 44 Z"
            fill={primaryRobe}
            stroke={ink}
            strokeWidth="1.05"
          />
          {/* Diagonal Queen Bodice & Gold Trim */}
          <path
            d="M17 44 L23 27 L37 27 L43 44 Z"
            fill={secondaryRobe}
            stroke={goldBright}
            strokeWidth="1"
          />
          <path
            d="M23 27 L30 35 L37 27"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="0.85"
          />
          {/* Pearl necklace */}
          <path
            d="M24.5 27.5 Q30 30.8 35.5 27.5"
            stroke="#FEF9C3"
            strokeWidth="1.6"
            strokeDasharray="1.6 1.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Golden Tudor Rose held in hand */}
          <line x1="15.5" y1="42" x2="15.5" y2="27" stroke="#15803D" strokeWidth="1.35" />
          <circle cx="15.5" cy="24.5" r="3.4" fill={goldBright} stroke={ink} strokeWidth="0.8" />
          <circle cx="15.5" cy="24.5" r="1.4" fill="#DC2626" />

          {/* Royal Veil & Golden Curled Hair */}
          <path
            d="M18.5 14 C16.5 19 17.5 25.5 21 28 L39 28 C42.5 25.5 43.5 19 41.5 14 Z"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="0.9"
          />
          <path
            d="M20.5 15 C19.5 19.5 20.5 24 22.5 26 L37.5 26 C39.5 24 40.5 19.5 39.5 15 Z"
            fill={hairColor}
            stroke={ink}
            strokeWidth="0.85"
          />
          {/* Graceful Face */}
          <ellipse
            cx="30"
            cy="19.8"
            rx="6.8"
            ry="7.2"
            fill={skin}
            stroke={ink}
            strokeWidth="0.9"
          />
          <circle cx="27.6" cy="18.8" r="0.85" fill={ink} />
          <circle cx="32.4" cy="18.8" r="0.85" fill={ink} />
          <path d="M28.2 23.2 Q30 24.6 31.8 23.2" stroke="#BE123C" strokeWidth="1.05" fill="none" strokeLinecap="round" />

          {/* Queen Coronet / Diadem */}
          <path
            d="M21 14 L22.8 8 L26.5 11.4 L30 6.5 L33.5 11.4 L37.2 8 L39 14 Z"
            fill={goldBright}
            stroke={ink}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="22.8" cy="7.3" r="1.15" fill="#DC2626" stroke={ink} strokeWidth="0.55" />
          <circle cx="30" cy="5.8" r="1.35" fill="#2563EB" stroke={ink} strokeWidth="0.55" />
          <circle cx="37.2" cy="7.3" r="1.15" fill="#DC2626" stroke={ink} strokeWidth="0.55" />
          <rect
            x="21"
            y="13"
            width="18"
            height="2.2"
            rx="1"
            fill={gold}
            stroke={ink}
            strokeWidth="0.7"
          />
        </g>
      );
    }

    // JACK (J - الولد)
    return (
      <g>
        {/* Knight / Prince Heraldic Tunic */}
        <path
          d="M9 44 L11.5 31 C15 27.5 21 26 30 26 C39 26 45 27.5 48.5 31 L51 44 Z"
          fill={secondaryRobe}
          stroke={ink}
          strokeWidth="1.05"
        />
        {/* Heraldic V-tunic & Gold Ribbon */}
        <path
          d="M15 44 L22 27 L38 27 L45 44 Z"
          fill={primaryRobe}
          stroke={goldBright}
          strokeWidth="1"
        />
        <path
          d="M21 27 L30 35.5 L39 27"
          fill={goldBright}
          stroke={ink}
          strokeWidth="0.85"
        />
        <line x1="30" y1="35.5" x2="30" y2="44" stroke={goldBright} strokeWidth="1.6" />

        {/* Halberd / Lance held on left */}
        <line x1="13" y1="43.5" x2="13" y2="11" stroke={gold} strokeWidth="1.6" />
        <path
          d="M13 10.5 L17.5 15 L13 19.5 L9.5 15 Z"
          fill="#CBD5E1"
          stroke={ink}
          strokeWidth="0.8"
        />

        {/* Classic Curled Page Hair */}
        <path
          d="M19.5 15.5 C17.5 19.5 18 24.5 21.5 27 L38.5 27 C42 24.5 42.5 19.5 40.5 15.5 Z"
          fill={hairColor}
          stroke={ink}
          strokeWidth="0.9"
        />
        {/* Face */}
        <ellipse
          cx="30"
          cy="20"
          rx="6.8"
          ry="7.1"
          fill={skin}
          stroke={ink}
          strokeWidth="0.9"
        />
        <circle cx="27.5" cy="19" r="0.88" fill={ink} />
        <circle cx="32.5" cy="19" r="0.88" fill={ink} />
        <path d="M28.4 23.4 Q30 24.3 31.6 23.4" stroke="#9A6B4C" strokeWidth="0.95" fill="none" strokeLinecap="round" />

        {/* Plumed Prince Cap / Beret + Feather */}
        <path
          d="M36 12.5 C42 7.5 47 9.5 44.5 15 C42.8 18.2 38.5 18 36.5 16 Z"
          fill={goldBright}
          stroke={ink}
          strokeWidth="0.8"
        />
        <path
          d="M19.5 14.5 C21 8 39 8 40.5 14.5 Z"
          fill={primaryRobe}
          stroke={ink}
          strokeWidth="0.95"
        />
        <rect
          x="19"
          y="13.2"
          width="22"
          height="2.5"
          rx="1.2"
          fill={goldBright}
          stroke={ink}
          strokeWidth="0.75"
        />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 60 88"
      fill="none"
      aria-hidden="true"
      className="w-full h-full block"
    >
      {/* Inner court frame background */}
      <rect
        x="2"
        y="2"
        width="56"
        height="84"
        rx="4"
        fill={isShayeb ? '#FFFBEB' : '#FCFBF7'}
        stroke={frameColor}
        strokeWidth="1.5"
      />
      <rect
        x="4.5"
        y="4.5"
        width="51"
        height="79"
        rx="2.5"
        stroke={gold}
        strokeOpacity="0.45"
        strokeWidth="0.75"
      />

      {/* Clipped double-headed classic court portrait (top upright + bottom mirrored 180deg) */}
      <clipPath id={topClipId}>
        <rect x="4" y="4" width="52" height="40.2" rx="2" />
      </clipPath>
      <clipPath id={botClipId}>
        <rect x="4" y="43.8" width="52" height="40.2" rx="2" />
      </clipPath>

      <g clipPath={`url(#${topClipId})`}>
        {renderHalfCharacter()}
      </g>
      <g
        clipPath={`url(#${botClipId})`}
        transform="rotate(180 30 44)"
      >
        {renderHalfCharacter()}
      </g>

      {/* Center royal divider sash */}
      <line x1="4.5" y1="44" x2="55.5" y2="44" stroke={gold} strokeWidth="1.3" />
      <path d="M26 44 L30 41.2 L34 44 L30 46.8 Z" fill={goldBright} stroke={ink} strokeWidth="0.65" />

      {/* Classic inner corner suit pips (top-left & bottom-right inside court box) */}
      <SuitVectorGlyph suit={suit} x={11.5} y={13} scale={0.62} fill={suitColor} />
      <SuitVectorGlyph
        suit={suit}
        x={48.5}
        y={75}
        scale={0.62}
        fill={suitColor}
        rotate={180}
      />
    </svg>
  );
}

/**
 * Center artwork for any playing card (Ace, Court J/Q/K, or classic 2..10 pip layout).
 */
export function PlayingCardCenterArt({
  rank,
  suit,
  isShayeb = false,
  compact = false,
  showLabel = false,
}: {
  rank: string;
  suit: PlayingCardSuit;
  isShayeb?: boolean;
  compact?: boolean;
  showLabel?: boolean;
}) {
  const red = isRedSuit(suit);
  const suitColor = red ? '#C81E2B' : '#0F172A';
  const label = getPlayingCardArabicTitle(rank, isShayeb);

  // Court cards (J, Q, K) — rich classic French-deck framed court illustration
  if (rank === 'J' || rank === 'Q' || rank === 'K') {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <ClassicCourtIllustration
          rank={rank}
          suit={suit}
          isShayeb={isShayeb}
        />
        {showLabel && !compact && isShayeb && label && (
          <span
            dir="rtl"
            className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] rounded bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-[#0B0C10] font-display font-black text-[8px] sm:text-[9px] leading-tight whitespace-nowrap shadow"
          >
            {label}
          </span>
        )}
      </div>
    );
  }

  // Ace (A) — grand ornate sculpted centerpiece medallion (classic Ace of Spades filigree)
  if (rank === 'A') {
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <svg
          viewBox="0 0 60 88"
          fill="none"
          aria-hidden="true"
          className="w-full h-full block"
        >
          {suit === 'spades' && (
            <>
              <circle
                cx="30"
                cy="44"
                r="23"
                fill="rgba(15, 23, 42, 0.045)"
                stroke="#B45309"
                strokeOpacity="0.5"
                strokeWidth="1"
                strokeDasharray="2.5 2"
              />
              <circle
                cx="30"
                cy="44"
                r="19"
                stroke="#0F172A"
                strokeOpacity="0.22"
                strokeWidth="0.85"
              />
            </>
          )}
          <SuitVectorGlyph
            suit={suit}
            x={30}
            y={44}
            scale={compact ? 1.85 : 2.35}
            fill={suitColor}
          />
          <path
            d="M30 38.5 L32 43 L36.5 44.5 L32 46 L30 50.5 L28 46 L23.5 44.5 L28 43 Z"
            fill={suit === 'spades' ? '#FCD34D' : '#FFFDF7'}
            opacity="0.88"
          />
        </svg>
      </div>
    );
  }

  // Number cards (2..10) — authentic classic playing-card pip matrix (or crisp large center pip if compact)
  const pipCoords = !compact ? NUMBER_PIP_LAYOUTS[rank] : undefined;
  if (pipCoords) {
    const pipScale =
      rank === '9' || rank === '10'
        ? 0.78
        : rank === '7' || rank === '8'
          ? 0.84
          : 0.94;
    return (
      <svg
        viewBox="0 0 60 88"
        fill="none"
        aria-hidden="true"
        className="w-full h-full block"
      >
        {pipCoords.map(([x, y, upsideDown], idx) => (
          <SuitVectorGlyph
            key={idx}
            suit={suit}
            x={x}
            y={y}
            scale={pipScale}
            fill={suitColor}
            rotate={upsideDown ? 180 : 0}
          />
        ))}
      </svg>
    );
  }

  return (
    <span
      className={`text-lg sm:text-xl leading-none text-center ${
        red ? 'text-[#C81E2B]' : 'text-slate-900'
      }`}
    >
      {SUIT_SYMBOLS[suit]}
    </span>
  );
}

export const PLAYING_CARD_DIMENSIONS: Record<
  PlayingCardSize,
  { width: number; height: number; className: string; cornerRank: string; cornerSuit: string; innerInset: string }
> = {
  xs: {
    width: 52,
    height: 76,
    className: 'w-[52px] h-[76px] rounded-xl',
    cornerRank: 'text-[10px]',
    cornerSuit: 'text-[9px]',
    innerInset: 'inset-x-[18%] inset-y-[11%]',
  },
  sm: {
    width: 64,
    height: 94,
    className: 'w-[64px] h-[94px] rounded-xl',
    cornerRank: 'text-[12px]',
    cornerSuit: 'text-[11px]',
    innerInset: 'inset-x-[19%] inset-y-[10%]',
  },
  md: {
    width: 78,
    height: 114,
    className: 'w-[78px] h-[114px] rounded-2xl',
    cornerRank: 'text-[14px]',
    cornerSuit: 'text-[13px]',
    innerInset: 'inset-x-[19%] inset-y-[10%]',
  },
  lg: {
    width: 88,
    height: 128,
    className: 'w-[88px] h-[128px] rounded-2xl',
    cornerRank: 'text-[15px]',
    cornerSuit: 'text-[14px]',
    innerInset: 'inset-x-[19%] inset-y-[10%]',
  },
};

export interface StandardPlayingCardProps {
  rank: string;
  suit: PlayingCardSuit;
  size?: PlayingCardSize;
  isShayeb?: boolean;
  isSelected?: boolean;
  isPlayable?: boolean;
  isPairable?: boolean;
  isNewlyDrawn?: boolean;
  isDimmed?: boolean;
  badgeText?: string | null;
  badgeTone?: 'red' | 'emerald' | 'amber';
  disabled?: boolean;
  draggable?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
  onDragStart?: (e: DragEvent<HTMLButtonElement>) => void;
  onDragEnd?: () => void;
  onDragOver?: (e: DragEvent<HTMLButtonElement>) => void;
  onDrop?: (e: DragEvent<HTMLButtonElement>) => void;
}

/**
 * Authentic standard playing card with classic vertically stacked top-left /
 * bottom-right corner indices (staying 100% legible in tight overlapping fans!)
 * and full illustrated court art for J, Q, K, and ornate Ace.
 */
export const StandardPlayingCard = memo(function StandardPlayingCard({
  rank,
  suit,
  size = 'md',
  isShayeb = false,
  isSelected = false,
  isPlayable = false,
  isPairable = false,
  isNewlyDrawn = false,
  isDimmed = false,
  badgeText = null,
  badgeTone = 'emerald',
  disabled = false,
  draggable = false,
  ariaLabel,
  onClick,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: StandardPlayingCardProps) {
  const dims = PLAYING_CARD_DIMENSIONS[size];
  const red = isRedSuit(suit);
  const isFace = isNonNumericPlayingCard(rank);
  const symbol = SUIT_SYMBOLS[suit];
  const textColor = red ? 'text-[#C81E2B]' : 'text-[#0F172A]';
  const isInteractive = Boolean(onClick) && !disabled;

  const surfaceClasses = isShayeb
    ? 'bg-gradient-to-br from-amber-100 via-[#FFFDF2] to-amber-200 border-amber-500 ring-2 ring-amber-400/75 shadow-[0_6px_20px_rgba(245,158,11,0.3)]'
    : isSelected
      ? 'bg-gradient-to-br from-amber-50 via-white to-amber-100 border-amber-400 ring-3 ring-amber-400/70 shadow-[0_8px_22px_rgba(251,191,36,0.28)]'
      : isNewlyDrawn
        ? 'bg-gradient-to-br from-rose-50/75 via-white to-slate-50 border-rose-400 ring-2 ring-rose-400/60 shadow-[0_6px_18px_rgba(244,63,94,0.26)]'
        : isPlayable
          ? 'bg-gradient-to-br from-white via-[#FFFDF8] to-amber-50/70 border-amber-400 ring-2 ring-amber-400/45 shadow-[0_6px_16px_rgba(0,0,0,0.4)]'
          : isPairable
            ? 'bg-gradient-to-br from-emerald-50/90 via-white to-slate-50 border-emerald-400 ring-2 ring-emerald-400/45 shadow-[0_6px_16px_rgba(0,0,0,0.38)]'
            : isFace
              ? 'bg-gradient-to-br from-[#FFFDF8] via-white to-[#F4EFE4] border-slate-300 shadow-[0_6px_16px_rgba(0,0,0,0.36)]'
              : 'bg-gradient-to-br from-white via-[#FAFAFC] to-slate-100 border-slate-300 shadow-[0_6px_16px_rgba(0,0,0,0.34)]';

  const badgeClasses =
    badgeTone === 'red'
      ? 'bg-[#C81E2B] text-white'
      : badgeTone === 'amber'
        ? 'bg-amber-400 text-[#0B0C10]'
        : 'bg-emerald-400 text-[#0B0C10]';

  return (
    <button
      type="button"
      dir="ltr"
      disabled={disabled || !onClick}
      draggable={draggable}
      onClick={onClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      aria-pressed={isSelected || undefined}
      aria-label={
        ariaLabel ??
        `ورقة ${rank} ${SUIT_LABELS_AR[suit]}${isShayeb ? ' — الشايب' : ''}`
      }
      className={`relative ${dims.className} border-[1.75px] select-none shrink-0 overflow-visible transition-shadow duration-150 ${surfaceClasses} ${
        isDimmed
          ? 'opacity-45 saturate-75 cursor-not-allowed'
          : isInteractive
            ? 'cursor-pointer'
            : 'cursor-default'
      }`}
    >
      {/* Top Floating Badge (e.g. مسحوبة / زوج) */}
      {badgeText && (
        <span
          dir="rtl"
          className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-[1px] rounded-full font-display font-black text-[8px] sm:text-[9px] leading-tight whitespace-nowrap shadow ${badgeClasses}`}
        >
          {badgeText}
        </span>
      )}

      {/* Classic Top-Left Stacked Corner Index (always exposed in overlapping fans!) */}
      <span
        className={`pointer-events-none absolute top-[3px] left-[3.5px] sm:top-[4px] sm:left-[4.5px] flex flex-col items-center leading-[0.95] font-mono font-black tracking-tighter ${textColor}`}
      >
        <span className={dims.cornerRank}>{rank}</span>
        <span className={`${dims.cornerSuit} mt-[1px]`}>{symbol}</span>
      </span>

      {/* Center Artwork Safe Frame */}
      <span
        className={`pointer-events-none absolute ${dims.innerInset} flex items-center justify-center`}
      >
        <PlayingCardCenterArt
          rank={rank}
          suit={suit}
          isShayeb={isShayeb}
          compact={size === 'xs'}
          showLabel={isShayeb}
        />
      </span>

      {/* Classic Mirrored Bottom-Right Stacked Corner Index */}
      <span
        className={`pointer-events-none absolute bottom-[3px] right-[3.5px] sm:bottom-[4px] sm:right-[4.5px] rotate-180 flex flex-col items-center leading-[0.95] font-mono font-black tracking-tighter ${textColor}`}
      >
        <span className={dims.cornerRank}>{rank}</span>
        <span className={`${dims.cornerSuit} mt-[1px]`}>{symbol}</span>
      </span>
    </button>
  );
});
