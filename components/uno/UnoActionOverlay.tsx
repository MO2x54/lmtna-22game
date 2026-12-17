import { memo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { UnoColor, UnoLastAction } from '../../types/game';
import { UNO_COLOR_LABELS_AR } from '../../lib/unoEngine';
import { UNO_COLOR_VISUALS } from './UnoCard';

export type AnimatedUnoActionType =
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4'
  | 'uno'
  | 'uno-penalty';

export function isAnimatedUnoAction(
  action: UnoLastAction | null | undefined,
): action is UnoLastAction & { type: AnimatedUnoActionType } {
  if (!action) return false;
  return (
    action.type === 'skip' ||
    action.type === 'reverse' ||
    action.type === 'draw2' ||
    action.type === 'wild' ||
    action.type === 'wild4' ||
    action.type === 'uno' ||
    action.type === 'uno-penalty'
  );
}

interface UnoActionOverlayProps {
  action: (UnoLastAction & { type: AnimatedUnoActionType }) | null;
  activeColor: UnoColor;
}

export const UnoActionOverlay = memo(function UnoActionOverlay({ action, activeColor }: UnoActionOverlayProps) {
  const effectiveColor: UnoColor =
    action?.chosenColor ??
    (action?.card?.color && action.card.color !== 'wild'
      ? action.card.color
      : activeColor);
  const visual = UNO_COLOR_VISUALS[effectiveColor] ?? UNO_COLOR_VISUALS.red;

  return (
    <AnimatePresence>
      {action && (
        <motion.div
          key={action.id}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center will-change-transform"
        >
          {/* Expanding color shockwave halo */}
          <motion.div
            initial={{ scale: 0.45, opacity: 0.8 }}
            animate={{ scale: 1.32, opacity: 0 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-20 h-20 sm:w-28 sm:h-28 rounded-full border-[4px]"
            style={{
              borderColor: visual.hex,
              boxShadow: `0 0 28px ${visual.hex}`,
            }}
          />

          {/* SKIP (Ø) — Glossy 3D Prohibition Symbol Pop & Pulse */}
          {action.type === 'skip' && (
            <motion.div
              initial={{ scale: 0.35, rotate: -28, opacity: 0 }}
              animate={{
                scale: [0.35, 1.15, 1.0, 1.05],
                rotate: [-28, 8, 0, 0],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 0.98, times: [0, 0.28, 0.72, 1], ease: 'easeOut' }}
              className="flex flex-col items-center gap-1"
            >
              <svg
                viewBox="0 0 100 100"
                className="w-16 h-16 sm:w-22 sm:h-22 drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]"
              >
                <defs>
                  <linearGradient id={`skip-gloss-${action.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
                    <stop offset="35%" stopColor={visual.hex} stopOpacity="1" />
                    <stop offset="100%" stopColor={visual.symbolColor} stopOpacity="1" />
                  </linearGradient>
                </defs>
                <circle
                  cx="50"
                  cy="50"
                  r="34"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="17"
                />
                <line
                  x1="27"
                  y1="73"
                  x2="73"
                  y2="27"
                  stroke="#FFFFFF"
                  strokeWidth="17"
                  strokeLinecap="round"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="34"
                  fill="none"
                  stroke={`url(#skip-gloss-${action.id})`}
                  strokeWidth="12"
                />
                <line
                  x1="27"
                  y1="73"
                  x2="73"
                  y2="27"
                  stroke={`url(#skip-gloss-${action.id})`}
                  strokeWidth="12"
                  strokeLinecap="round"
                />
              </svg>
              <span className="px-2 py-0.5 rounded-lg bg-black/85 border border-white/25 text-white font-display font-black text-[10.5px] sm:text-xs shadow-lg">
                منع الدور!
              </span>
            </motion.div>
          )}

          {/* REVERSE — Crisp 180° Dual-Arrow Flip & Swirl */}
          {action.type === 'reverse' && (
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{
                scale: [0.4, 1.15, 1.0, 1.04],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 0.98, times: [0, 0.32, 0.74, 1], ease: 'easeOut' }}
              className="flex flex-col items-center gap-1"
            >
              <motion.svg
                initial={{ rotate: 0 }}
                animate={{ rotate: [0, 196, 180, 180] }}
                transition={{ duration: 0.98, times: [0, 0.36, 0.74, 1], ease: 'easeOut' }}
                viewBox="0 0 100 100"
                className="w-16 h-16 sm:w-22 sm:h-22 drop-shadow-[0_10px_22px_rgba(0,0,0,0.75)]"
                fill="none"
              >
                {/* White outer stroke */}
                <path
                  d="M24 44C24 28 36 18 54 18H67"
                  stroke="#FFFFFF"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path d="M58 6L79 18L58 30Z" fill="#FFFFFF" />
                <path
                  d="M76 56C76 72 64 82 46 82H33"
                  stroke="#FFFFFF"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path d="M42 70L21 82L42 94Z" fill="#FFFFFF" />
                {/* Colored inner arrows */}
                <path
                  d="M24 44C24 28 36 18 54 18H67"
                  stroke={visual.hex}
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path d="M60 10L75 18L60 26Z" fill={visual.hex} />
                <path
                  d="M76 56C76 72 64 82 46 82H33"
                  stroke={visual.hex}
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path d="M40 74L25 82L40 90Z" fill={visual.hex} />
              </motion.svg>
              <span className="px-2 py-0.5 rounded-lg bg-black/85 border border-white/25 text-white font-display font-black text-[10.5px] sm:text-xs shadow-lg">
                عكس الاتجاه!
              </span>
            </motion.div>
          )}

          {/* DRAW TWO (+2) — Twin Fanned Cards Thrust + Glowing +2/+X Badge */}
          {action.type === 'draw2' && (
            <motion.div
              initial={{ scale: 0.45, y: 18, opacity: 0 }}
              animate={{
                scale: [0.45, 1.18, 1.0, 1.06],
                y: [18, -6, 0, -10],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 1.08, times: [0, 0.3, 0.74, 1], ease: 'easeOut' }}
              className="flex flex-col items-center gap-1"
            >
              <div dir="ltr" className="relative flex items-center justify-center h-20 w-28">
                <motion.div
                  initial={{ x: 10, rotate: 0 }}
                  animate={{ x: -16, rotate: -18 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute w-11 h-16 rounded-xl border-[3px] border-white shadow-xl"
                  style={{ backgroundColor: visual.hex }}
                />
                <motion.div
                  initial={{ x: -10, rotate: 0 }}
                  animate={{ x: 16, rotate: 16 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute w-11 h-16 rounded-xl border-[3px] border-white shadow-xl"
                  style={{ backgroundColor: visual.hex }}
                />
                <span
                  className="relative z-10 font-display font-black text-4xl sm:text-5xl text-white tracking-tighter"
                  style={{
                    textShadow: `0 3px 0 ${visual.symbolColor}, 0 8px 18px rgba(0,0,0,0.85)`,
                  }}
                >
                  +{action.count ?? 2}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-xl bg-black/80 border border-white/25 text-white font-display font-black text-xs shadow-lg">
                سحب +{action.count ?? 2}!
              </span>
            </motion.div>
          )}

          {/* WILD — Color Wheel Burst Morphing into Chosen Color Glow */}
          {action.type === 'wild' && (
            <motion.div
              initial={{ scale: 0.35, rotate: -90, opacity: 0 }}
              animate={{
                scale: [0.35, 1.2, 1.0, 1.1],
                rotate: [-90, 15, 0, 15],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 1.05, times: [0, 0.32, 0.74, 1], ease: 'easeOut' }}
              className="flex flex-col items-center gap-1.5"
            >
              <div
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1.5 shadow-2xl border-[3px] border-white flex items-center justify-center"
                style={{
                  background: `radial-gradient(circle at 32% 30%, #FFFFFF 0%, ${visual.hex} 38%, ${visual.symbolColor} 100%)`,
                  boxShadow: `0 0 38px ${visual.hex}`,
                }}
              >
                <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 drop-shadow">
                  <path d="M32 32 L32 4 A28 28 0 0 1 60 32 Z" fill="#F5B700" />
                  <path d="M32 32 L60 32 A28 28 0 0 1 32 60 Z" fill="#22B14C" />
                  <path d="M32 32 L32 60 A28 28 0 0 1 4 32 Z" fill="#1B75E5" />
                  <path d="M32 32 L4 32 A28 28 0 0 1 32 4 Z" fill="#E5252A" />
                  <circle cx="32" cy="32" r="28" fill="none" stroke="#FFFFFF" strokeWidth="4" />
                  <circle cx="32" cy="32" r="11" fill={visual.hex} stroke="#FFFFFF" strokeWidth="3" />
                </svg>
              </div>
              <span
                className="px-3 py-0.5 rounded-xl border-2 border-white text-white font-display font-black text-xs shadow-xl"
                style={{ backgroundColor: visual.hex }}
              >
                اللون: {UNO_COLOR_LABELS_AR[effectiveColor]}
              </span>
            </motion.div>
          )}

          {/* WILD DRAW FOUR (+4) — 4-Color Fanned Card Explosion + Chosen Color Glow */}
          {action.type === 'wild4' && (
            <motion.div
              initial={{ scale: 0.38, y: 16, opacity: 0 }}
              animate={{
                scale: [0.38, 1.22, 1.02, 1.1],
                y: [16, -6, 0, -10],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 1.12, times: [0, 0.3, 0.74, 1], ease: 'easeOut' }}
              className="flex flex-col items-center gap-1.5"
            >
              <div dir="ltr" className="relative flex items-center justify-center h-20 w-32">
                {[
                  { bg: '#E5252A', x: -28, rot: -26, y: 4 },
                  { bg: '#F5B700', x: -10, rot: -9, y: -5 },
                  { bg: '#22B14C', x: 10, rot: 9, y: -5 },
                  { bg: '#1B75E5', x: 28, rot: 26, y: 4 },
                ].map((c, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ x: 0, y: 6, rotate: 0 }}
                    animate={{ x: c.x, y: c.y, rotate: c.rot }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute w-10 h-14 rounded-lg border-[2.5px] border-white shadow-xl"
                    style={{ backgroundColor: c.bg }}
                  />
                ))}
                <span
                  className="relative z-10 font-display font-black text-4xl sm:text-5xl text-white tracking-tighter"
                  style={{
                    textShadow: `0 3px 0 #0B0D14, 0 0 22px ${visual.hex}, 0 8px 18px rgba(0,0,0,0.9)`,
                  }}
                >
                  +{action.count ?? 4}
                </span>
              </div>
              <span
                className="px-3 py-0.5 rounded-xl border-2 border-white text-white font-display font-black text-xs shadow-xl"
                style={{ backgroundColor: visual.hex }}
              >
                سحب +{action.count ?? 4} · {UNO_COLOR_LABELS_AR[effectiveColor]}
              </span>
            </motion.div>
          )}

          {/* UNO! Shout or UNO Catch Penalty */}
          {(action.type === 'uno' || action.type === 'uno-penalty') && (
            <motion.div
              initial={{ scale: 0.4, rotate: -8, opacity: 0 }}
              animate={{
                scale: [0.4, 1.24, 1.0, 1.08],
                rotate: [-8, 5, -2, 0],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 1.05, times: [0, 0.28, 0.72, 1], ease: 'easeOut' }}
              className="px-5 py-2 rounded-2xl bg-gradient-to-l from-[#C9444F] via-[#B83842] to-[#F59E0B] border-2 border-amber-200 shadow-2xl"
            >
              <span className="font-display font-black text-2xl sm:text-3xl text-white tracking-wide drop-shadow">
                {action.type === 'uno' ? 'أونو!' : 'كشف +2!'}
              </span>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
});
