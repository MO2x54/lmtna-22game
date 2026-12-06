import type {
  BankColorGroup,
  BankMaxTurnsOption,
  BankSettings,
  BankStartingCashOption,
  BankTileKind,
} from '../types/game';

export const BANK_BOARD_SIZE = 28;
export const BANK_START_BONUS = 200;
export const BANK_JAIL_TILE = 7;
export const BANK_PARKING_TILE = 14;
export const BANK_GOTO_JAIL_TILE = 21;
export const BANK_JAIL_BAIL = 100;
export const BANK_JAIL_MAX_TURNS = 3;

export interface BankTileDefinition {
  index: number;
  name: string;
  shortName: string;
  kind: BankTileKind;
  colorGroup?: BankColorGroup;
  price?: number;
  houseCost?: number;
  /** Rent tiers for cities: [base, 1 house, 2 houses, 3 houses, hotel] */
  rents?: [number, number, number, number, number];
  taxAmount?: number;
  /** 0-indexed row & col on an 8x8 CSS grid */
  row: number;
  col: number;
  side: 'corner' | 'bottom' | 'left' | 'top' | 'right';
}

export interface BankGroupTheme {
  label: string;
  barClass: string;
  badgeTextClass: string;
  borderClass: string;
  hex: string;
}

export const BANK_GROUP_THEMES: Record<BankColorGroup, BankGroupTheme> = {
  amber: {
    label: 'مصر',
    barClass: 'bg-amber-500',
    badgeTextClass: 'text-amber-300',
    borderClass: 'border-amber-400/50',
    hex: '#F59E0B',
  },
  sky: {
    label: 'الأردن',
    barClass: 'bg-sky-500',
    badgeTextClass: 'text-sky-300',
    borderClass: 'border-sky-400/50',
    hex: '#0EA5E9',
  },
  rose: {
    label: 'المتوسط',
    barClass: 'bg-rose-500',
    badgeTextClass: 'text-rose-300',
    borderClass: 'border-rose-400/50',
    hex: '#F43F5E',
  },
  emerald: {
    label: 'السعودية',
    barClass: 'bg-emerald-500',
    badgeTextClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/50',
    hex: '#10B981',
  },
  violet: {
    label: 'الخليج',
    barClass: 'bg-violet-500',
    badgeTextClass: 'text-violet-300',
    borderClass: 'border-violet-400/50',
    hex: '#8B5CF6',
  },
  orange: {
    label: 'عواصم سياحية',
    barClass: 'bg-orange-500',
    badgeTextClass: 'text-orange-300',
    borderClass: 'border-orange-400/50',
    hex: '#F97316',
  },
  gold: {
    label: 'العواصم الكبرى',
    barClass: 'bg-yellow-400',
    badgeTextClass: 'text-yellow-300',
    borderClass: 'border-yellow-400/60',
    hex: '#FACC15',
  },
};

/**
 * 28 tiles clockwise around an 8x8 perimeter:
 * - Bottom row (right -> left): 0 (7,7) -> 7 (7,0)
 * - Left col (bottom -> top): 8 (6,0) -> 14 (0,0)
 * - Top row (left -> right): 15 (0,1) -> 21 (0,7)
 * - Right col (top -> bottom): 22 (1,7) -> 27 (6,7)
 */
export const BANK_TILES: BankTileDefinition[] = [
  {
    index: 0,
    name: 'البداية',
    shortName: 'البداية',
    kind: 'start',
    row: 7,
    col: 7,
    side: 'corner',
  },
  {
    index: 1,
    name: 'الإسكندرية',
    shortName: 'إسكندرية',
    kind: 'city',
    colorGroup: 'amber',
    price: 100,
    houseCost: 50,
    rents: [14, 40, 100, 190, 310],
    row: 7,
    col: 6,
    side: 'bottom',
  },
  {
    index: 2,
    name: 'صندوق المفاجآت',
    shortName: 'مفاجآت',
    kind: 'chest',
    row: 7,
    col: 5,
    side: 'bottom',
  },
  {
    index: 3,
    name: 'القاهرة',
    shortName: 'القاهرة',
    kind: 'city',
    colorGroup: 'amber',
    price: 120,
    houseCost: 50,
    rents: [18, 50, 120, 220, 360],
    row: 7,
    col: 4,
    side: 'bottom',
  },
  {
    index: 4,
    name: 'ضريبة الدخل',
    shortName: 'ضريبة',
    kind: 'tax',
    taxAmount: 150,
    row: 7,
    col: 3,
    side: 'bottom',
  },
  {
    index: 5,
    name: 'محطة القطار',
    shortName: 'القطار',
    kind: 'station',
    price: 200,
    row: 7,
    col: 2,
    side: 'bottom',
  },
  {
    index: 6,
    name: 'البتراء',
    shortName: 'البتراء',
    kind: 'city',
    colorGroup: 'sky',
    price: 140,
    houseCost: 70,
    rents: [20, 60, 140, 260, 420],
    row: 7,
    col: 1,
    side: 'bottom',
  },
  {
    index: 7,
    name: 'السجن / زيارة',
    shortName: 'السجن',
    kind: 'jail',
    row: 7,
    col: 0,
    side: 'corner',
  },
  {
    index: 8,
    name: 'عمّان',
    shortName: 'عمّان',
    kind: 'city',
    colorGroup: 'sky',
    price: 160,
    houseCost: 70,
    rents: [24, 70, 160, 290, 460],
    row: 6,
    col: 0,
    side: 'left',
  },
  {
    index: 9,
    name: 'شركة الكهرباء',
    shortName: 'الكهرباء',
    kind: 'utility',
    price: 150,
    row: 5,
    col: 0,
    side: 'left',
  },
  {
    index: 10,
    name: 'بيروت',
    shortName: 'بيروت',
    kind: 'city',
    colorGroup: 'rose',
    price: 180,
    houseCost: 90,
    rents: [28, 85, 190, 340, 520],
    row: 4,
    col: 0,
    side: 'left',
  },
  {
    index: 11,
    name: 'كارت الحظ',
    shortName: 'حظ',
    kind: 'chance',
    row: 3,
    col: 0,
    side: 'left',
  },
  {
    index: 12,
    name: 'الرباط',
    shortName: 'الرباط',
    kind: 'city',
    colorGroup: 'rose',
    price: 200,
    houseCost: 90,
    rents: [32, 95, 210, 380, 560],
    row: 2,
    col: 0,
    side: 'left',
  },
  {
    index: 13,
    name: 'مطار الخليج',
    shortName: 'المطار',
    kind: 'station',
    price: 200,
    row: 1,
    col: 0,
    side: 'left',
  },
  {
    index: 14,
    name: 'استراحة مجانية',
    shortName: 'استراحة',
    kind: 'parking',
    row: 0,
    col: 0,
    side: 'corner',
  },
  {
    index: 15,
    name: 'الرياض',
    shortName: 'الرياض',
    kind: 'city',
    colorGroup: 'emerald',
    price: 220,
    houseCost: 110,
    rents: [36, 110, 240, 420, 620],
    row: 0,
    col: 1,
    side: 'top',
  },
  {
    index: 16,
    name: 'صندوق المفاجآت',
    shortName: 'مفاجآت',
    kind: 'chest',
    row: 0,
    col: 2,
    side: 'top',
  },
  {
    index: 17,
    name: 'جدة',
    shortName: 'جدة',
    kind: 'city',
    colorGroup: 'emerald',
    price: 240,
    houseCost: 110,
    rents: [40, 120, 260, 460, 680],
    row: 0,
    col: 3,
    side: 'top',
  },
  {
    index: 18,
    name: 'الدوحة',
    shortName: 'الدوحة',
    kind: 'city',
    colorGroup: 'violet',
    price: 260,
    houseCost: 130,
    rents: [44, 135, 290, 510, 740],
    row: 0,
    col: 4,
    side: 'top',
  },
  {
    index: 19,
    name: 'ميناء المتوسط',
    shortName: 'الميناء',
    kind: 'station',
    price: 200,
    row: 0,
    col: 5,
    side: 'top',
  },
  {
    index: 20,
    name: 'دبي',
    shortName: 'دبي',
    kind: 'city',
    colorGroup: 'violet',
    price: 280,
    houseCost: 130,
    rents: [50, 150, 320, 560, 820],
    row: 0,
    col: 6,
    side: 'top',
  },
  {
    index: 21,
    name: 'ادخل السجن',
    shortName: 'للسجن!',
    kind: 'goto-jail',
    row: 0,
    col: 7,
    side: 'corner',
  },
  {
    index: 22,
    name: 'إسطنبول',
    shortName: 'إسطنبول',
    kind: 'city',
    colorGroup: 'orange',
    price: 300,
    houseCost: 150,
    rents: [56, 170, 360, 620, 900],
    row: 1,
    col: 7,
    side: 'right',
  },
  {
    index: 23,
    name: 'كارت الحظ',
    shortName: 'حظ',
    kind: 'chance',
    row: 2,
    col: 7,
    side: 'right',
  },
  {
    index: 24,
    name: 'باريس',
    shortName: 'باريس',
    kind: 'city',
    colorGroup: 'orange',
    price: 320,
    houseCost: 150,
    rents: [62, 185, 390, 680, 980],
    row: 3,
    col: 7,
    side: 'right',
  },
  {
    index: 25,
    name: 'شركة المياه',
    shortName: 'المياه',
    kind: 'utility',
    price: 150,
    row: 4,
    col: 7,
    side: 'right',
  },
  {
    index: 26,
    name: 'لندن',
    shortName: 'لندن',
    kind: 'city',
    colorGroup: 'gold',
    price: 360,
    houseCost: 180,
    rents: [72, 220, 460, 780, 1120],
    row: 5,
    col: 7,
    side: 'right',
  },
  {
    index: 27,
    name: 'طوكيو',
    shortName: 'طوكيو',
    kind: 'city',
    colorGroup: 'gold',
    price: 400,
    houseCost: 200,
    rents: [84, 260, 520, 880, 1280],
    row: 6,
    col: 7,
    side: 'right',
  },
];

export const BANK_STATION_RENTS = [35, 80, 160] as const;

export function getBankTile(index: number): BankTileDefinition {
  const safe = ((index % BANK_BOARD_SIZE) + BANK_BOARD_SIZE) % BANK_BOARD_SIZE;
  return BANK_TILES[safe];
}

export function getGroupTileIndices(group: BankColorGroup): number[] {
  return BANK_TILES.filter((t) => t.colorGroup === group).map((t) => t.index);
}

export function isBuyableTile(tile: BankTileDefinition): boolean {
  return tile.kind === 'city' || tile.kind === 'station' || tile.kind === 'utility';
}

export interface BankCardDefinition {
  id: string;
  deck: 'chance' | 'chest';
  title: string;
  description: string;
  effect:
    | { type: 'cash'; amount: number }
    | { type: 'collect-from-all'; amount: number }
    | { type: 'pay-all'; amount: number }
    | { type: 'move-to'; tileIndex: number; collectStartBonus: boolean }
    | { type: 'move-steps'; steps: number }
    | { type: 'go-to-jail' };
}

export const BANK_CHANCE_CARDS: BankCardDefinition[] = [
  {
    id: 'ch_1',
    deck: 'chance',
    title: 'صفقة رابحة!',
    description: 'نجح استثمارك العقاري وحصلت على أرباح قدرها ٢٠٠.',
    effect: { type: 'cash', amount: 200 },
  },
  {
    id: 'ch_2',
    deck: 'chance',
    title: 'تقدم إلى البداية',
    description: 'انطلق فوراً إلى نقطة البداية واحصل على مكافأة ٢٠٠.',
    effect: { type: 'move-to', tileIndex: 0, collectStartBonus: true },
  },
  {
    id: 'ch_3',
    deck: 'chance',
    title: 'تذكرة سفر إلى دبي',
    description: 'توجه مباشرة إلى مدينة دبي! وإن مررت بالبداية فلك ٢٠٠.',
    effect: { type: 'move-to', tileIndex: 20, collectStartBonus: true },
  },
  {
    id: 'ch_4',
    deck: 'chance',
    title: 'غرامة سرعة',
    description: 'ادفع غرامة مرورية ١٠٠ وتُضاف إلى صندوق الاستراحة.',
    effect: { type: 'cash', amount: -100 },
  },
  {
    id: 'ch_5',
    deck: 'chance',
    title: 'ارجع ٣ خطوات',
    description: 'أخطأت الطريق! تراجع للخلف ٣ مربعات.',
    effect: { type: 'move-steps', steps: -3 },
  },
  {
    id: 'ch_6',
    deck: 'chance',
    title: 'عزومة القعدة عليك!',
    description: 'ادفع ٤٠ لكل لاعب نشط في الغرفة.',
    effect: { type: 'pay-all', amount: 40 },
  },
  {
    id: 'ch_7',
    deck: 'chance',
    title: 'مكافأة المستثمر الذكي',
    description: 'تلقّيت منحة بنك الحظ بقيمة ١٥٠.',
    effect: { type: 'cash', amount: 150 },
  },
  {
    id: 'ch_8',
    deck: 'chance',
    title: 'توقيف مفاجئ!',
    description: 'توجه مباشرة إلى السجن دون الحصول على مكافأة البداية.',
    effect: { type: 'go-to-jail' },
  },
];

export const BANK_CHEST_CARDS: BankCardDefinition[] = [
  {
    id: 'cs_1',
    deck: 'chest',
    title: 'خطأ بنكي لصالحك',
    description: 'استلمت تحويل إضافي من البنك بقيمة ٢٠٠.',
    effect: { type: 'cash', amount: 200 },
  },
  {
    id: 'cs_2',
    deck: 'chest',
    title: 'هدية عيد ميلادك!',
    description: 'كل لاعب نشط يدفع لك ٥٠ احتفالاً بك.',
    effect: { type: 'collect-from-all', amount: 50 },
  },
  {
    id: 'cs_3',
    deck: 'chest',
    title: 'أرباح أسهم',
    description: 'حصلت على توزيع أرباح بقيمة ١٢٠.',
    effect: { type: 'cash', amount: 120 },
  },
  {
    id: 'cs_4',
    deck: 'chest',
    title: 'صيانة عاجلة',
    description: 'ادفع رسوم صيانة ١٠٠ لصندوق الاستراحة.',
    effect: { type: 'cash', amount: -100 },
  },
  {
    id: 'cs_5',
    deck: 'chest',
    title: 'استرداد ضريبي',
    description: 'حصلت على استرداد ضرائب قدره ٩٠.',
    effect: { type: 'cash', amount: 90 },
  },
  {
    id: 'cs_6',
    deck: 'chest',
    title: 'فاتورة فندق فاخر',
    description: 'ادفع ١٢٠ مقابل إقامتك الفاخرة.',
    effect: { type: 'cash', amount: -120 },
  },
  {
    id: 'cs_7',
    deck: 'chest',
    title: 'جائزة أجمل مشروع',
    description: 'فزت بمسابقة العمارة وحصلت على ١٥٠.',
    effect: { type: 'cash', amount: 150 },
  },
  {
    id: 'cs_8',
    deck: 'chest',
    title: 'رحلة إلى القاهرة',
    description: 'انتقل إلى القاهرة وإن مررت بالبداية احصل على ٢٠٠.',
    effect: { type: 'move-to', tileIndex: 3, collectStartBonus: true },
  },
];

export const DEFAULT_BANK_SETTINGS: BankSettings = {
  startingCash: 1500,
  maxTurns: 0,
};

export const BANK_STARTING_CASH_OPTIONS: {
  value: BankStartingCashOption;
  label: string;
}[] = [
  { value: 1500, label: '١٥٠٠ (كلاسيكي)' },
  { value: 2000, label: '٢٠٠٠ (ثري)' },
];

export const BANK_MAX_TURNS_OPTIONS: {
  value: BankMaxTurnsOption;
  label: string;
}[] = [
  { value: 0, label: 'مفتوح (حتى الإفلاس)' },
  { value: 40, label: 'سريع (٤٠ دور)' },
  { value: 60, label: 'متوسط (٦٠ دور)' },
];

export const BANK_PLAYER_TOKEN_COLORS: string[] = [
  '#F59E0B', // amber
  '#38BDF8', // sky
  '#F43F5E', // rose
  '#10B981', // emerald
  '#A78BFA', // violet
  '#FB923C', // orange
];

/** Returns normalized percentage center (0..100) for a tile on the 8x8 board */
export function getBankTileCenterPercent(tileIndex: number): {
  xPercent: number;
  yPercent: number;
} {
  const tile = getBankTile(tileIndex);
  return {
    xPercent: ((tile.col + 0.5) / 8) * 100,
    yPercent: ((tile.row + 0.5) / 8) * 100,
  };
}
