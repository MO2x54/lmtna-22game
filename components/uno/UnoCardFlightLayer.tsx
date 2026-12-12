import { AnimatePresence, motion } from 'motion/react';
import type { UnoCard, UnoColor } from '../../types/game';
import { UnoCardBack, UnoCardFace } from './UnoCard';

export interface UnoCardFlight {
  id: string;
  kind: 'play' | 'draw';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  card?: UnoCard | null;
  activeColor?: UnoColor;
  cardCount?: number;
  badgeText?: string | null;
  delayMs?: number;
  fromRotate?: number;
  toRotate?: number;
}

interface UnoCardFlightLayerProps {
  flights: UnoCardFlight[];
}

export function UnoCardFlightLayer({ flights }: UnoCardFlightLayerProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      <AnimatePresence>
        {flights.map((flight) => {
          const baseDelaySec = (flight.delayMs ?? 0) / 1000;

          if (flight.kind === 'play' && flight.card) {
            const midX = (flight.fromX + flight.toX) / 2;
            const midY = Math.min(flight.fromY, flight.toY) - 24;

            return (
              <motion.div
                key={flight.id}
                initial={{
                  x: flight.fromX,
                  y: flight.fromY,
                  scale: 0.62,
                  rotate: flight.fromRotate ?? -16,
                  opacity: 0.9,
                }}
                animate={{
                  x: [flight.fromX, midX, flight.toX],
                  y: [flight.fromY, midY, flight.toY],
                  scale: [0.62, 1.06, 1],
                  rotate: [flight.fromRotate ?? -16, 4, flight.toRotate ?? -3],
                  opacity: [0.92, 1, 0],
                }}
                exit={{ opacity: 0 }}
                transition={{
                  delay: baseDelaySec,
                  duration: 0.42,
                  times: [0, 0.62, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
              >
                <UnoCardFace
                  card={flight.card}
                  size="md"
                  activeColor={flight.activeColor}
                  className="shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
                />
              </motion.div>
            );
          }

          // Draw / Forced Penalty: fan 1..5 "لمتنا" card backs flying from draw pile to target player's seat
          const visualCount = Math.min(5, Math.max(1, flight.cardCount ?? 1));
          const midX = (flight.fromX + flight.toX) / 2;
          const midY = (flight.fromY + flight.toY) / 2 - 22;

          return (
            <div key={flight.id} className="absolute inset-0">
              {Array.from({ length: visualCount }).map((_, idx) => {
                const spread = (idx - (visualCount - 1) / 2) * 8;
                const cardDelay = baseDelaySec + idx * 0.055;
                return (
                  <motion.div
                    key={`${flight.id}-c-${idx}`}
                    initial={{
                      x: flight.fromX,
                      y: flight.fromY,
                      scale: 0.88,
                      rotate: 0,
                      opacity: 0,
                    }}
                    animate={{
                      x: [flight.fromX, midX + spread, flight.toX + spread * 0.6],
                      y: [flight.fromY, midY + Math.abs(spread) * 0.3, flight.toY],
                      scale: [0.88, 1.0, 0.52],
                      rotate: [0, spread * 1.4, spread * 2],
                      opacity: [0, 1, 1, 0],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{
                      delay: cardDelay,
                      duration: 0.46,
                      times: [0, 0.18, 0.82, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
                  >
                    <UnoCardBack
                      size="md"
                      className="shadow-[0_10px_22px_rgba(0,0,0,0.6)]"
                    />
                  </motion.div>
                );
              })}

              {flight.badgeText && (
                <motion.div
                  initial={{
                    x: flight.fromX,
                    y: flight.fromY - 12,
                    scale: 0.65,
                    opacity: 0,
                  }}
                  animate={{
                    x: [flight.fromX, midX, flight.toX],
                    y: [flight.fromY - 12, midY - 26, flight.toY - 18],
                    scale: [0.65, 1.12, 0.92],
                    opacity: [0, 1, 1, 0],
                  }}
                  transition={{
                    delay: baseDelaySec + 0.04,
                    duration: 0.62,
                    times: [0, 0.25, 0.78, 1],
                    ease: 'easeOut',
                  }}
                  className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-xl bg-[#C81E2B] border border-amber-200/80 text-white font-display font-black text-xs shadow-xl whitespace-nowrap"
                >
                  {flight.badgeText}
                </motion.div>
              )}
            </div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
