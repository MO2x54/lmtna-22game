import { memo, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import {
  PLAYING_CARD_DIMENSIONS,
  StandardPlayingCard,
  type PlayingCardSize,
  type PlayingCardSuit,
} from './PlayingCardCenterArt';

export interface FannedPlayingCardItem {
  id: string;
  rank: string;
  suit: PlayingCardSuit;
  isShayeb?: boolean;
  isSelected?: boolean;
  isPlayable?: boolean;
  isPairable?: boolean;
  isDimmed?: boolean;
  badgeText?: string | null;
  badgeTone?: 'red' | 'emerald' | 'amber';
  draggable?: boolean;
  ariaLabel?: string;
}

interface PlayingCardFannedHandProps {
  cards: FannedPlayingCardItem[];
  disabled?: boolean;
  /** Keep hand super compact on mobile when viewport height is tight */
  compact?: boolean;
  /** Cards currently flying out of the hand (hidden cleanly without layout jump) */
  hiddenCardIds?: ReadonlySet<string>;
  /** Optional freshly drawn card ID to animate with a crisp pop-in */
  newlyDrawnCardId?: string | null;
  onCardClick?: (card: FannedPlayingCardItem) => void;
  onCardDragStart?: (
    card: FannedPlayingCardItem,
    e: DragEvent<HTMLButtonElement>,
  ) => void;
  onCardDragEnd?: () => void;
  onCardDragOver?: (
    card: FannedPlayingCardItem,
    e: DragEvent<HTMLButtonElement>,
  ) => void;
  onCardDrop?: (
    card: FannedPlayingCardItem,
    e: DragEvent<HTMLButtonElement>,
  ) => void;
}

interface FanArcRowProps {
  cards: FannedPlayingCardItem[];
  cardSize: PlayingCardSize;
  cardWidth: number;
  cardHeight: number;
  containerWidth: number;
  disabled: boolean;
  hiddenCardIds?: ReadonlySet<string>;
  newlyDrawnCardId?: string | null;
  onCardClick?: (card: FannedPlayingCardItem) => void;
  onCardDragStart?: (
    card: FannedPlayingCardItem,
    e: DragEvent<HTMLButtonElement>,
  ) => void;
  onCardDragEnd?: () => void;
  onCardDragOver?: (
    card: FannedPlayingCardItem,
    e: DragEvent<HTMLButtonElement>,
  ) => void;
  onCardDrop?: (
    card: FannedPlayingCardItem,
    e: DragEvent<HTMLButtonElement>,
  ) => void;
}

const PlayingCardArcRow = memo(function PlayingCardArcRow({
  cards,
  cardSize,
  cardWidth,
  cardHeight,
  containerWidth,
  disabled,
  hiddenCardIds,
  newlyDrawnCardId,
  onCardClick,
  onCardDragStart,
  onCardDragEnd,
  onCardDragOver,
  onCardDrop,
}: FanArcRowProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const count = cards.length;
  const cardsSignature = useMemo(() => cards.map((c) => c.id).join('|'), [cards]);

  useEffect(() => {
    setHoveredId(null);
  }, [cardsSignature, disabled]);

  const layout = useMemo(() => {
    const safeWidth = Math.max(250, containerWidth - 14);
    if (count <= 1) {
      return {
        step: 0,
        totalWidth: cardWidth,
        maxAngle: 0,
        maxDrop: 0,
      };
    }

    // Ideal step exposes ~60% of each card; tightens smoothly down to ~24px so top-left rank+suit corner always stays readable
    const idealStep = Math.round(cardWidth * 0.62);
    const fittedStep = (safeWidth - cardWidth) / (count - 1);
    const minStep = cardWidth <= 56 ? 22 : cardWidth <= 68 ? 25 : 30;
    const step = Math.max(minStep, Math.min(idealStep, fittedStep));
    const totalWidth = cardWidth + step * (count - 1);
    const isSmallCard = cardHeight <= 96;
    const maxAngle = Math.min(isSmallCard ? 14 : 17, Math.max(4, count * 1.85));
    const maxDrop = Math.min(
      isSmallCard ? 13 : 19,
      Math.max(2.5, count * (isSmallCard ? 1.45 : 1.85)),
    );

    return { step, totalWidth, maxAngle, maxDrop };
  }, [count, cardWidth, cardHeight, containerWidth]);

  const isCompactStage = cardHeight <= 96;
  const stageHeight = cardHeight + layout.maxDrop + (isCompactStage ? 18 : 24);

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
        const isHidden = Boolean(hiddenCardIds?.has(card.id));
        const isSelected = Boolean(card.isSelected);
        const canLift = !disabled && !card.isDimmed && !isHidden && Boolean(onCardClick);
        const isHovered = hoveredId === card.id && canLift;
        const isRaised = isSelected || isHovered;
        const isFresh = newlyDrawnCardId === card.id;

        const t = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1; // -1..+1
        const baseAngle = t * layout.maxAngle;
        const arcDropY = t * t * layout.maxDrop;
        // Keep newly drawn cards naturally seated in the fan (no stuck lift!)
        const liftY = isSelected
          ? isCompactStage
            ? -16
            : -22
          : isHovered
            ? isCompactStage
              ? -13
              : -18
            : card.isPlayable || card.isPairable
              ? isCompactStage
                ? -5
                : -7
              : 0;
        const leftPx = idx * layout.step;
        const zIndex = isSelected ? 70 : isHovered ? 60 : idx + 1;
        const effectiveAngle = isRaised ? baseAngle * 0.25 : baseAngle;
        const scale = isSelected ? 1.07 : isHovered ? 1.05 : 1;

        return (
          <div
            key={card.id}
            data-hand-card-id={card.id}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse' && canLift) {
                setHoveredId(card.id);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') {
                setHoveredId((prev) => (prev === card.id ? null : prev));
              }
            }}
            onPointerDown={() => {
              setHoveredId(null);
            }}
            className={`absolute left-0 ${
              isCompactStage ? 'top-3.5' : 'top-5'
            } flex leading-none transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
              isHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            style={{
              zIndex,
              transformOrigin: '50% 92%',
              transform: `translate3d(${leftPx}px, ${
                arcDropY + liftY
              }px, 0) rotate(${effectiveAngle}deg) scale(${isHidden ? 0.88 : scale})`,
            }}
          >
            <StandardPlayingCard
              rank={card.rank}
              suit={card.suit}
              size={cardSize}
              isShayeb={card.isShayeb}
              isSelected={card.isSelected}
              isPlayable={card.isPlayable}
              isPairable={card.isPairable}
              isNewlyDrawn={isFresh}
              isDimmed={card.isDimmed}
              badgeText={card.badgeText}
              badgeTone={card.badgeTone}
              disabled={disabled || card.isDimmed || isHidden}
              draggable={card.draggable && !isHidden}
              ariaLabel={card.ariaLabel}
              onClick={
                onCardClick
                  ? () => {
                      setHoveredId(null);
                      onCardClick(card);
                    }
                  : undefined
              }
              onDragStart={
                onCardDragStart ? (e) => onCardDragStart(card, e) : undefined
              }
              onDragEnd={onCardDragEnd}
              onDragOver={
                onCardDragOver ? (e) => onCardDragOver(card, e) : undefined
              }
              onDrop={onCardDrop ? (e) => onCardDrop(card, e) : undefined}
            />
          </div>
        );
      })}
    </div>
  );
});

/**
 * Smooth, UNO-inspired overlapping curved playing-card fan.
 * Adapts card size & overlap step via ResizeObserver so the entire hand fits
 * cleanly inside the screen with zero horizontal scroll and GPU-smooth card lift.
 */
export const PlayingCardFannedHand = memo(function PlayingCardFannedHand({
  cards,
  disabled = false,
  compact = false,
  hiddenCardIds,
  newlyDrawnCardId,
  onCardClick,
  onCardDragStart,
  onCardDragEnd,
  onCardDragOver,
  onCardDrop,
}: PlayingCardFannedHandProps) {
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
      const nextViewport =
        typeof window !== 'undefined' ? window.innerWidth : nextContainer;
      if (nextContainer > 0) {
        setMetrics((prev) =>
          prev.containerWidth === nextContainer &&
          prev.viewportWidth === nextViewport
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

  const { cardSize, cardWidth, cardHeight, rows } = useMemo(() => {
    const isMobile = viewportWidth < 640;
    let size: PlayingCardSize = isMobile
      ? compact && cards.length >= 10
        ? 'xs'
        : 'sm'
      : cards.length >= 12
        ? 'sm'
        : 'md';

    if (isMobile && cards.length >= 11) {
      size = 'xs';
    }

    const dims = PLAYING_CARD_DIMENSIONS[size];
    const minReadableStep = isMobile
      ? size === 'xs'
        ? 23
        : 26
      : size === 'sm'
        ? 29
        : 34;
    const maxSingleArcCards =
      Math.floor(Math.max(0, containerWidth - 14 - dims.width) / minReadableStep) +
      1;

    if (cards.length > Math.max(8, maxSingleArcCards)) {
      const splitAt = Math.ceil(cards.length / 2);
      return {
        cardSize: size,
        cardWidth: dims.width,
        cardHeight: dims.height,
        rows: [cards.slice(0, splitAt), cards.slice(splitAt)],
      };
    }

    return {
      cardSize: size,
      cardWidth: dims.width,
      cardHeight: dims.height,
      rows: [cards],
    };
  }, [cards, containerWidth, viewportWidth, compact]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-visible flex flex-col items-center justify-center"
    >
      {rows.map((rowCards, rowIdx) => (
        <div
          key={rowIdx}
          className={
            rowIdx > 0
              ? '-mt-9 sm:-mt-11 relative z-20'
              : 'relative z-10'
          }
        >
          <PlayingCardArcRow
            cards={rowCards}
            cardSize={cardSize}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            containerWidth={containerWidth}
            disabled={disabled}
            hiddenCardIds={hiddenCardIds}
            newlyDrawnCardId={newlyDrawnCardId}
            onCardClick={onCardClick}
            onCardDragStart={onCardDragStart}
            onCardDragEnd={onCardDragEnd}
            onCardDragOver={onCardDragOver}
            onCardDrop={onCardDrop}
          />
        </div>
      ))}
    </div>
  );
});
