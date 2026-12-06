import type { AvatarOption } from '../types/game';

export const AVATARS: AvatarOption[] = [
  { id: 'fox', emoji: '🦊', label: 'ثعلب ذكي', bgClass: 'bg-amber-500/20' },
  { id: 'lion', emoji: '🦁', label: 'أسد اللمّة', bgClass: 'bg-orange-500/20' },
  { id: 'owl', emoji: '🦉', label: 'سهران', bgClass: 'bg-indigo-500/20' },
  { id: 'cat', emoji: '🐱', label: 'قط رايق', bgClass: 'bg-rose-500/20' },
  { id: 'panda', emoji: '🐼', label: 'باندا', bgClass: 'bg-emerald-500/20' },
  { id: 'octo', emoji: '🐙', label: 'أخطبوط', bgClass: 'bg-sky-500/20' },
  { id: 'frog', emoji: '🐸', label: 'فرفوش', bgClass: 'bg-teal-500/20' },
  { id: 'monkey', emoji: '🐵', label: 'مشاكس', bgClass: 'bg-yellow-500/20' },
  { id: 'penguin', emoji: '🐧', label: 'بطريق', bgClass: 'bg-cyan-500/20' },
  { id: 'unicorn', emoji: '🦄', label: 'خيالي', bgClass: 'bg-fuchsia-500/20' },
  { id: 'bear', emoji: '🐻', label: 'دبدوب', bgClass: 'bg-amber-700/25' },
  { id: 'dragon', emoji: '🐲', label: 'تنين', bgClass: 'bg-red-500/20' },
];

export const DEMO_ARABIC_NAMES = [
  'أحمد',
  'سارة',
  'يوسف',
  'نور',
  'كريم',
  'مريم',
  'عمر',
  'ليلى',
  'طارق',
  'هنا',
];

export function getAvatarById(avatarId: string): AvatarOption {
  return AVATARS.find((item) => item.id === avatarId) ?? AVATARS[0];
}
