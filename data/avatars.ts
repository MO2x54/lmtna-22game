import { createElement } from 'react';
import type { AvatarCategory, AvatarOption, Player } from '../types/game';

function createAvatarImage(
  src: string,
  alt: string,
  fit: 'contain' | 'cover' = 'contain',
) {
  return createElement('img', {
    src,
    alt,
    draggable: false,
    decoding: 'async',
    className:
      fit === 'cover'
        ? 'inline-block w-[1.45em] h-[1.45em] max-w-full max-h-full rounded-full object-cover align-middle shrink-0 select-none pointer-events-none'
        : 'inline-block w-[1.45em] h-[1.45em] max-w-full max-h-full object-contain align-middle shrink-0 select-none pointer-events-none',
  });
}

function createMarvelAvatar(
  id: string,
  label: string,
  bgClass: string,
): AvatarOption {
  const imageUrl = `/assets/avatars/marvel/${id}.png`;
  return {
    id,
    imageUrl,
    emoji: createAvatarImage(imageUrl, label),
    label,
    bgClass,
    category: 'marvel',
  };
}

export const AVATAR_CATEGORIES: Array<{
  id: AvatarCategory;
  label: string;
}> = [
  { id: 'default', label: 'الأساسية' },
  { id: 'marvel', label: 'Marvel' },
];

export const DEFAULT_AVATARS: AvatarOption[] = [
  { id: 'fox', emoji: '🦊', label: 'ثعلب ذكي', bgClass: 'bg-amber-500/20', category: 'default' },
  { id: 'lion', emoji: '🦁', label: 'أسد اللمّة', bgClass: 'bg-orange-500/20', category: 'default' },
  { id: 'owl', emoji: '🦉', label: 'سهران', bgClass: 'bg-indigo-500/20', category: 'default' },
  { id: 'cat', emoji: '🐱', label: 'قط رايق', bgClass: 'bg-rose-500/20', category: 'default' },
  { id: 'panda', emoji: '🐼', label: 'باندا', bgClass: 'bg-emerald-500/20', category: 'default' },
  { id: 'octo', emoji: '🐙', label: 'أخطبوط', bgClass: 'bg-sky-500/20', category: 'default' },
  { id: 'frog', emoji: '🐸', label: 'فرفوش', bgClass: 'bg-teal-500/20', category: 'default' },
  { id: 'monkey', emoji: '🐵', label: 'مشاكس', bgClass: 'bg-yellow-500/20', category: 'default' },
  { id: 'penguin', emoji: '🐧', label: 'بطريق', bgClass: 'bg-cyan-500/20', category: 'default' },
  { id: 'unicorn', emoji: '🦄', label: 'خيالي', bgClass: 'bg-fuchsia-500/20', category: 'default' },
  { id: 'bear', emoji: '🐻', label: 'دبدوب', bgClass: 'bg-amber-700/25', category: 'default' },
  { id: 'dragon', emoji: '🐲', label: 'تنين', bgClass: 'bg-red-500/20', category: 'default' },
  { id: 'wolf', emoji: '🐺', label: 'ذئب الليل', bgClass: 'bg-slate-500/25', category: 'default' },
  { id: 'tiger', emoji: '🐯', label: 'نمر جريء', bgClass: 'bg-orange-600/20', category: 'default' },
  { id: 'rabbit', emoji: '🐰', label: 'أرنب سريع', bgClass: 'bg-pink-500/20', category: 'default' },
  { id: 'koala', emoji: '🐨', label: 'كوالا هادئ', bgClass: 'bg-zinc-500/25', category: 'default' },
  { id: 'dolphin', emoji: '🐬', label: 'دولفين', bgClass: 'bg-sky-600/20', category: 'default' },
  { id: 'shark', emoji: '🦈', label: 'قرش البحر', bgClass: 'bg-blue-500/20', category: 'default' },
  { id: 'bee', emoji: '🐝', label: 'نحلة نشيطة', bgClass: 'bg-yellow-400/20', category: 'default' },
  { id: 'butterfly', emoji: '🦋', label: 'فراشة', bgClass: 'bg-violet-500/20', category: 'default' },
  { id: 'dino', emoji: '🦖', label: 'ديناصور', bgClass: 'bg-lime-500/20', category: 'default' },
  { id: 'flamingo', emoji: '🦩', label: 'فلامنجو', bgClass: 'bg-rose-400/20', category: 'default' },
  { id: 'turtle', emoji: '🐢', label: 'سلحفاة حكيمة', bgClass: 'bg-emerald-600/20', category: 'default' },
  { id: 'wizard', emoji: '🧙', label: 'ساحر ذكي', bgClass: 'bg-purple-500/20', category: 'default' },
  { id: 'astro', emoji: '🧑‍🚀', label: 'رائد فضاء', bgClass: 'bg-cyan-600/20', category: 'default' },
  { id: 'robot', emoji: '🤖', label: 'روبوت', bgClass: 'bg-indigo-600/20', category: 'default' },
  { id: 'deer', emoji: '🦌', label: 'emma', bgClass: 'bg-amber-400/20', category: 'default' },
  { id: 'blossom', emoji: '🎀', label: 'فيونكة', bgClass: 'bg-pink-500/25', category: 'default' },
  { id: 'buttercup', emoji: '⚡', label: 'برق', bgClass: 'bg-emerald-500/25', category: 'default' },
  { id: 'bubbles', emoji: '🫧', label: 'بلونة', bgClass: 'bg-sky-400/25', category: 'default' },
  { id: 'ninja-shell', emoji: '🥋', label: 'نينجا', bgClass: 'bg-teal-600/25', category: 'default' },
  {
    id: 'ppg-blossom',
    imageUrl: '/assets/aistudio/bria-rmbg3-cutout__1__28c20697.png',
    emoji: createAvatarImage('/assets/aistudio/bria-rmbg3-cutout__1__28c20697.png', 'Blossom'),
    label: 'Blossom',
    bgClass: 'bg-rose-500/20',
    category: 'default',
  },
  {
    id: 'ppg-buttercup',
    imageUrl: '/assets/aistudio/Removal-597_ba643ecd.png',
    emoji: createAvatarImage('/assets/aistudio/Removal-597_ba643ecd.png', 'Buttercup'),
    label: 'Buttercup',
    bgClass: 'bg-emerald-500/20',
    category: 'default',
  },
  {
    id: 'ppg-bubbles',
    imageUrl: '/assets/aistudio/Removal-417_e1daa5af.png',
    emoji: createAvatarImage('/assets/aistudio/Removal-417_e1daa5af.png', 'Bubbles'),
    label: 'Bubbles',
    bgClass: 'bg-sky-500/20',
    category: 'default',
  },
  {
    id: 'kim-possible',
    imageUrl: '/assets/avatars/default/kim-possible.png',
    imageFit: 'cover',
    emoji: createAvatarImage(
      '/assets/avatars/default/kim-possible.png',
      'Kim Possible',
      'cover',
    ),
    label: 'Kim Possible',
    bgClass: 'bg-amber-600/25',
    category: 'default',
  },
  {
    id: 'marceline',
    imageUrl: '/assets/avatars/default/marceline.png',
    imageFit: 'contain',
    emoji: createAvatarImage('/assets/avatars/default/marceline.png', 'Marceline'),
    label: 'Marceline',
    bgClass: 'bg-slate-600/30',
    category: 'default',
  },
  {
    id: 'shego',
    imageUrl: '/assets/avatars/default/shego.png',
    imageFit: 'cover',
    emoji: createAvatarImage('/assets/avatars/default/shego.png', 'Shego', 'cover'),
    label: 'Shego',
    bgClass: 'bg-emerald-600/25',
    category: 'default',
  },
];

export const MARVEL_AVATARS: AvatarOption[] = [
  // Row 1
  createMarvelAvatar('iron-man', 'Iron Man', 'bg-[#2A151B]'),
  createMarvelAvatar('captain-america', 'Captain America', 'bg-[#122640]'),
  createMarvelAvatar('thor', 'Thor', 'bg-[#1D253A]'),
  createMarvelAvatar('hulk', 'Hulk', 'bg-[#142D22]'),
  createMarvelAvatar('spider-man', 'Spider-Man', 'bg-[#2A1624]'),
  // Row 2
  createMarvelAvatar('black-panther', 'Black Panther', 'bg-[#1B1C2D]'),
  createMarvelAvatar('scarlet-witch', 'Scarlet Witch', 'bg-[#2F1422]'),
  createMarvelAvatar('doctor-strange', 'Doctor Strange', 'bg-[#18233A]'),
  createMarvelAvatar('black-widow', 'Black Widow', 'bg-[#251A22]'),
  createMarvelAvatar('loki', 'Loki', 'bg-[#132B24]'),
  // Row 3
  createMarvelAvatar('ant-man', 'Ant-Man', 'bg-[#261922]'),
  createMarvelAvatar('wasp', 'Wasp', 'bg-[#292416]'),
  createMarvelAvatar('star-lord', 'Star-Lord', 'bg-[#261A26]'),
  createMarvelAvatar('groot', 'Groot', 'bg-[#242017]'),
  createMarvelAvatar('rocket-raccoon', 'Rocket Raccoon', 'bg-[#261E19]'),
  // Row 4
  createMarvelAvatar('deadpool', 'Deadpool', 'bg-[#2D1419]'),
  createMarvelAvatar('venom', 'Venom', 'bg-[#171C28]'),
  createMarvelAvatar('carnage', 'Carnage', 'bg-[#2E1318]'),
  createMarvelAvatar('thanos', 'Thanos', 'bg-[#221A34]'),
  createMarvelAvatar('gamora', 'Gamora', 'bg-[#172A22]'),
  // Row 5
  createMarvelAvatar('daredevil', 'Daredevil', 'bg-[#2C1418]'),
  createMarvelAvatar('moon-knight', 'Moon Knight', 'bg-[#1A2434]'),
  createMarvelAvatar('hawkeye', 'Hawkeye', 'bg-[#201A32]'),
  createMarvelAvatar('falcon', 'Falcon', 'bg-[#261A20]'),
  createMarvelAvatar('winter-soldier', 'Winter Soldier', 'bg-[#1A222E]'),
  // Row 6
  createMarvelAvatar('wolverine', 'Wolverine', 'bg-[#2A2314]'),
  createMarvelAvatar('storm', 'Storm', 'bg-[#1A2538]'),
  createMarvelAvatar('cyclops', 'Cyclops', 'bg-[#14253D]'),
  createMarvelAvatar('phoenix', 'Phoenix', 'bg-[#2C1A16]'),
  createMarvelAvatar('beast', 'Beast', 'bg-[#13233B]'),
  // Row 7
  createMarvelAvatar('captain-marvel', 'Captain Marvel', 'bg-[#1A243C]'),
  createMarvelAvatar('miles-morales', 'Miles Morales', 'bg-[#24161D]'),
  createMarvelAvatar('iron-man-hearts', 'Iron Man Hearts', 'bg-[#2C171B]'),
  createMarvelAvatar('black-panther-cute', 'Black Panther Cute', 'bg-[#1A1C2D]'),
  createMarvelAvatar('nick-fury', 'Nick Fury', 'bg-[#1D222D]'),
  // Bonus
  createMarvelAvatar('doctor-doom', 'Doctor Doom', 'bg-[#122B22]'),
];

export const AVATARS: AvatarOption[] = [...DEFAULT_AVATARS, ...MARVEL_AVATARS];

export function getAvatarsByCategory(category: AvatarCategory): AvatarOption[] {
  return category === 'marvel' ? MARVEL_AVATARS : DEFAULT_AVATARS;
}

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

export function getUsedAvatarIds(
  players: Record<string, Player> | undefined | null,
  excludePlayerId?: string,
): Set<string> {
  const used = new Set<string>();
  if (!players) return used;
  for (const player of Object.values(players)) {
    if (excludePlayerId && player.id === excludePlayerId) continue;
    if (player.avatarId) {
      used.add(player.avatarId);
    }
  }
  return used;
}

export function isAvatarTakenInRoom(
  players: Record<string, Player> | undefined | null,
  avatarId: string,
  excludePlayerId?: string,
): boolean {
  return getUsedAvatarIds(players, excludePlayerId).has(avatarId);
}

export function pickUnusedAvatarId(
  players: Record<string, Player> | undefined | null,
  preferredAvatarId?: string,
  excludePlayerId?: string,
): string {
  const used = getUsedAvatarIds(players, excludePlayerId);
  if (
    preferredAvatarId &&
    AVATARS.some((a) => a.id === preferredAvatarId) &&
    !used.has(preferredAvatarId)
  ) {
    return preferredAvatarId;
  }
  const available = DEFAULT_AVATARS.find((a) => !used.has(a.id)) ??
    AVATARS.find((a) => !used.has(a.id));
  if (available) return available.id;
  return preferredAvatarId && AVATARS.some((a) => a.id === preferredAvatarId)
    ? preferredAvatarId
    : AVATARS[0].id;
}
