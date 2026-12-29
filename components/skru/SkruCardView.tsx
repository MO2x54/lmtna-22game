import React from 'react';
import type { SkruCard } from '../../types/game';

export type SkruCardSize =
  | 'micro'
  | 'tiny'
  | 'xs'
  | 'compact'
  | 'sm'
  | 'ml'
  | 'md'
  | 'lg'
  | 'xl';

export const SKRU_CARD_DIMS: Record<SkruCardSize, { w: number; h: number }> = {
  micro: { w: 26, h: 37 },
  tiny: { w: 34, h: 48 },
  xs: { w: 44, h: 64 },
  compact: { w: 48, h: 68 },
  sm: { w: 60, h: 86 },
  ml: { w: 72, h: 104 },
  md: { w: 84, h: 120 },
  lg: { w: 98, h: 140 },
  xl: { w: 112, h: 160 },
};

export type SkruFlipDuration =
  | 350
  | 400
  | 450
  | 700
  | 800
  | 850
  | 900
  | 950
  | 1000;

const FLIP_DURATION_CLASSES: Record<SkruFlipDuration, string> = {
  350: 'duration-[350ms]',
  400: 'duration-[400ms]',
  450: 'duration-[450ms]',
  700: 'duration-[700ms]',
  800: 'duration-[800ms]',
  850: 'duration-[850ms]',
  900: 'duration-[900ms]',
  950: 'duration-[950ms]',
  1000: 'duration-[1000ms]',
};

interface SkruCardViewProps {
  card?: SkruCard | null;
  faceDown?: boolean;
  flipDurationMs?: SkruFlipDuration;
  onFlipTransitionEnd?: () => void;
  size?: SkruCardSize;
  selected?: boolean;
  highlighted?: boolean;
  mismatchFlash?: boolean;
  memorySeen?: boolean;
  /** Public indicator visible to all players when another player has spied on this card slot */
  spiedPublic?: boolean;
  badge?: string | null;
  badgeTone?: 'gold' | 'private' | 'good';
  dimmed?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<
  SkruCardSize,
  {
    box: string;
    radius: string;
    pad: string;
    innerRadius: string;
    innerBorder: string;
    cornerText: string;
    cornerOffset: string;
    numText: string;
    spyNumText: string;
    actionLabel: string;
    actionRibbon: string;
    medallionBox: string;
    subTag: string;
    spyCaption: string;
    iconSize: string;
    spyIconSize: string;
    backTitle: string;
    backPad: string;
    backSub: string;
    skullBadge: string;
    showCornerDots: boolean;
    showLammaSeal: boolean;
  }
> = {
  micro: {
    box: 'w-[26px] h-[37px]',
    radius: 'rounded-[5px]',
    pad: 'p-[1.5px]',
    innerRadius: 'rounded-[3.5px]',
    innerBorder: 'border-[1.5px]',
    cornerText: 'text-[5.5px] leading-none',
    cornerOffset: 'top-0.5 left-0.5',
    numText: 'text-[10.5px] font-black leading-none',
    spyNumText: 'text-[8.5px] font-black leading-none',
    actionLabel: 'text-[4.8px] font-black leading-none',
    actionRibbon: 'px-0.5 py-0',
    medallionBox: 'w-3.5 h-3.5',
    subTag: 'hidden',
    spyCaption: 'hidden',
    iconSize: 'w-2.5 h-2.5',
    spyIconSize: 'w-2.5 h-2.5',
    backTitle: 'text-[5.5px]',
    backPad: 'px-0.5 py-0',
    backSub: 'hidden',
    skullBadge: 'text-[6.5px] px-0.5 py-0',
    showCornerDots: false,
    showLammaSeal: false,
  },
  tiny: {
    box: 'w-[34px] h-[48px]',
    radius: 'rounded-[6px]',
    pad: 'p-[2px]',
    innerRadius: 'rounded-[4px]',
    innerBorder: 'border-[1.5px]',
    cornerText: 'text-[6.5px] leading-none',
    cornerOffset: 'top-0.5 left-0.5',
    numText: 'text-xs font-black leading-none',
    spyNumText: 'text-[10px] font-black leading-none',
    actionLabel: 'text-[5.5px] font-black leading-tight',
    actionRibbon: 'px-0.5 py-0',
    medallionBox: 'w-4 h-4',
    subTag: 'hidden',
    spyCaption: 'hidden',
    iconSize: 'w-3 h-3',
    spyIconSize: 'w-3 h-3',
    backTitle: 'text-[7px]',
    backPad: 'px-1 py-0',
    backSub: 'hidden',
    skullBadge: 'text-[7.5px] px-1 py-0',
    showCornerDots: false,
    showLammaSeal: false,
  },
  xs: {
    box: 'w-[44px] h-[64px]',
    radius: 'rounded-lg',
    pad: 'p-[2.5px]',
    innerRadius: 'rounded-[5.5px]',
    innerBorder: 'border-2',
    cornerText: 'text-[8px] leading-none',
    cornerOffset: 'top-0.5 left-1',
    numText: 'text-base font-black leading-none',
    spyNumText: 'text-sm font-black leading-none',
    actionLabel: 'text-[6.5px] font-black leading-none',
    actionRibbon: 'px-1 py-[1.5px]',
    medallionBox: 'w-5 h-5',
    subTag: 'text-[6px] font-black leading-none',
    spyCaption: 'hidden',
    iconSize: 'w-3.5 h-3.5',
    spyIconSize: 'w-3.5 h-3.5',
    backTitle: 'text-[9px]',
    backPad: 'px-1 py-0.5',
    backSub: 'hidden',
    skullBadge: 'text-[8.5px] px-1 py-0.5',
    showCornerDots: true,
    showLammaSeal: false,
  },
  compact: {
    box: 'w-[48px] h-[68px]',
    radius: 'rounded-lg',
    pad: 'p-[2.5px]',
    innerRadius: 'rounded-[6px]',
    innerBorder: 'border-2',
    cornerText: 'text-[8.5px] leading-none',
    cornerOffset: 'top-0.5 left-1',
    numText: 'text-lg font-black leading-none',
    spyNumText: 'text-base font-black leading-none',
    actionLabel: 'text-[7px] font-black leading-none',
    actionRibbon: 'px-1 py-[1.5px]',
    medallionBox: 'w-6 h-6',
    subTag: 'text-[6.5px] font-black leading-none',
    spyCaption: 'hidden',
    iconSize: 'w-4 h-4',
    spyIconSize: 'w-3.5 h-3.5',
    backTitle: 'text-[9.5px]',
    backPad: 'px-1 py-0.5',
    backSub: 'hidden',
    skullBadge: 'text-[9px] px-1 py-0.5',
    showCornerDots: true,
    showLammaSeal: false,
  },
  sm: {
    box: 'w-[60px] h-[86px]',
    radius: 'rounded-xl',
    pad: 'p-[3px]',
    innerRadius: 'rounded-[8px]',
    innerBorder: 'border-[2.5px]',
    cornerText: 'text-[9.5px] leading-none',
    cornerOffset: 'top-1 left-1',
    numText: 'text-2xl font-black leading-none',
    spyNumText: 'text-xl font-black leading-none',
    actionLabel: 'text-[8px] font-black leading-none',
    actionRibbon: 'px-1.5 py-[2px]',
    medallionBox: 'w-7 h-7',
    subTag: 'text-[7px] font-black leading-none',
    spyCaption: 'text-[5.5px] font-extrabold leading-none',
    iconSize: 'w-4.5 h-4.5',
    spyIconSize: 'w-3.5 h-3.5',
    backTitle: 'text-[11px]',
    backPad: 'px-1.5 py-0.5',
    backSub: 'hidden',
    skullBadge: 'text-[10px] px-1.5 py-0.5',
    showCornerDots: true,
    showLammaSeal: true,
  },
  ml: {
    box: 'w-[72px] h-[104px]',
    radius: 'rounded-xl',
    pad: 'p-[3.5px]',
    innerRadius: 'rounded-[8.5px]',
    innerBorder: 'border-[2.5px]',
    cornerText: 'text-[10.5px] leading-none',
    cornerOffset: 'top-1 left-1.5',
    numText: 'text-3xl font-black leading-none',
    spyNumText: 'text-[22px] font-black leading-none',
    actionLabel: 'text-[9.5px] font-black leading-none',
    actionRibbon: 'px-1.5 py-[2.5px]',
    medallionBox: 'w-9 h-9',
    subTag: 'text-[8px] font-black leading-none',
    spyCaption: 'text-[6.5px] font-extrabold leading-none',
    iconSize: 'w-5 h-5',
    spyIconSize: 'w-4 h-4',
    backTitle: 'text-xs',
    backPad: 'px-1.5 py-0.5',
    backSub: 'text-[7.5px]',
    skullBadge: 'text-[11px] px-1.5 py-0.5',
    showCornerDots: true,
    showLammaSeal: true,
  },
  md: {
    box: 'w-[84px] h-[120px]',
    radius: 'rounded-xl',
    pad: 'p-[4px]',
    innerRadius: 'rounded-[9px]',
    innerBorder: 'border-[2.5px]',
    cornerText: 'text-[11.5px] leading-none',
    cornerOffset: 'top-1 left-1.5',
    numText: 'text-4xl font-black leading-none',
    spyNumText: 'text-[25px] font-black leading-none',
    actionLabel: 'text-[10.5px] font-black leading-none',
    actionRibbon: 'px-2 py-[3px]',
    medallionBox: 'w-10 h-10',
    subTag: 'text-[8.5px] font-black leading-none',
    spyCaption: 'text-[7px] font-extrabold leading-none',
    iconSize: 'w-6 h-6',
    spyIconSize: 'w-4.5 h-4.5',
    backTitle: 'text-sm',
    backPad: 'px-1.5 py-0.5',
    backSub: 'text-[8.5px]',
    skullBadge: 'text-xs px-1.5 py-0.5',
    showCornerDots: true,
    showLammaSeal: true,
  },
  lg: {
    box: 'w-[98px] h-[140px]',
    radius: 'rounded-2xl',
    pad: 'p-[5px]',
    innerRadius: 'rounded-[11px]',
    innerBorder: 'border-[2.5px]',
    cornerText: 'text-[13px] leading-none',
    cornerOffset: 'top-1.5 left-1.5',
    numText: 'text-[44px] font-black leading-none',
    spyNumText: 'text-[30px] font-black leading-none',
    actionLabel: 'text-[12px] font-black leading-none',
    actionRibbon: 'px-2.5 py-[3.5px]',
    medallionBox: 'w-12 h-12',
    subTag: 'text-[9.5px] font-black leading-none',
    spyCaption: 'text-[8px] font-extrabold leading-none',
    iconSize: 'w-7 h-7',
    spyIconSize: 'w-5 h-5',
    backTitle: 'text-base',
    backPad: 'px-2 py-0.5',
    backSub: 'text-[9px]',
    skullBadge: 'text-sm px-2 py-0.5',
    showCornerDots: true,
    showLammaSeal: true,
  },
  xl: {
    box: 'w-[112px] h-[160px]',
    radius: 'rounded-2xl',
    pad: 'p-[5.5px]',
    innerRadius: 'rounded-[12px]',
    innerBorder: 'border-[3px]',
    cornerText: 'text-[14.5px] leading-none',
    cornerOffset: 'top-1.5 left-2',
    numText: 'text-[52px] font-black leading-none',
    spyNumText: 'text-[34px] font-black leading-none',
    actionLabel: 'text-[13px] font-black leading-none',
    actionRibbon: 'px-3 py-[4px]',
    medallionBox: 'w-14 h-14',
    subTag: 'text-[10.5px] font-black leading-none',
    spyCaption: 'text-[9px] font-extrabold leading-none',
    iconSize: 'w-8 h-8',
    spyIconSize: 'w-6 h-6',
    backTitle: 'text-lg',
    backPad: 'px-2.5 py-0.5',
    backSub: 'text-[10px]',
    skullBadge: 'text-base px-2.5 py-0.5',
    showCornerDots: true,
    showLammaSeal: true,
  },
};

function EyeOwnIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 18C7 11.4 12.2 8.5 18 8.5C23.8 8.5 29 11.4 33 18C29 24.6 23.8 27.5 18 27.5C12.2 27.5 7 24.6 3 18Z"
        stroke="currentColor"
        strokeWidth="3"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <circle cx="18" cy="18" r="5" fill="currentColor" />
      <circle cx="19.8" cy="16.2" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}

function EyeOtherIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 19C7 12.8 12.2 10 18 10C23.8 10 29 12.8 33 19C29 25.2 23.8 28 18 28C12.2 28 7 25.2 3 19Z"
        stroke="currentColor"
        strokeWidth="2.9"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <circle cx="18" cy="19" r="4.8" fill="currentColor" />
      <circle cx="19.6" cy="17.4" r="1.5" fill="#FFFFFF" />
      <path
        d="M18 4.2V7.6M10 6.2L11.8 8.8M26 6.2L24.2 8.8"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Skull20Emblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 38L40 16M8 16L40 38"
        stroke="#FDE68A"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <circle cx="7.5" cy="15.5" r="2.6" fill="#FDE68A" />
      <circle cx="40.5" cy="15.5" r="2.6" fill="#FDE68A" />
      <circle cx="7.5" cy="38.5" r="2.6" fill="#FDE68A" />
      <circle cx="40.5" cy="38.5" r="2.6" fill="#FDE68A" />
      <path
        d="M24 6C15.8 6 10.5 11.4 10.5 18.8C10.5 23.3 12.7 26.8 15.8 29V34C15.8 35.8 17.2 37.2 19 37.2H29C30.8 37.2 32.2 35.8 32.2 34V29C35.3 26.8 37.5 23.3 37.5 18.8C37.5 11.4 32.2 6 24 6Z"
        fill="#FFFFFF"
        stroke="#450A0A"
        strokeWidth="2.8"
      />
      <circle cx="18.6" cy="19.5" r="3.4" fill="#450A0A" />
      <circle cx="29.4" cy="19.5" r="3.4" fill="#450A0A" />
      <path d="M24 23.4L22 27H26L24 23.4Z" fill="#450A0A" />
      <path
        d="M20.2 32.4V37M24 32.4V37M27.8 32.4V37"
        stroke="#450A0A"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RedBurnEmblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <path
        d="M21.2 4.5C22.4 10.4 18.2 13.6 15.8 16.5C13.2 19.6 12.6 22.8 14 26.2C11.2 24.4 10.4 20.6 11.5 16.8C7.6 19.8 6 25.4 8.4 30.2C10.8 35 16.2 37.2 21.8 36.2C28.4 35 33.4 29.2 32.8 22.2C32.4 16.8 28.8 12.6 25.8 9.2C24.4 7.6 22.8 5.8 21.2 4.5Z"
        fill="#FDE68A"
        stroke="#7F1D1D"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 16.5C23.5 20.5 26 23.2 25.4 27.2C24.8 30.4 22.4 32.4 19.4 32.2C16.8 32 15 30 15.2 27.2C15.5 23.8 18.2 21.6 20.5 16.5Z"
        fill="#EA580C"
      />
    </svg>
  );
}

function SkruDriverEmblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect
        x="15.5"
        y="5"
        width="9"
        height="13"
        rx="4"
        fill="#FEF9C3"
        stroke="#14532D"
        strokeWidth="2.4"
      />
      <path
        d="M20 18V31.5"
        stroke="#DCFCE7"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M17.5 31.5H22.5L21.5 36H18.5L17.5 31.5Z"
        fill="#FEF9C3"
        stroke="#14532D"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EyeMasterIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.5 17L12.8 10H18.5L20.5 16M34.5 17L31.2 10H25.5L23.5 16"
        stroke="#1E3A5F"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 18.5H25" stroke="#0F294A" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="13.5" cy="24.5" r="8" fill="#E0EEFF" stroke="#1E3A5F" strokeWidth="3" />
      <circle cx="30.5" cy="24.5" r="8" fill="#E0EEFF" stroke="#1E3A5F" strokeWidth="3" />
      <circle cx="13.5" cy="24.5" r="3.6" fill="#1D4ED8" />
      <circle cx="30.5" cy="24.5" r="3.6" fill="#1D4ED8" />
      <circle cx="14.8" cy="23.2" r="1.2" fill="#FFFFFF" />
      <circle cx="31.8" cy="23.2" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}

function SwapIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M14.5 34V10M14.5 10L8.5 16M14.5 10L20.5 16"
        stroke="#B45309"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29.5 10V34M29.5 34L23.5 28M29.5 34L35.5 28"
        stroke="#1E3A5F"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GiveOnlyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <rect
        x="7"
        y="12"
        width="15.5"
        height="21.5"
        rx="3"
        fill="#D1FAE5"
        stroke="#0F5132"
        strokeWidth="2.8"
      />
      <path
        d="M19 23H36.5M36.5 23L30 16.5M36.5 23L30 29.5"
        stroke="#047857"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SeeAndSwapIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 15.5C10.8 10 16 7.8 22 7.8C28 7.8 33.2 10 37.5 15.5C33.2 21 28 23.2 22 23.2C16 23.2 10.8 21 6.5 15.5Z"
        fill="#FEF3C7"
        stroke="#92400E"
        strokeWidth="2.8"
      />
      <circle cx="22" cy="15.5" r="3.9" fill="#92400E" />
      <circle cx="23.3" cy="14.2" r="1.2" fill="#FFFFFF" />
      <path
        d="M9.5 32.5H34.5M34.5 32.5L29 28M34.5 32.5L29 37M15 28L9.5 32.5L15 37"
        stroke="#B45309"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AlaKefakIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M22 6L26 16L36.8 17.2L28.6 24.4L31 35.2L22 29.5L13 35.2L15.4 24.4L7.2 17.2L18 16L22 6Z"
        fill="#D4A039"
        stroke="#1C2B40"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="22" r="3.8" fill="#FAF7F0" stroke="#1C2B40" strokeWidth="2.2" />
    </svg>
  );
}

function ThiefIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 13V23C11 29.2 15.9 34 22 34C28.1 34 33 29.2 33 23V13"
        stroke="#9F1239"
        strokeWidth="5.6"
        strokeLinecap="butt"
      />
      <rect x="8" y="9.5" width="6" height="5.5" rx="1.2" fill="#E2E8F0" stroke="#1E293B" strokeWidth="2" />
      <rect x="30" y="9.5" width="6" height="5.5" rx="1.2" fill="#E2E8F0" stroke="#1E293B" strokeWidth="2" />
      <rect
        x="17.8"
        y="4.5"
        width="8.5"
        height="12"
        rx="1.8"
        transform="rotate(-8 17.8 4.5)"
        fill="#1E293B"
        stroke="#D4A039"
        strokeWidth="2"
      />
      <path d="M17.5 20.5L21.2 18.2M26.5 20.5L22.8 18.2" stroke="#D4A039" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function ReplicaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <rect
        x="17"
        y="13"
        width="17"
        height="23"
        rx="3"
        fill="#CCFBF1"
        stroke="#0F766E"
        strokeWidth="2.8"
      />
      <rect
        x="10"
        y="7.5"
        width="17"
        height="23"
        rx="3"
        fill="#FAF7F0"
        stroke="#115E59"
        strokeWidth="2.8"
      />
      <path
        d="M14.8 19.2L18 22.5L23.8 15.5"
        stroke="#0D9488"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PingPongIcon({
  variant,
  className,
}: {
  variant: 'ping' | 'pong';
  className?: string;
}) {
  const stroke = variant === 'ping' ? '#0369A1' : '#9F1239';
  const fill = variant === 'ping' ? '#BAE6FD' : '#FECDD3';
  const accent = variant === 'ping' ? '#0284C7' : '#BE123C';
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <circle cx="19" cy="18" r="10.2" fill={fill} stroke={stroke} strokeWidth="2.8" />
      <path
        d="M26.5 25.5L35 34"
        stroke={stroke}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="34.5" cy="12" r="4" fill={accent} />
      <path
        d="M12.5 34H25M25 34L21 30.5M25 34L21 37.5"
        stroke={accent}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface CommandEditorialConfig {
  label: string;
  frameBorder: string;
  cornerColor: string;
  medallionBg: string;
  ribbonBg: string;
  ribbonText: string;
  sealColor: string;
}

const COMMAND_CARD_CONFIGS: Partial<Record<SkruCard['kind'], CommandEditorialConfig>> = {
  'kaab-dayer': {
    label: 'كعب داير',
    frameBorder: 'border-[#1B3A66]',
    cornerColor: 'text-[#1B3A66]',
    medallionBg: 'bg-[#EEF4FC] border-[#1B3A66]/35',
    ribbonBg: 'bg-[#152B4A]',
    ribbonText: 'text-[#F5E2B8]',
    sealColor: 'bg-[#C6A769]',
  },
  'eye-master': {
    label: 'كعب داير',
    frameBorder: 'border-[#1B3A66]',
    cornerColor: 'text-[#1B3A66]',
    medallionBg: 'bg-[#EEF4FC] border-[#1B3A66]/35',
    ribbonBg: 'bg-[#152B4A]',
    ribbonText: 'text-[#F5E2B8]',
    sealColor: 'bg-[#C6A769]',
  },
  swap: {
    label: 'خد وهات',
    frameBorder: 'border-[#1E3A5F]',
    cornerColor: 'text-[#1E3A5F]',
    medallionBg: 'bg-[#FBF3E4] border-[#C6A769]/60',
    ribbonBg: 'bg-[#1A2F4B]',
    ribbonText: 'text-[#F6DFAC]',
    sealColor: 'bg-[#B45309]',
  },
  'give-only': {
    label: 'خد بس',
    frameBorder: 'border-[#14533B]',
    cornerColor: 'text-[#14533B]',
    medallionBg: 'bg-[#ECFDF5] border-[#047857]/40',
    ribbonBg: 'bg-[#124231]',
    ribbonText: 'text-[#D1FAE5]',
    sealColor: 'bg-[#10B981]',
  },
  basra: {
    label: 'بصرة',
    frameBorder: 'border-[#115E59]',
    cornerColor: 'text-[#115E59]',
    medallionBg: 'bg-[#F0FDFA] border-[#0F766E]/40',
    ribbonBg: 'bg-[#0E4A47]',
    ribbonText: 'text-[#CCFBF1]',
    sealColor: 'bg-[#14B8A6]',
  },
  replica: {
    label: 'بصرة',
    frameBorder: 'border-[#115E59]',
    cornerColor: 'text-[#115E59]',
    medallionBg: 'bg-[#F0FDFA] border-[#0F766E]/40',
    ribbonBg: 'bg-[#0E4A47]',
    ribbonText: 'text-[#CCFBF1]',
    sealColor: 'bg-[#14B8A6]',
  },
  'see-and-swap': {
    label: 'بص وبدل',
    frameBorder: 'border-[#7C2D12]',
    cornerColor: 'text-[#7C2D12]',
    medallionBg: 'bg-[#FEF3C7]/75 border-[#B45309]/45',
    ribbonBg: 'bg-[#682611]',
    ribbonText: 'text-[#FDE68A]',
    sealColor: 'bg-[#D97706]',
  },
  'ala-kefak': {
    label: 'على كيفك',
    frameBorder: 'border-[#1B2B42]',
    cornerColor: 'text-[#8A5A12]',
    medallionBg: 'bg-[#FDF5E2] border-[#C6A769]/75',
    ribbonBg: 'bg-[#16253A]',
    ribbonText: 'text-[#F2D38D]',
    sealColor: 'bg-[#C6A769]',
  },
  thief: {
    label: 'الحرامي',
    frameBorder: 'border-[#881337]',
    cornerColor: 'text-[#881337]',
    medallionBg: 'bg-[#FFF1F2] border-[#BE123C]/40',
    ribbonBg: 'bg-[#6F102E]',
    ribbonText: 'text-[#FFE4E6]',
    sealColor: 'bg-[#E11D48]',
  },
  ping: {
    label: 'بينج',
    frameBorder: 'border-[#0C4A6E]',
    cornerColor: 'text-[#0369A1]',
    medallionBg: 'bg-[#E0F2FE] border-[#0284C7]/45',
    ribbonBg: 'bg-[#0C4A6E]',
    ribbonText: 'text-[#E0F2FE]',
    sealColor: 'bg-[#0284C7]',
  },
  pong: {
    label: 'بونج',
    frameBorder: 'border-[#881337]',
    cornerColor: 'text-[#BE123C]',
    medallionBg: 'bg-[#FFE4E6] border-[#E11D48]/45',
    ribbonBg: 'bg-[#881337]',
    ribbonText: 'text-[#FFE4E6]',
    sealColor: 'bg-[#E11D48]',
  },
};

function renderCommandIcon(kind: SkruCard['kind'], className: string) {
  switch (kind) {
    case 'kaab-dayer':
    case 'eye-master':
      return <EyeMasterIcon className={className} />;
    case 'swap':
      return <SwapIcon className={className} />;
    case 'give-only':
      return <GiveOnlyIcon className={className} />;
    case 'basra':
    case 'replica':
      return <ReplicaIcon className={className} />;
    case 'see-and-swap':
      return <SeeAndSwapIcon className={className} />;
    case 'ala-kefak':
      return <AlaKefakIcon className={className} />;
    case 'thief':
      return <ThiefIcon className={className} />;
    case 'ping':
      return <PingPongIcon variant="ping" className={className} />;
    case 'pong':
      return <PingPongIcon variant="pong" className={className} />;
    default:
      return null;
  }
}

export const SkruCardView: React.FC<SkruCardViewProps> = ({
  card,
  faceDown = false,
  flipDurationMs = 850,
  onFlipTransitionEnd,
  size = 'md',
  selected = false,
  highlighted = false,
  mismatchFlash = false,
  memorySeen = false,
  spiedPublic = false,
  badge = null,
  badgeTone = 'gold',
  dimmed = false,
  disabled = false,
  onClick,
  className = '',
  ariaLabel,
}) => {
  const s = SIZE_CLASSES[size];
  const interactive = Boolean(onClick) && !disabled;

  // Keep front face mounted through the entire 3D flip-back before unmounting
  const [flipBackCard, setFlipBackCard] = React.useState<SkruCard | null>(
    !faceDown && card ? card : null,
  );

  React.useEffect(() => {
    if (!faceDown && card) {
      setFlipBackCard(card);
      return;
    }
    if (!flipBackCard) return;
    const t = window.setTimeout(() => {
      setFlipBackCard(null);
    }, flipDurationMs + 140);
    return () => window.clearTimeout(t);
  }, [faceDown, card, flipBackCard, flipDurationMs]);

  const frontCard = !faceDown && card ? card : flipBackCard;
  const isShowingFront = !faceDown && Boolean(card);
  const flipDurationClass = FLIP_DURATION_CLASSES[flipDurationMs] ?? 'duration-[850ms]';

  const wrapperClasses = [
    'relative select-none shrink-0 transition-transform duration-200 [perspective:1200px]',
    s.box,
    s.radius,
    interactive
      ? 'cursor-pointer hover:-translate-y-1 active:scale-95'
      : 'cursor-default',
    mismatchFlash
      ? 'skru-mismatch-shake ring-[3px] ring-rose-500 shadow-[0_0_18px_rgba(244,63,94,0.7)]'
      : selected
      ? 'ring-[2.5px] ring-[#E5C88B] -translate-y-1.5 shadow-[0_12px_24px_rgba(3,9,18,0.58)]'
      : highlighted
      ? 'ring-2 ring-[#E5C88B]/90 shadow-[0_6px_16px_rgba(3,9,18,0.48)]'
      : 'shadow-[0_3px_10px_rgba(3,9,18,0.48)]',
    dimmed ? 'opacity-55' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const commandCfg = frontCard ? COMMAND_CARD_CONFIGS[frontCard.kind] : undefined;
  const isDarkFaceCard =
    frontCard?.kind === 'skull20' ||
    frontCard?.kind === 'minus1' ||
    frontCard?.kind === 'red25' ||
    frontCard?.kind === 'skru0';

  let frameBorder = 'border-[#1A3558]';
  let innerBg = 'bg-[#FAF7F0]';
  let cornerColor = 'text-[#1A3558]';
  let ovalBg = 'bg-[#F0F4F9] border-[#1A3558]/30';
  let cornerVal = frontCard ? String(frontCard.value) : '';

  if (commandCfg) {
    frameBorder = commandCfg.frameBorder;
    innerBg = 'bg-[#FAF7F0]';
    cornerColor = commandCfg.cornerColor;
    cornerVal = '10';
  } else if (frontCard) {
    switch (frontCard.kind) {
      case 'skru0':
        frameBorder = 'border-[#BBF7D0]/95';
        innerBg = 'bg-[#16A34A]';
        cornerColor = 'text-white';
        ovalBg = 'bg-[#15803D] border-[#BBF7D0]/70';
        cornerVal = '0';
        break;
      case 'minus1':
        frameBorder = 'border-[#86EFAC]/90';
        innerBg = 'bg-[#14532D]';
        cornerColor = 'text-[#DCFCE7]';
        ovalBg = 'bg-[#0F3D22] border-[#86EFAC]/60';
        cornerVal = '-1';
        break;
      case 'spy-own':
        frameBorder = 'border-[#0F766E]';
        innerBg = 'bg-[#FAF7F0]';
        cornerColor = 'text-[#0F766E]';
        ovalBg = 'bg-[#F0FDFA] border-[#0F766E]/45';
        break;
      case 'spy-other':
        frameBorder = 'border-[#15803D]';
        innerBg = 'bg-[#FAF7F0]';
        cornerColor = 'text-[#15803D]';
        ovalBg = 'bg-[#ECFDF5] border-[#15803D]/50';
        break;
      case 'skull20':
        frameBorder = 'border-[#FDE68A]/85';
        innerBg = 'bg-[#991B1B]';
        cornerColor = 'text-[#FEF3C7]';
        ovalBg = 'bg-[#7F1D1D] border-[#FDE68A]/50';
        cornerVal = '+20';
        break;
      case 'red25':
        frameBorder = 'border-[#FDE68A]/90';
        innerBg = 'bg-[#B91C1C]';
        cornerColor = 'text-[#FEF3C7]';
        ovalBg = 'bg-[#991B1B] border-[#FDE68A]/60';
        cornerVal = '25';
        break;
      default:
        innerBg = 'bg-white';
        break;
    }
  }

  const badgeToneClasses = mismatchFlash
    ? 'bg-rose-600 text-white border border-rose-300/60'
    : badgeTone === 'private'
    ? 'bg-[#0B192C]/95 text-[#F3D89B] border border-[#D4B474]/85 shadow-[0_4px_12px_rgba(3,9,18,0.65)]'
    : badgeTone === 'good'
    ? 'bg-[#0F4C3A] text-emerald-100 border border-emerald-300/65'
    : 'bg-[#E5C88B] text-[#0E1A2B] border border-[#FAF0D7]/60';

  return (
    <div
      className={wrapperClasses}
      aria-label={!onClick ? ariaLabel : undefined}
    >
      {/* True two-sided GPU 3D flip (rotateY 0deg <-> 180deg, preserve-3d, backface-hidden) */}
      <div
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === 'transform') {
            onFlipTransitionEnd?.();
          }
        }}
        className={`relative w-full h-full will-change-transform [transform-style:preserve-3d] transition-transform ${flipDurationClass} ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isShowingFront ? '[transform:rotateY(180deg)]' : '[transform:rotateY(0deg)]'
        }`}
      >
        {/* BACK FACE (Matte Classic Lamma Playing Card Back) */}
        <div
          className={`absolute inset-0 [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [transform:rotateY(0deg)_translateZ(0.5px)] w-full h-full ${s.radius} ${s.pad} bg-[#F5F1E6] border border-stone-400/75 flex items-center justify-center overflow-hidden`}
        >
          <div
            className={`relative w-full h-full ${s.innerRadius} bg-[#131F32] border border-[#C6A769]/70 flex flex-col items-center justify-center overflow-hidden`}
          >
            <div className="pointer-events-none absolute inset-[2px] rounded-[4px] border border-[#C6A769]/30" />

            {s.showCornerDots && (
              <>
                <span className="absolute top-1 right-1 w-1 h-1 rotate-45 bg-[#D4B474]/75" />
                <span className="absolute top-1 left-1 w-1 h-1 rotate-45 bg-[#D4B474]/75" />
                <span className="absolute bottom-1 right-1 w-1 h-1 rotate-45 bg-[#D4B474]/75" />
                <span className="absolute bottom-1 left-1 w-1 h-1 rotate-45 bg-[#D4B474]/75" />
              </>
            )}

            <div
              className={`relative -rotate-12 ${s.backPad} rounded bg-[#0C1524] border border-[#D4B474]/75`}
            >
              <span
                className={`block font-black tracking-tight text-[#ECD094] leading-none ${s.backTitle}`}
              >
                لمتنا
              </span>
            </div>
            {s.backSub !== 'hidden' && (
              <span className={`mt-1 font-bold text-[#C6A769]/85 ${s.backSub}`}>
                سكرو
              </span>
            )}

            {/* Transient, card-sized semi-translucent eye overlay (auto-fades quickly before next turn) */}
            <div
              aria-hidden={!spiedPublic || isShowingFront}
              className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-[#081526]/28 transition-opacity duration-300 ease-out ${
                spiedPublic && !isShowingFront ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <EyeOwnIcon className="w-[82%] h-[82%] text-[#F5DFAA] opacity-[0.45] drop-shadow-[0_2px_6px_rgba(3,9,18,0.55)]" />
            </div>

            {/* Subtle slot-memory dot indicating the local player already peeked/placed this slot */}
            {memorySeen && !isShowingFront && (
              <span
                title="كرت محفوظ في ذاكرتك"
                className="pointer-events-none absolute bottom-1 inset-x-0 flex items-center justify-center"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#E5C88B] shadow-[0_0_5px_rgba(229,200,139,0.85)]" />
              </span>
            )}
          </div>
        </div>

        {/* FRONT FACE (Crisp Lamma Editorial Card Stock + Bold Inner Frame + Upright/Inverted Corner Indices) */}
        {frontCard && (
          <div
            dir="ltr"
            className={`absolute inset-0 [backface-visibility:hidden] [-webkit-backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(0.5px)] w-full h-full ${s.radius} ${s.pad} ${
              isDarkFaceCard || commandCfg || frontCard.kind === 'spy-own' || frontCard.kind === 'spy-other'
                ? 'bg-[#F5F1E6]'
                : 'bg-white'
            } border border-stone-300 flex items-center justify-center overflow-hidden`}
          >
            <div
              className={`relative w-full h-full ${s.innerRadius} ${s.innerBorder} ${frameBorder} ${innerBg} flex flex-col items-center justify-center overflow-hidden`}
            >
              {/* Subtle champagne-brass inner editorial hairline on Lamma command & spy cards */}
              {(commandCfg || frontCard.kind === 'spy-own' || frontCard.kind === 'spy-other') && (
                <div className="pointer-events-none absolute inset-[2px] rounded-[5px] border border-[#C6A769]/40" />
              )}

              <span
                className={`absolute ${s.cornerOffset} font-black tabular-nums ${cornerColor} ${s.cornerText}`}
              >
                {cornerVal}
              </span>

              <span
                className={`absolute bottom-0.5 right-1 font-black tabular-nums rotate-180 ${cornerColor} ${s.cornerText}`}
              >
                {cornerVal}
              </span>

              {frontCard.kind === 'num' && (
                <div
                  className={`w-[68%] h-[64%] rounded-full border-2 ${ovalBg} flex items-center justify-center`}
                >
                  <span className={`tabular-nums text-[#0F294A] ${s.numText}`}>
                    {frontCard.value}
                  </span>
                </div>
              )}

              {frontCard.kind === 'skru0' && (
                <div className="relative flex flex-col items-center justify-center gap-0.5 px-0.5 w-full">
                  <SkruDriverEmblem className={s.spyIconSize} />
                  <span
                    className={`rounded bg-[#14532D] border border-[#BBF7D0]/80 text-white font-black tabular-nums leading-none ${s.skullBadge}`}
                  >
                    0
                  </span>
                  <span
                    dir="rtl"
                    className={`max-w-[95%] truncate text-[#F0FDF4] drop-shadow-sm ${s.spyCaption}`}
                  >
                    سكرو درايفر
                  </span>
                </div>
              )}

              {frontCard.kind === 'minus1' && (
                <div
                  className={`w-[74%] h-[68%] rounded-full border-2 ${ovalBg} flex flex-col items-center justify-center gap-0.5`}
                >
                  <span className={`tabular-nums text-[#DCFCE7] ${s.spyNumText}`}>
                    -1
                  </span>
                </div>
              )}

              {frontCard.kind === 'spy-own' && (
                <div className="relative flex flex-col items-center justify-center gap-0.5 px-0.5 w-full">
                  <div
                    className={`rounded-full border-2 ${ovalBg} flex flex-col items-center justify-center px-2 py-0.5`}
                  >
                    <span className={`tabular-nums text-[#0F766E] ${s.spyNumText}`}>
                      {frontCard.value}
                    </span>
                    <EyeOwnIcon className={`${s.spyIconSize} text-[#0F766E]`} />
                  </div>
                  <span
                    dir="rtl"
                    className={`max-w-[96%] truncate rounded bg-[#0F766E] text-[#ECFEFF] px-1 py-[1.5px] whitespace-nowrap ${s.spyCaption}`}
                  >
                    بص في ورقتك
                  </span>
                </div>
              )}

              {frontCard.kind === 'spy-other' && (
                <div className="relative flex flex-col items-center justify-center gap-0.5 px-0.5 w-full">
                  <div
                    className={`rounded-full border-2 ${ovalBg} flex flex-col items-center justify-center px-2 py-0.5`}
                  >
                    <span className={`tabular-nums text-[#15803D] ${s.spyNumText}`}>
                      {frontCard.value}
                    </span>
                    <EyeOtherIcon className={`${s.spyIconSize} text-[#15803D]`} />
                  </div>
                  <span
                    dir="rtl"
                    className={`max-w-[96%] truncate rounded bg-[#15803D] text-[#ECFDF5] px-1 py-[1.5px] whitespace-nowrap ${s.spyCaption}`}
                  >
                    بص في ورقة غيرك
                  </span>
                </div>
              )}

              {frontCard.kind === 'skull20' && (
                <div className="relative flex flex-col items-center justify-center gap-0.5">
                  <Skull20Emblem className={s.iconSize} />
                  <span
                    className={`rounded bg-[#450A0A] border border-[#FDE68A]/70 text-[#FEF3C7] font-black tabular-nums leading-none ${s.skullBadge}`}
                  >
                    +20
                  </span>
                </div>
              )}

              {frontCard.kind === 'red25' && (
                <div className="relative flex flex-col items-center justify-center gap-0.5">
                  <RedBurnEmblem className={s.iconSize} />
                  <span
                    className={`rounded bg-[#7F1D1D] border border-[#FDE68A]/80 text-[#FEF3C7] font-black tabular-nums leading-none ${s.skullBadge}`}
                  >
                    25
                  </span>
                  <span dir="rtl" className={`text-[#FDE68A] ${s.subTag}`}>
                    سكرو
                  </span>
                </div>
              )}

              {/* Cohesive Lamma Editorial Command Card Layout */}
              {commandCfg && (
                <div className="relative flex flex-col items-center justify-center gap-1 px-0.5 w-full text-center">
                  {s.showLammaSeal && (
                    <span
                      className={`w-1.5 h-1.5 rotate-45 ${commandCfg.sealColor} opacity-80`}
                    />
                  )}
                  <div
                    className={`${s.medallionBox} rounded-full border-[1.5px] ${commandCfg.medallionBg} flex items-center justify-center shrink-0 shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)]`}
                  >
                    {renderCommandIcon(frontCard.kind, s.iconSize)}
                  </div>
                  <span
                    dir="rtl"
                    className={`max-w-[94%] rounded ${commandCfg.ribbonBg} ${commandCfg.ribbonText} ${s.actionRibbon} ${s.actionLabel} whitespace-nowrap tracking-normal shadow-sm`}
                  >
                    {commandCfg.label}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mismatch flash overlay */}
      {mismatchFlash && (
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-rose-500/25" />
      )}

      {(mismatchFlash || badge) && (
        <span
          dir="rtl"
          className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-md text-[8.5px] sm:text-[9.5px] font-black shadow whitespace-nowrap leading-none ${badgeToneClasses}`}
        >
          {mismatchFlash ? 'خطأ!' : badge}
        </span>
      )}

      {/* Accessible hit-target button overlay (keeps 3D flip container mounted without resetting rotateY!) */}
      {onClick && (
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel}
          className="absolute inset-0 z-30 rounded-[inherit] bg-transparent cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C88B]"
        />
      )}
    </div>
  );
};

export default SkruCardView;
