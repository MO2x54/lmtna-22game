import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { UnoCard } from '../../types/game';
import { UnoCardFace, type UnoCardSize } from './UnoCard';

export interface UnoCardOriginInfo {
  element: HTMLElement | null;
  angle: number;
}

interface UnoFannedHandProps {
  cards: UnoCard[];
  playableIds: Set<string>;
  pendingDrawnCardId: string | null;
  hiddenCardIds?: Set<string>;
  arrivingCardIds?: Set<string>;
  isMyTurn: boolean;
  disabled: boolean;
  onCardClick: (card: UnoCard, origin?: UnoCardOriginInfo) => void;
}

interface ArcRowProps {
  cards: UnoCard[];
  cardSize: UnoCardSize;
  cardWidth: number;
  cardHeight: number;
  containerWidth: number;
  playableIds: Set<string>;
  pendingDrawnCardId: string | null;
  hiddenCardIds?: Set<string>;
  arrivingCardIds?: Set<string>;
  isMyTurn: boolean;
  disabled: boolean;
  onCardClick: (card: UnoCard, origin?: UnoCardOriginInfo) => void;
}

const FannedArcRow = memo(function FannedArcRow({
  cards,
  cardSize,
  cardWidth,
  cardHeight,
  containerWidth,
  playableIds,
  pendingDrawnCardId,
  hiddenCardIds,
  arrivingCardIds,
  isMyTurn,
  disabled,
  onCardClick,
}: ArcRowProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const cardSlotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const count = cards.length;

  useEffect(() => {
    if (hoveredId && !cards.some((c) => c.id === hoveredId)) {
      setHoveredId(null);
    }
  }, [cards, hoveredId]);

  const layout = useMemo(() => {
    const safeWidth = Math.max(260, containerWidth - 16);
    if (count <= 1) {
      return {
        step: 0,
        totalWidth: cardWidth,
        maxAngle: 0,
        maxDrop: 0,
      };
    }

    // Ideal step shows ~68% of each card; automatically tightens smoothly to fit container without any horizontal scroll
    const idealStep = Math.round(cardWidth * 0.68);
    const fittedStep = (safeWidth - cardWidth) / (count - 1);
    const step = Math.max(21, Math.min(idealStep, fittedStep));
    const totalWidth = cardWidth + step * (count - 1);
    const isSmallCard = cardHeight <= 92;
    const maxAngle = Math.min(isSmallCard ? 15 : 18, Math.max(4, count * 1.75));
    const maxDrop = Math.min(
      isSmallCard ? 15 : 22,
      Math.max(3, count * (isSmallCard ? 1.5 : 2.0)),
    );

    return { step, totalWidth, maxAngle, maxDrop };
  }, [count, cardWidth, cardHeight, containerWidth]);

  const isCompactStage = cardHeight <= 92;
  const stageHeight = cardHeight + layout.maxDrop + (isCompactStage ? 14 : 22);

  return (
    <div
      dir="ltr"
      className="relative mx-auto select-none"
      style={{
        width: `${layout.totalWidth}px`,
        height: `${stageHeight}px`,
      }}
    >
      {cards.map((card, idx) => {
        const isHiddenInFlight = Boolean(hiddenCardIds?.has(card.id));
        const isArriving = Boolean(arrivingCardIds?.has(card.id));
        const isPlayable = playableIds.has(card.id);
        const isDrawnPending = card.id === pendingDrawnCardId;
        const shouldDim = isMyTurn && !isPlayable;
        const isHovered = hoveredId === card.id && isPlayable && !disabled && !isHiddenInFlight;

        const t = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1; // -1..+1
        const angle = t * layout.maxAngle;
        const arcDropY = t * t * layout.maxDrop;
        const playableLiftY = isHovered
          ? isCompactStage
            ? -14
            : -20
          : isDrawnPending
            ? -11
            : isPlayable
              ? isCompactStage
                ? -7
                : -9
              : 0;
        const arriveOffsetY = isArriving ? -16 : 0;
        const leftPx = idx * layout.step;
        const zIndex = isHovered ? 60 : isDrawnPending ? 45 : idx + 1;

        return (
          <div
            key={card.id}
            ref={(el) => {
              cardSlotRefs.current[card.id] = el;
            }}
            onMouseEnter={() => setHoveredId(card.id)}
            onMouseLeave={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
            onFocus={() => setHoveredId(card.id)}
            onBlur={() => setHoveredId((prev) => (prev === card.id ? null : prev))}
            className={`absolute left-0 ${isCompactStage ? 'top-2.5' : 'top-3.5'} transition-transform duration-200 ease-out will-change-transform ${
              isHiddenInFlight ? 'invisible pointer-events-none' : ''
            }`}
            style={{
              zIndex,
              transformOrigin: '50% 90%',
              transform: `translate3d(${leftPx}px, ${
                arcDropY + playableLiftY + arriveOffsetY
              }px, 0) rotate(${isHovered ? angle * 0.35 : angle}deg) scale(${
                isHovered ? 1.06 : isArriving ? 1.04 : 1
              })`,
            }}
          >
            {isDrawnPending && !isHiddenInFlight && (
              <span
                dir="rtl"
                className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap px-1.5 py-0.5 rounded bg-amber-400 text-[#0B0C10] font-display font-black text-[9px] shadow"
              >
                مسحوب
              </span>
            )}
            <UnoCardFace
              card={card}
              size={cardSize}
              playable={isPlayable}
              dimmed={shouldDim}
              highlighted={isDrawnPending}
              disabled={!isMyTurn || disabled || isHiddenInFlight}
              disableHoverLift
              onClick={() =>
                onCardClick(card, {
                  element: cardSlotRefs.current[card.id] ?? null,
                  angle: isHovered ? angle * 0.35 : angle,
                })
              }
            />
          </div>
        );
      })}
    </div>
  );
});

export const UnoFannedHand = memo(function UnoFannedHand({
  cards,
  playableIds,
  pendingDrawnCardId,
  hiddenCardIds,
  arrivingCardIds,
  isMyTurn,
  disabled,
  onCardClick,
}: UnoFannedHandProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState(() => ({
    containerWidth: 360,
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 390,
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const nextContainer = Math.floor(el.clientWidth);
      const nextViewport = typeof window !== 'undefined' ? window.innerWidth : nextContainer;
      if (nextContainer > 0) {
        setMetrics((prev) =>
          prev.containerWidth === nextContainer && prev.viewportWidth === nextViewport
            ? prev
            : { containerWidth: nextContainer, viewportWidth: nextViewport },
        );
      }
    };
    update();
    window.addEventListener('resize', update);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(el);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', update);
      };
    }
    return () => window.removeEventListener('resize', update);
  }, []);

  const { containerWidth, viewportWidth } = metrics;

  // Determine optimal card size matching UnoCardFace's exact Tailwind sm (640px) & md (768px) breakpoints
  const { cardSize, cardWidth, cardHeight, rows } = useMemo(() => {
    const isMobile = viewportWidth < 640;
    const isTablet = viewportWidth >= 640 && viewportWidth < 768;

    // On mobile use crisp compact `sm` cards (56x84) so the entire UNO table fits inside 100dvh with zero scroll
    let size: UnoCardSize = isMobile ? 'sm' : 'md';
    let w = isMobile ? 56 : isTablet ? 76 : 84;
    let h = isMobile ? 84 : isTablet ? 112 : 124;

    if (cards.length >= 11 && isMobile) {
      size = 'xs';
      w = 50;
      h = 74;
    } else if (cards.length >= 13 && !isMobile) {
      size = 'sm';
      w = isTablet ? 70 : 76;
      h = isTablet ? 104 : 112;
    }

    const minReadableStep = isMobile ? 23 : 30;
    const maxSingleArcCards =
      Math.floor(Math.max(0, containerWidth - 16 - w) / minReadableStep) + 1;

    if (cards.length > Math.max(9, maxSingleArcCards)) {
      const splitAt = Math.ceil(cards.length / 2);
      return {
        cardSize: size,
        cardWidth: w,
        cardHeight: h,
        rows: [cards.slice(0, splitAt), cards.slice(splitAt)],
      };
    }

    return {
      cardSize: size,
      cardWidth: w,
      cardHeight: h,
      rows: [cards],
    };
  }, [cards, containerWidth, viewportWidth]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-visible flex flex-col items-center justify-center"
    >
      {rows.map((rowCards, rowIdx) => (
        <div
          key={rowIdx}
          className={rowIdx > 0 ? '-mt-9 sm:-mt-10 relative z-20' : 'relative z-10'}
        >
          <FannedArcRow
            cards={rowCards}
            cardSize={cardSize}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            containerWidth={containerWidth}
            playableIds={playableIds}
            pendingDrawnCardId={pendingDrawnCardId}
            hiddenCardIds={hiddenCardIds}
            arrivingCardIds={arrivingCardIds}
            isMyTurn={isMyTurn}
            disabled={disabled}
            onCardClick={onCardClick}
          />
        </div>
      ))}
    </div>
  );
});
