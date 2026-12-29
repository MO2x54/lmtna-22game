import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AVATAR_CATEGORIES,
  getAvatarById,
  getAvatarsByCategory,
} from '../data/avatars';
import type { AvatarCategory } from '../types/game';

interface AvatarPickerProps {
  selectedAvatarId: string;
  onSelect: (avatarId: string) => void | Promise<void>;
  takenAvatarIds?: Set<string>;
  /** Lock clicking the currently selected avatar (useful in room/lobby pickers) */
  disableSelected?: boolean;
  /** Compact layout for smaller modals (e.g. Codenames settings) */
  compact?: boolean;
  gridClassName?: string;
  maxHeightClassName?: string;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  selectedAvatarId,
  onSelect,
  takenAvatarIds,
  disableSelected = false,
  compact = false,
  gridClassName,
  maxHeightClassName,
}) => {
  const selectedAvatar = getAvatarById(selectedAvatarId);
  const [activeCategory, setActiveCategory] = useState<AvatarCategory>(
    selectedAvatar.category === 'marvel' ? 'marvel' : 'default',
  );

  // Sync tab if selected avatar changes externally to Marvel
  useEffect(() => {
    if (selectedAvatar.category === 'marvel') {
      setActiveCategory('marvel');
    }
  }, [selectedAvatar.category]);

  const items = getAvatarsByCategory(activeCategory);
  const isMarvelTab = activeCategory === 'marvel';

  const resolvedGridClass =
    gridClassName ??
    (compact
      ? isMarvelTab
        ? 'grid-cols-5 sm:grid-cols-7 gap-1.5'
        : 'grid-cols-7 gap-1.5'
      : isMarvelTab
        ? 'grid-cols-4 sm:grid-cols-5 lg:grid-cols-5 xl:grid-cols-6 gap-2'
        : 'grid-cols-4 sm:grid-cols-7 lg:grid-cols-6 xl:grid-cols-7 gap-2');

  const resolvedMaxH =
    maxHeightClassName ??
    (compact ? 'max-h-[190px]' : 'max-h-[285px] sm:max-h-[315px]');

  return (
    <div className="space-y-2.5">
      {/* Category Switcher (isolated Default vs Marvel tabs) */}
      <div
        role="tablist"
        aria-label="تصنيفات الشخصيات"
        className="inline-flex items-center gap-1 rounded-xl bg-[#0F1726] border border-white/[0.08] p-1"
      >
        {AVATAR_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          const count = getAvatarsByCategory(cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                active
                  ? cat.id === 'marvel'
                    ? 'bg-[#B91C1C] text-white shadow-sm'
                    : 'bg-[#222836] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              <span dir={cat.id === 'marvel' ? 'ltr' : 'rtl'}>{cat.label}</span>
              <span
                className={`text-[10px] font-black tabular-nums px-1.5 py-0.5 rounded-md leading-none ${
                  active
                    ? 'bg-black/25 text-white/95'
                    : 'bg-white/[0.06] text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Avatar Grid */}
      <div
        className={`grid ${resolvedGridClass} ${resolvedMaxH} overflow-y-auto overscroll-contain p-0.5`}
        role="radiogroup"
        aria-label={isMarvelTab ? 'Marvel avatars' : 'اختيار الأفاتار'}
      >
        {items.map((avatar) => {
          const isSelected = avatar.id === selectedAvatarId;
          const taken = Boolean(takenAvatarIds?.has(avatar.id)) && !isSelected;
          const isDisabled = taken || (disableSelected && isSelected);
          const isMarvelItem = avatar.category === 'marvel';

          if (compact) {
            return (
              <button
                key={avatar.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isDisabled}
                title={taken ? `${avatar.label} — مستخدمة من لاعب آخر` : avatar.label}
                aria-label={avatar.label}
                onClick={() => {
                  if (isDisabled) return;
                  void onSelect(avatar.id);
                }}
                className={`relative aspect-square rounded-xl flex items-center justify-center ${
                  avatar.imageFit === 'cover' ? 'p-0' : 'p-1'
                } border transition-all overflow-hidden ${
                  isSelected
                    ? 'bg-amber-400/20 border-amber-400 scale-105 cursor-default'
                    : taken
                      ? 'bg-white/[0.02] border-white/[0.04] opacity-30 grayscale cursor-not-allowed'
                      : 'bg-[#121D2F] border-white/[0.08] hover:border-white/30 cursor-pointer'
                }`}
              >
                {avatar.imageUrl ? (
                  <img
                    src={avatar.imageUrl}
                    alt={avatar.label}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${
                      avatar.imageFit === 'cover' ? 'object-cover' : 'object-contain'
                    } select-none pointer-events-none`}
                  />
                ) : (
                  <span className="text-lg leading-none" aria-hidden="true">
                    {avatar.emoji}
                  </span>
                )}
              </button>
            );
          }

          return (
            <motion.button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={isDisabled}
              title={taken ? `${avatar.label} — مختارة للاعب آخر` : avatar.label}
              aria-label={taken ? `${avatar.label} مختارة للاعب آخر` : avatar.label}
              whileTap={isDisabled ? undefined : { scale: 0.93 }}
              onClick={() => {
                if (isDisabled) return;
                void onSelect(avatar.id);
              }}
              className={`relative ${
                isMarvelItem ? 'min-h-[76px] py-1.5 px-1' : 'min-h-[58px] py-1.5 px-1'
              } rounded-2xl flex flex-col items-center justify-center gap-1 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82] ${
                isSelected
                  ? 'bg-[#B83842]/18 border-2 border-[#C9444F] scale-[1.02]'
                  : taken
                    ? 'bg-[#141A26]/65 border border-white/[0.04] opacity-35 grayscale cursor-not-allowed'
                    : isMarvelItem
                      ? 'bg-[#0E192B] border border-white/[0.08] hover:border-[#E5C88B]/45 hover:bg-[#15243D] cursor-pointer'
                      : 'bg-[#16191F] border border-white/[0.07] hover:border-white/[0.16] hover:bg-[#222630] cursor-pointer'
              }`}
            >
              {avatar.imageUrl ? (
                <span
                  className={`${
                    isMarvelItem
                      ? 'w-11 h-11 rounded-xl p-0.5'
                      : avatar.imageFit === 'cover'
                        ? 'w-9 h-9 rounded-xl p-0'
                        : 'w-9 h-9 rounded-xl p-0.5'
                  } ${avatar.bgClass} border border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden`}
                >
                  <img
                    src={avatar.imageUrl}
                    alt={avatar.label}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${
                      avatar.imageFit === 'cover' ? 'object-cover' : 'object-contain'
                    } select-none pointer-events-none`}
                  />
                </span>
              ) : (
                <span className="text-2xl leading-none" aria-hidden="true">
                  {avatar.emoji}
                </span>
              )}
              <span
                dir={isMarvelItem ? 'ltr' : undefined}
                className="text-[10px] font-semibold text-[#C8D0DD] leading-tight truncate max-w-full px-0.5"
              >
                {avatar.label}
              </span>
              {taken && (
                <span className="absolute top-0.5 left-1 text-[8px] font-bold text-[#E07A82]">
                  محجوز
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default AvatarPicker;
