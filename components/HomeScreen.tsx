import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Dices,
  DoorOpen,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AVATARS, getAvatarById } from '../data/avatars';
import { GAMES } from '../data/games';
import { filterGamesByQuery } from '../lib/gameSearch';
import { pickRandomArabicPlayerName } from '../lib/playerName';
import { sound } from '../lib/sound';
import { normalizeRoomCode } from '../services/roomService';
import type { PlayerProfile } from '../types/game';
import { BrandLogo } from './BrandLogo';
import { GameArtwork } from './GameArtwork';

interface HomeScreenProps {
  profile: PlayerProfile;
  inviteCode: string;
  isBusy: boolean;
  error: string | null;
  onNameChange: (name: string) => void;
  onAvatarChange: (avatarId: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
}

export function HomeScreen({
  profile,
  inviteCode,
  isBusy,
  error,
  onNameChange,
  onAvatarChange,
  onCreateRoom,
  onJoinRoom,
}: HomeScreenProps) {
  const [showJoinInput, setShowJoinInput] = useState(Boolean(inviteCode));
  const [roomCode, setRoomCode] = useState(inviteCode);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedAvatar = getAvatarById(profile.avatarId);
  const visibleGames = useMemo(
    () => filterGamesByQuery(GAMES, searchQuery),
    [searchQuery],
  );

  useEffect(() => {
    if (inviteCode.length === 4) {
      setRoomCode(inviteCode);
      setShowJoinInput(true);
      if (profile.name.trim().length < 2) {
        nameInputRef.current?.focus();
      }
    }
  }, [inviteCode, profile.name]);

  useEffect(() => {
    if (showJoinInput && !inviteCode) {
      if (profile.name.trim().length >= 2) {
        codeInputRef.current?.focus();
      }
    }
  }, [showJoinInput, inviteCode, profile.name]);

  const hasValidName = profile.name.trim().length >= 2;

  const handleRandomName = () => {
    sound.click();
    onNameChange(pickRandomArabicPlayerName(profile.name));
    nameInputRef.current?.focus();
  };

  const handleCreateClick = () => {
    if (!hasValidName) {
      nameInputRef.current?.focus();
    }
    onCreateRoom();
  };

  const handleJoinClick = (codeToJoin: string) => {
    if (!hasValidName) {
      nameInputRef.current?.focus();
    }
    onJoinRoom(codeToJoin);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleJoinClick(roomCode);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-6 sm:py-9 lg:py-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 xl:gap-10 items-start">
        {/* Primary Column: Welcome + Player Setup + Create / Join */}
        <div className="lg:col-span-5 space-y-5 sm:space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3.5">
              <BrandLogo size="lg" showWordmark={false} />
              <div className="min-w-0 space-y-1">
                <h1 className="font-display font-extrabold text-[clamp(1.55rem,3.4vw,2.45rem)] leading-[1.2] text-[#ECEEF2] [text-wrap:balance]">
                  اجمع صحابك وابدأ السهرة في ثوانٍ
                </h1>
              </div>
            </div>
            <p className="text-[#B4BAC6] text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl">
              اختار اسمك وشخصيتك، افتح غرفة خاصة وشارك الكود مع أصحابك عشان تلعبوا سوا من الموبايل أو الكمبيوتر.
            </p>
          </div>

          <section
            aria-label="إعداد اللاعب ودخول الغرفة"
            className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-4 sm:p-6 lg:p-7 space-y-5 sm:space-y-6 shadow-xl shadow-black/35"
          >
            {inviteCode.length === 4 && (
              <div className="rounded-2xl bg-[#B83842]/14 border border-[#C9444F]/40 px-4 py-3 flex items-center justify-between gap-3 text-sm">
                <div className="space-y-0.5">
                  <p className="font-display font-bold text-[#F3D5D8]">
                    تمت دعوتك للانضمام إلى غرفة!
                  </p>
                  <p className="text-xs text-[#B4BAC6]">
                    اكتب اسمك أولاً واختر شخصيتك، ثم اضغط «انضمام للغرفة».
                  </p>
                </div>
                <span
                  dir="ltr"
                  className="font-mono font-extrabold text-lg tracking-[0.2em] text-[#ECEEF2] tabular-nums shrink-0"
                >
                  {inviteCode}
                </span>
              </div>
            )}
            {/* Player Name + Live Avatar Preview */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="player-name-input"
                  className="block text-sm font-semibold text-[#D6DBE4]"
                >
                  اسمك في اللعبة
                </label>
                <button
                  type="button"
                  onClick={handleRandomName}
                  title="اقتراح اسم عشوائي في الحقل لتعديله أو تأكيده قبل الدخول"
                  aria-label="اقتراح اسم عشوائي في حقل الاسم"
                  className="min-h-[32px] px-2.5 rounded-xl bg-[#16191F] border border-white/[0.09] hover:border-white/[0.18] hover:bg-[#222630] text-xs font-semibold text-[#B4BAC6] hover:text-[#ECEEF2] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5 text-[#E07A82]" />
                  <span>اقترح اسم</span>
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div
                  className={`w-13 h-13 rounded-2xl ${selectedAvatar.bgClass} border border-white/12 flex items-center justify-center text-2xl shrink-0 select-none`}
                  title={selectedAvatar.label}
                  aria-label={`الشخصية المختارة: ${selectedAvatar.label}`}
                >
                  {selectedAvatar.emoji}
                </div>
                <input
                  ref={nameInputRef}
                  id="player-name-input"
                  type="text"
                  value={profile.name}
                  onChange={(e) => onNameChange(e.target.value)}
                  placeholder="اكتب اسمك هنا (مثلاً: مازن)"
                  maxLength={18}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-autocomplete="none"
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  className="w-full h-13 px-4 rounded-2xl bg-[#16191F] border border-white/[0.09] text-[#ECEEF2] placeholder:text-[#747D8C] text-base font-medium focus:outline-none focus:border-[#C9444F]/70 focus:ring-2 focus:ring-[#B83842]/20 transition-all"
                />
              </div>
              {inviteCode.length === 4 && !hasValidName && (
                <p className="text-xs text-[#B4BAC6]">
                  مطلوب كتابة اسم (حرفين على الأقل) قبل الانضمام إلى الغرفة.
                </p>
              )}
            </div>

            {/* Avatar Grid */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[#D6DBE4]">اختار شخصيتك</span>
                <span className="text-[#8B93A2] text-xs">{selectedAvatar.label}</span>
              </div>
              <div
                className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-6 xl:grid-cols-7 gap-2"
                role="radiogroup"
                aria-label="اختيار الأفاتار"
              >
                {AVATARS.map((avatar) => {
                  const isSelected = avatar.id === profile.avatarId;
                  return (
                    <motion.button
                      key={avatar.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={avatar.label}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => onAvatarChange(avatar.id)}
                      className={`min-h-[58px] py-1.5 px-1 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82] ${
                        isSelected
                          ? 'bg-[#B83842]/16 border-2 border-[#C9444F] scale-[1.02]'
                          : 'bg-[#16191F] border border-white/[0.07] hover:border-white/[0.16] hover:bg-[#222630]'
                      }`}
                    >
                      <span className="text-2xl leading-none" aria-hidden="true">
                        {avatar.emoji}
                      </span>
                      <span className="text-[10px] font-semibold text-[#B4BAC6] leading-tight truncate max-w-full px-0.5">
                        {avatar.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Error Banner */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="home-error"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl bg-[#B83842]/14 border border-[#C9444F]/35 px-4 py-3 text-sm text-[#F3D5D8]"
                >
                  <AlertCircle className="w-5 h-5 text-[#E07A82] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="border-t border-white/[0.07] pt-5 space-y-3">
              {/* Primary CTA: Direct Join when arriving via Invite Link, else Create Room */}
              {inviteCode.length === 4 && roomCode === inviteCode ? (
                <>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={isBusy}
                    onClick={() => handleJoinClick(roomCode)}
                    className="w-full min-h-[54px] px-6 rounded-2xl bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] disabled:opacity-60 text-[#FAFBFD] font-display font-extrabold text-base inline-flex items-center justify-center gap-2.5 transition-colors shadow-sm shadow-black/30 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82]"
                  >
                    <DoorOpen className="w-5 h-5 stroke-[2.5]" />
                    <span>
                      {isBusy ? (
                        'جارٍ الدخول للغرفة...'
                      ) : (
                        <>
                          انضمام للغرفة{' '}
                          <bdi dir="ltr" className="font-mono tabular-nums tracking-wider">
                            {roomCode}
                          </bdi>
                        </>
                      )}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={isBusy}
                    onClick={handleCreateClick}
                    className="w-full min-h-[52px] px-6 rounded-2xl bg-[#16191F] border border-white/[0.09] hover:bg-[#222630] hover:border-white/[0.16] disabled:opacity-60 text-[#ECEEF2] font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82]"
                  >
                    <Plus className="w-5 h-5" />
                    <span>أو إنشاء غرفة جديدة</span>
                  </motion.button>
                </>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  disabled={isBusy}
                  onClick={handleCreateClick}
                  className="w-full min-h-[54px] px-6 rounded-2xl bg-[#B83842] hover:bg-[#C9444F] active:bg-[#9F2E37] disabled:opacity-60 text-[#FAFBFD] font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors shadow-sm shadow-black/30 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82]"
                >
                  <Plus className="w-5 h-5 stroke-[2.5]" />
                  <span>{isBusy ? 'جارٍ إنشاء الغرفة...' : 'إنشاء غرفة جديدة'}</span>
                </motion.button>
              )}

              {/* Secondary Action: Toggle Join Room */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowJoinInput((prev) => !prev)}
                aria-expanded={showJoinInput}
                className={`w-full min-h-[52px] px-6 rounded-2xl border font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82] ${
                  showJoinInput
                    ? 'bg-[#B83842]/15 border-[#C9444F]/55 text-[#F3D5D8]'
                    : 'bg-[#16191F] border-white/[0.09] text-[#ECEEF2] hover:bg-[#222630] hover:border-white/[0.16]'
                }`}
              >
                <DoorOpen className="w-5 h-5" />
                <span>انضمام لغرفة</span>
              </motion.button>

              {/* Expandable 4-Character Room Code Form */}
              <AnimatePresence initial={false}>
                {showJoinInput && (
                  <motion.form
                    key="join-room-form"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onSubmit={handleJoinSubmit}
                    autoComplete="off"
                    className="pt-2 space-y-3"
                  >
                    <label
                      htmlFor="room-code-input"
                      className="block text-xs font-medium text-[#8B93A2]"
                    >
                      أدخل كود الغرفة المكون من ٤ حروف أو أرقام
                    </label>
                    <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                      <input
                        ref={codeInputRef}
                        id="room-code-input"
                        type="text"
                        dir="ltr"
                        inputMode="text"
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        aria-autocomplete="none"
                        data-form-type="other"
                        data-lpignore="true"
                        data-1p-ignore="true"
                        maxLength={4}
                        value={roomCode}
                        onChange={(e) => setRoomCode(normalizeRoomCode(e.target.value))}
                        placeholder="A7K9"
                        className="flex-1 h-13 px-4 rounded-2xl bg-[#16191F] border border-white/[0.12] text-center font-mono text-2xl font-bold tracking-[0.4em] text-[#ECEEF2] placeholder:text-[#646D7C] placeholder:tracking-[0.3em] uppercase focus:outline-none focus:border-[#C9444F]/70 focus:ring-2 focus:ring-[#B83842]/20 tabular-nums"
                      />
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.97 }}
                        disabled={isBusy || roomCode.length < 4}
                        className="min-h-[52px] px-6 rounded-2xl bg-[#ECEEF2] hover:bg-white disabled:bg-[#222630] disabled:text-[#646D7C] text-[#121418] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <span>دخول</span>
                        <ArrowLeft className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>

        {/* Secondary Column: Available Party Games Preview */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-5 h-5 text-[#E07A82] shrink-0" />
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#ECEEF2] whitespace-nowrap">
                الألعاب المتاحة في لمّتنا
              </h2>
              <span className="text-xs text-[#8B93A2] tabular-nums whitespace-nowrap">
                ({visibleGames.length})
              </span>
            </div>

            {searchOpen || searchQuery ? (
              <div className="flex items-center gap-2 w-full sm:w-56 min-h-[38px] px-3 rounded-xl bg-[#16191F] border border-[#C9444F]/55 transition-colors">
                <Search className="w-4 h-4 text-[#E07A82] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-autocomplete="none"
                  data-form-type="other"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن لعبة..."
                  aria-label="ابحث عن لعبة"
                  className="flex-1 min-w-0 bg-transparent text-[#ECEEF2] placeholder:text-[#747D8C] text-xs sm:text-sm font-medium outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label="إغلاق البحث"
                  className="min-h-[28px] min-w-[28px] rounded-lg text-[#8B93A2] hover:text-[#ECEEF2] inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setSearchOpen(true);
                  window.setTimeout(() => searchInputRef.current?.focus(), 40);
                }}
                aria-label="بحث سريع في الألعاب"
                title="بحث سريع في الألعاب"
                className="min-h-[36px] px-3 rounded-xl bg-[#1B1E26] border border-white/[0.09] hover:border-white/[0.16] hover:bg-[#222630] text-[#B4BAC6] hover:text-[#ECEEF2] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82]"
              >
                <Search className="w-3.5 h-3.5 text-[#8B93A2] shrink-0" />
                <span>بحث</span>
              </button>
            )}
          </div>

          {visibleGames.length === 0 ? (
            <div className="rounded-3xl bg-[#1B1E26] border border-white/[0.08] p-6 text-center space-y-3">
              <p className="font-display font-bold text-sm sm:text-base text-[#ECEEF2]">
                لا توجد لعبة مطابقة لـ «{searchQuery}»
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="min-h-[36px] px-4 rounded-xl bg-[#B83842]/15 border border-[#C9444F]/50 text-[#F3D5D8] hover:bg-[#B83842]/25 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
              >
                عرض كل الألعاب
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {visibleGames.map((game) => (
                <article
                  key={game.id}
                  className="group rounded-3xl bg-[#1B1E26] border border-white/[0.08] hover:border-white/[0.16] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#16191F]">
                    <GameArtwork
                      src={game.imageUrl}
                      alt={`صورة لعبة ${game.title}`}
                      title={game.title}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1B1E26] via-transparent to-transparent opacity-85" />
                  </div>

                  <div className="p-3.5 sm:p-4 pt-3 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <h3 className="font-display font-bold text-base sm:text-lg text-[#ECEEF2] leading-snug">
                        {game.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#9DA4B2] leading-relaxed line-clamp-2">
                        {game.tagline}
                      </p>
                    </div>

                    {/* Clean zero-pill metadata */}
                    <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#8B93A2] pt-2 border-t border-white/[0.06] tabular-nums">
                      <span className="whitespace-nowrap">
                        {game.unlimitedMaxPlayers
                          ? `${game.minPlayers}+`
                          : `${game.minPlayers}–${game.maxPlayers}`}{' '}
                        لاعبين
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{game.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{game.categoryLabel}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
