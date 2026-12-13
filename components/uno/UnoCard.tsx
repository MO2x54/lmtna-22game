import { memo } from 'react';
import type { UnoCard, UnoCardColor, UnoColor } from '../../types/game';
import { getUnoCardLabelAr } from '../../lib/unoEngine';

export interface UnoColorVisual {
  labelAr: string;
  hex: string;
  surfaceClass: string;
  symbolColor: string;
  swatchClass: string;
  badgeClass: string;
  ringColor: string;
  glowRgba: string;
  buttonClass: string;
}

export const UNO_COLOR_VISUALS: Record<UnoColor, UnoColorVisual> = {
  red: {
    labelAr: 'أحمر',
    hex: '#E5252A',
    surfaceClass: 'bg-gradient-to-br from-[#F2383E] via-[#E12229] to-[#B8131A]',
    symbolColor: '#D91E24',
    swatchClass: 'bg-[#E5252A]',
    badgeClass: 'bg-red-500/20 border-red-400/50 text-red-200',
    ringColor: '#F43F46',
    glowRgba: 'rgba(229, 37, 42, 0.32)',
    buttonClass:
      'bg-gradient-to-br from-[#F2383E] to-[#B8131A] hover:from-[#FF4B52] hover:to-[#C81A22] border-red-300/60 shadow-red-600/30',
  },
  yellow: {
    labelAr: 'أصفر',
    hex: '#F5B700',
    surfaceClass: 'bg-gradient-to-br from-[#FFD438] via-[#F2B300] to-[#CE8E00]',
    symbolColor: '#C98A00',
    swatchClass: 'bg-[#F5B700]',
    badgeClass: 'bg-amber-400/20 border-amber-300/55 text-amber-100',
    ringColor: '#FACC15',
    glowRgba: 'rgba(245, 183, 0, 0.30)',
    buttonClass:
      'bg-gradient-to-br from-[#FFD438] to-[#D49400] hover:from-[#FFDE63] hover:to-[#E0A100] border-amber-200/70 shadow-amber-500/30',
  },
  green: {
    labelAr: 'أخضر',
    hex: '#22B14C',
    surfaceClass: 'bg-gradient-to-br from-[#37CC62] via-[#21AE4B] to-[#158437]',
    symbolColor: '#17963E',
    swatchClass: 'bg-[#22B14C]',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100',
    ringColor: '#2DD460',
    glowRgba: 'rgba(34, 177, 76, 0.32)',
    buttonClass:
      'bg-gradient-to-br from-[#37CC62] to-[#168437] hover:from-[#47DA72] hover:to-[#1C9942] border-emerald-300/60 shadow-emerald-600/30',
  },
  blue: {
    labelAr: 'أزرق',
    hex: '#1B75E5',
    surfaceClass: 'bg-gradient-to-br from-[#3390FF] via-[#1B75E5] to-[#1150B0]',
    symbolColor: '#1562C9',
    swatchClass: 'bg-[#1B75E5]',
    badgeClass: 'bg-sky-500/20 border-sky-400/50 text-sky-100',
    ringColor: '#3B95FF',
    glowRgba: 'rgba(27, 117, 229, 0.34)',
    buttonClass:
      'bg-gradient-to-br from-[#3390FF] to-[#1253B5] hover:from-[#4DA0FF] hover:to-[#1A65D4] border-sky-300/60 shadow-sky-600/30',
  },
};

export type UnoCardSize = 'xs' | 'sm' | 'md' | 'lg';

function getCardSurfaceClass(color: UnoCardColor): string {
  if (color === 'wild') {
    return 'bg-gradient-to-br from-[#2B3042] via-[#1A1D2B] to-[#0F111A]';
  }
  return UNO_COLOR_VISUALS[color].surfaceClass;
}

function getSymbolHex(color: UnoCardColor): string {
  if (color === 'wild') return '#151824';
  return UNO_COLOR_VISUALS[color].symbolColor;
}

function SkipIcon({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <circle cx="24" cy="24" r="15.5" stroke={color} strokeWidth="6" />
      <line
        x1="13"
        y1="35"
        x2="35"
        y2="13"
        stroke={color}
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ReverseIcon({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <path
        d="M15 21C15 14.5 20 10.5 27.5 10.5H32"
        stroke={color}
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path d="M27.5 5.5L35 10.5L27.5 15.5" fill={color} />
      <path
        d="M33 27C33 33.5 28 37.5 20.5 37.5H16"
        stroke={color}
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path d="M20.5 32.5L13 37.5L20.5 42.5" fill={color} />
    </svg>
  );
}

function DrawTwoCenterGraphic({ color, size }: { color: string; size: UnoCardSize }) {
  const miniCardDim =
    size === 'lg'
      ? 'w-4.5 h-6.5 sm:w-5 sm:h-7'
      : size === 'xs'
        ? 'w-2.5 h-3.5'
        : size === 'sm'
          ? 'w-3 h-4.5 sm:w-3.5 sm:h-5'
          : 'w-3.5 h-5 sm:w-4 sm:h-5.5';
  const textSize =
    size === 'lg'
      ? 'text-[19px] sm:text-[22px]'
      : size === 'xs'
        ? 'text-[12px]'
        : size === 'sm'
          ? 'text-[13px] sm:text-[16px]'
          : 'text-[15px] sm:text-[18px]';
  return (
    <div dir="ltr" className="relative flex flex-col items-center justify-center leading-none">
      <div className="relative flex items-center justify-center mb-0.5">
        <span
          className={`inline-block rounded-[3.5px] border-[1.5px] border-white shadow-sm -rotate-12 -mr-1.5 ${miniCardDim}`}
          style={{ backgroundColor: color }}
        />
        <span
          className={`inline-block rounded-[3.5px] border-[1.5px] border-white shadow-sm rotate-12 translate-y-0.5 ${miniCardDim}`}
          style={{ backgroundColor: color }}
        />
      </div>
      <span className={`font-black tracking-tighter ${textSize}`} style={{ color }}>
        +2
      </span>
    </div>
  );
}

function WildWheelGraphic({ size }: { size: UnoCardSize }) {
  const dim =
    size === 'lg'
      ? 'w-12 h-12 sm:w-15 sm:h-15'
      : size === 'xs'
        ? 'w-7 h-7'
        : size === 'sm'
          ? 'w-8 h-8 sm:w-10 sm:h-10'
          : 'w-9 h-9 sm:w-11 sm:h-11';
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`${dim} drop-shadow-sm`}>
      <path d="M32 32 L32 4 A28 28 0 0 1 60 32 Z" fill="#F5B700" />
      <path d="M32 32 L60 32 A28 28 0 0 1 32 60 Z" fill="#22B14C" />
      <path d="M32 32 L32 60 A28 28 0 0 1 4 32 Z" fill="#1B75E5" />
      <path d="M32 32 L4 32 A28 28 0 0 1 32 4 Z" fill="#E5252A" />
      <circle cx="32" cy="32" r="28" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
      <circle cx="32" cy="32" r="8.5" fill="#FFFFFF" />
    </svg>
  );
}

function WildDrawFourGraphic({ size }: { size: UnoCardSize }) {
  const cardDim =
    size === 'lg'
      ? 'w-4 h-6 sm:w-4.5 sm:h-6.5'
      : size === 'xs'
        ? 'w-2 h-3.5'
        : size === 'sm'
          ? 'w-2.5 h-4 sm:w-3 sm:h-4.5'
          : 'w-3 h-4.5 sm:w-3.5 sm:h-5';
  const textSize =
    size === 'lg'
      ? 'text-[19px] sm:text-[22px]'
      : size === 'xs'
        ? 'text-[12px]'
        : size === 'sm'
          ? 'text-[13px] sm:text-[15px]'
          : 'text-[15px] sm:text-[17px]';
  return (
    <div dir="ltr" className="flex flex-col items-center justify-center leading-none">
      <div className="relative flex items-center justify-center h-6 sm:h-7 mb-0.5">
        <span
          className={`inline-block rounded-[3px] border-[1.5px] border-white shadow -rotate-18 -mr-1.5 bg-[#E5252A] ${cardDim}`}
        />
        <span
          className={`inline-block rounded-[3px] border-[1.5px] border-white shadow -rotate-6 -mr-1.5 -translate-y-0.5 bg-[#F5B700] ${cardDim}`}
        />
        <span
          className={`inline-block rounded-[3px] border-[1.5px] border-white shadow rotate-6 -mr-1.5 bg-[#22B14C] ${cardDim}`}
        />
        <span
          className={`inline-block rounded-[3px] border-[1.5px] border-white shadow rotate-18 translate-y-0.5 bg-[#1B75E5] ${cardDim}`}
        />
      </div>
      <span
        className={`font-black tracking-tighter text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.65)] ${textSize}`}
      >
        +4
      </span>
    </div>
  );
}

function CornerIndex({
  card,
  size,
}: {
  card: UnoCard;
  size: UnoCardSize;
}) {
  const textSize =
    size === 'lg'
      ? 'text-[15px] sm:text-[19px]'
      : size === 'xs'
        ? 'text-[10px]'
        : size === 'sm'
          ? 'text-[11px] sm:text-[13px]'
          : 'text-[13px] sm:text-[15px]';
  const iconDim =
    size === 'lg'
      ? 'w-4 h-4 sm:w-5 sm:h-5'
      : size === 'xs'
        ? 'w-2.5 h-2.5'
        : size === 'sm'
          ? 'w-3 h-3 sm:w-3.5 sm:h-3.5'
          : 'w-3.5 h-3.5 sm:w-4 sm:h-4';

  const renderInner = () => {
    if (card.value === 'skip') {
      return <SkipIcon color="#FFFFFF" className={iconDim} />;
    }
    if (card.value === 'reverse') {
      return <ReverseIcon color="#FFFFFF" className={iconDim} />;
    }
    if (card.value === 'draw2') {
      return <span className={`${textSize} font-black tracking-tighter`}>+2</span>;
    }
    if (card.value === 'wild4') {
      return <span className={`${textSize} font-black tracking-tighter`}>+4</span>;
    }
    if (card.value === 'wild') {
      return (
        <span className="inline-grid grid-cols-2 gap-[1px] w-3 h-3 sm:w-3.5 sm:h-3.5 rotate-45">
          <span className="rounded-[1px] bg-[#E5252A]" />
          <span className="rounded-[1px] bg-[#F5B700]" />
          <span className="rounded-[1px] bg-[#1B75E5]" />
          <span className="rounded-[1px] bg-[#22B14C]" />
        </span>
      );
    }
    const needsUnderline = card.value === '6' || card.value === '9';
    return (
      <span
        className={`${textSize} font-black leading-none ${
          needsUnderline ? 'underline decoration-2 underline-offset-2' : ''
        }`}
      >
        {card.value}
      </span>
    );
  };

  return (
    <span
      dir="ltr"
      className="pointer-events-none select-none font-display text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.45)] flex items-center justify-center tabular-nums"
    >
      {renderInner()}
    </span>
  );
}

interface UnoCardFaceProps {
  card: UnoCard;
  size?: UnoCardSize;
  activeColor?: UnoColor;
  playable?: boolean;
  dimmed?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  disableHoverLift?: boolean;
  className?: string;
  onClick?: () => void;
}

export const UnoCardFace = memo(function UnoCardFace({
  card,
  size = 'md',
  activeColor,
  playable = false,
  dimmed = false,
  highlighted = false,
  disabled = false,
  disableHoverLift = false,
  className = '',
  onClick,
}: UnoCardFaceProps) {
  const sizeClasses =
    size === 'lg'
      ? 'w-[86px] h-[126px] sm:w-[112px] sm:h-[164px] p-[3.5px] sm:p-[4.5px] rounded-[14px] sm:rounded-[17px]'
      : size === 'xs'
        ? 'w-[50px] h-[74px] sm:w-[64px] sm:h-[94px] p-[2.5px] rounded-[10px] sm:rounded-[12px]'
        : size === 'sm'
          ? 'w-[56px] h-[84px] sm:w-[70px] sm:h-[104px] md:w-[76px] md:h-[112px] p-[2.5px] sm:p-[3.5px] rounded-[11px] sm:rounded-[13px]'
          : 'w-[62px] h-[92px] sm:w-[76px] sm:h-[112px] md:w-[84px] md:h-[124px] p-[3px] sm:p-[3.5px] rounded-[12px] sm:rounded-[15px]';

  const innerRadius =
    size === 'lg'
      ? 'rounded-[10.5px] sm:rounded-[12.5px]'
      : size === 'xs'
        ? 'rounded-[7.5px] sm:rounded-[9.5px]'
        : size === 'sm'
          ? 'rounded-[8.5px] sm:rounded-[10px]'
          : 'rounded-[9px] sm:rounded-[11.5px]';

  const centerTextSize =
    size === 'lg'
      ? 'text-[38px] sm:text-[50px]'
      : size === 'xs'
        ? 'text-[22px] sm:text-[28px]'
        : size === 'sm'
          ? 'text-[25px] sm:text-[32px]'
          : 'text-[28px] sm:text-[35px]';

  const centerIconSize =
    size === 'lg'
      ? 'w-10 h-10 sm:w-13 sm:h-13'
      : size === 'xs'
        ? 'w-6 h-6 sm:w-7.5 sm:h-7.5'
        : size === 'sm'
          ? 'w-7 h-7 sm:w-8.5 sm:h-8.5'
          : 'w-8 h-8 sm:w-9.5 sm:h-9.5';

  const symbolHex = getSymbolHex(card.color);
  const isWildCard = card.color === 'wild';
  const showWildActiveRing = isWildCard && activeColor;
  const labelAr = getUnoCardLabelAr(card);

  const interactiveClasses = onClick
    ? playable && !disabled
      ? `cursor-pointer ${
          disableHoverLift ? '' : 'hover:-translate-y-2.5 '
        }active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white`
      : 'cursor-default'
    : '';

  const stateClasses = highlighted
    ? 'ring-[2.5px] ring-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.55)] -translate-y-1.5'
    : playable
      ? 'shadow-[0_8px_18px_rgba(0,0,0,0.52)] ring-2 ring-white/85'
      : dimmed
        ? 'opacity-45 saturate-[0.72] brightness-[0.82]'
        : 'shadow-[0_6px_16px_rgba(0,0,0,0.45)]';

  const content = (
    <div
      className={`relative select-none bg-white transition-[transform,opacity,box-shadow] duration-150 ease-out shrink-0 ${sizeClasses} ${stateClasses} ${interactiveClasses} ${className}`}
      style={
        showWildActiveRing
          ? {
              boxShadow: `0 0 0 3px ${UNO_COLOR_VISUALS[activeColor].hex}, 0 10px 22px rgba(0,0,0,0.55)`,
            }
          : undefined
      }
    >
      <div
        className={`relative w-full h-full overflow-hidden flex items-center justify-center ${innerRadius} ${getCardSurfaceClass(
          card.color,
        )}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/25"
        />

        {/* Top-left corner index */}
        <div className="absolute top-1 left-1 sm:top-1.5 sm:left-1.5 z-10">
          <CornerIndex card={card} size={size} />
        </div>

        {/* Bottom-right corner index */}
        <div className="absolute bottom-1 right-1 sm:bottom-1.5 sm:right-1.5 z-10">
          <CornerIndex card={card} size={size} />
        </div>

        {/* Iconic tilted leaf emblem center */}
        {card.value === 'wild4' ? (
          <div className="relative z-10 flex items-center justify-center">
            <WildDrawFourGraphic size={size} />
          </div>
        ) : card.value === 'wild' ? (
          <div className="relative z-10 flex items-center justify-center">
            <WildWheelGraphic size={size} />
          </div>
        ) : (
          <div
            className={`relative z-10 bg-white/95 shadow-inner flex items-center justify-center ${
              size === 'lg'
                ? 'w-[70%] h-[62%] rounded-tl-[22px] rounded-br-[22px] rounded-tr-[8px] rounded-bl-[8px]'
                : size === 'xs'
                  ? 'w-[70%] h-[60%] rounded-tl-[12px] rounded-br-[12px] rounded-tr-[5px] rounded-bl-[5px]'
                  : 'w-[70%] h-[62%] rounded-tl-[16px] rounded-br-[16px] rounded-tr-[6px] rounded-bl-[6px]'
            }`}
          >
            {card.value === 'skip' ? (
              <SkipIcon color={symbolHex} className={centerIconSize} />
            ) : card.value === 'reverse' ? (
              <ReverseIcon color={symbolHex} className={centerIconSize} />
            ) : card.value === 'draw2' ? (
              <DrawTwoCenterGraphic color={symbolHex} size={size} />
            ) : (
              <span
                dir="ltr"
                className={`font-display font-black leading-none tracking-tight ${centerTextSize} ${
                  card.value === '6' || card.value === '9'
                    ? 'underline decoration-[2.5px] underline-offset-3'
                    : ''
                }`}
                style={{ color: symbolHex }}
              >
                {card.value}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        disabled={disabled || !playable}
        onClick={onClick}
        aria-label={labelAr}
        title={labelAr}
        className="group relative bg-transparent border-0 p-0 focus:outline-none shrink-0"
      >
        {content}
      </button>
    );
  }

  return (
    <div aria-label={labelAr} className="inline-flex shrink-0">
      {content}
    </div>
  );
});

interface UnoCardBackProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const UnoCardBack = memo(function UnoCardBack({ size = 'md', className = '' }: UnoCardBackProps) {
  const dims =
    size === 'lg'
      ? 'w-[78px] h-[114px] sm:w-[94px] sm:h-[138px] p-[3.5px] sm:p-[4px] rounded-[13px] sm:rounded-[16px]'
      : size === 'md'
        ? 'w-[64px] h-[94px] sm:w-[80px] sm:h-[118px] p-[3px] sm:p-[3.5px] rounded-[12px] sm:rounded-[14px]'
        : size === 'sm'
          ? 'w-[28px] h-[42px] p-[1.5px] rounded-[6px]'
          : 'w-[20px] h-[30px] p-[1.5px] rounded-[4.5px]';

  const innerRadius =
    size === 'lg'
      ? 'rounded-[9.5px] sm:rounded-[12px]'
      : size === 'md'
        ? 'rounded-[9px] sm:rounded-[11px]'
        : size === 'sm'
          ? 'rounded-[4.5px]'
          : 'rounded-[3px]';

  const wordmarkClass =
    size === 'lg'
      ? 'text-[16px] sm:text-[19px]'
      : size === 'md'
        ? 'text-[13px] sm:text-[16px]'
        : size === 'sm'
          ? 'text-[6.5px]'
          : 'text-[4.8px]';

  const emblemClass =
    size === 'lg'
      ? 'w-[78%] h-[44%] rounded-tl-[20px] rounded-br-[20px] rounded-tr-[7px] rounded-bl-[7px]'
      : size === 'md'
        ? 'w-[78%] h-[44%] rounded-tl-[16px] rounded-br-[16px] rounded-tr-[6px] rounded-bl-[6px]'
        : size === 'sm'
          ? 'w-[82%] h-[48%] rounded-tl-[7px] rounded-br-[7px] rounded-tr-[3px] rounded-bl-[3px]'
          : 'w-[84%] h-[48%] rounded-tl-[5px] rounded-br-[5px] rounded-tr-[2px] rounded-bl-[2px]';

  return (
    <div
      aria-hidden="true"
      className={`select-none bg-white shadow-[0_5px_14px_rgba(0,0,0,0.48)] shrink-0 ${dims} ${className}`}
    >
      <div
        className={`relative w-full h-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#23273A] via-[#151824] to-[#0B0D14] ${innerRadius}`}
      >
        {(size === 'md' || size === 'lg') && (
          <div className="pointer-events-none absolute inset-[3.5px] rounded-[6.5px] border border-white/12" />
        )}

        <div
          className={`relative z-10 bg-gradient-to-br from-[#E12D39] via-[#C81E2B] to-[#98111C] border border-white/25 shadow-md flex items-center justify-center -rotate-12 ${emblemClass}`}
        >
          <span
            className={`font-display font-black text-white tracking-tight leading-none drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.5)] rotate-12 ${wordmarkClass}`}
          >
            لمتنا
          </span>
        </div>
      </div>
    </div>
  );
});
