import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Info,
  Loader2,
  LogOut,
  MessageCircle,
  Search,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { RealtimeConnectionStatus } from '../lib/firebaseConfig';
import { sound } from '../lib/sound';
import type { GameId } from '../types/game';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  inRoom: boolean;
  activeGameId?: GameId | null;
  compact?: boolean;
  isMuted: boolean;
  connectionStatus: RealtimeConnectionStatus;
  isReconnecting?: boolean;
  showChat?: boolean;
  isChatOpen?: boolean;
  unreadChatCount?: number;
  onToggleChat?: () => void;
  onOpenGameSearch?: () => void;
  onOpenGameGuide?: (gameId: GameId) => void;
  onToggleMute: () => void;
  onLeaveRoom?: () => void;
}

export function Header({
  inRoom,
  activeGameId,
  compact = false,
  isMuted,
  connectionStatus,
  isReconnecting = false,
  showChat = false,
  isChatOpen = false,
  unreadChatCount = 0,
  onToggleChat,
  onOpenGameSearch,
  onOpenGameGuide,
  onToggleMute,
  onLeaveRoom,
}: HeaderProps) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [justReconnected, setJustReconnected] = useState(false);
  const wasReconnectingRef = useRef(false);

  const showReconnecting =
    inRoom && (connectionStatus === 'disconnected' || isReconnecting);

  useEffect(() => {
    if (showReconnecting) {
      wasReconnectingRef.current = true;
      setJustReconnected(false);
      return;
    }
    if (wasReconnectingRef.current && inRoom && connectionStatus === 'connected') {
      wasReconnectingRef.current = false;
      setJustReconnected(true);
      const timer = window.setTimeout(() => setJustReconnected(false), 2600);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [showReconnecting, inRoom, connectionStatus]);

  useEffect(() => {
    if (!inRoom) {
      setConfirmLeave(false);
      wasReconnectingRef.current = false;
      setJustReconnected(false);
    }
  }, [inRoom]);

  useEffect(() => {
    if (!confirmLeave) return;
    const timer = window.setTimeout(() => setConfirmLeave(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmLeave]);

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-white/[0.08] bg-[#121418]/92 backdrop-blur-md">
      <div
        className={`max-w-[1440px] mx-auto px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-3 ${
          compact ? 'h-11 sm:h-13' : 'h-14 sm:h-16'
        }`}
      >
        <BrandLogo size="sm" />

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {showReconnecting && (
            <span
              role="status"
              aria-live="polite"
              className="min-h-[34px] sm:min-h-[38px] px-2 sm:px-3 rounded-xl border border-amber-300/30 bg-amber-400/10 text-amber-200 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {connectionStatus === 'disconnected' ? (
                <WifiOff className="w-3.5 h-3.5 text-[#E07A82] shrink-0 animate-pulse" />
              ) : (
                <Loader2 className="w-3.5 h-3.5 text-amber-300 shrink-0 animate-spin" />
              )}
              <span className="hidden min-[420px]:inline">يعيد الاتصال...</span>
            </span>
          )}

          {!showReconnecting && justReconnected && (
            <span
              role="status"
              aria-live="polite"
              className="min-h-[34px] sm:min-h-[38px] px-2 sm:px-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-200 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Wifi className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">تمت استعادة الاتصال</span>
              <span className="sm:hidden">متصل</span>
            </span>
          )}

          {onOpenGameSearch && (
            <button
              type="button"
              onClick={onOpenGameSearch}
              aria-label="بحث سريع عن الألعاب"
              title="بحث سريع عن الألعاب (Ctrl+K)"
              className="min-h-[34px] sm:min-h-[38px] min-w-[34px] sm:min-w-[38px] px-2 sm:px-2.5 rounded-xl border border-white/[0.09] bg-[#1B1E26] hover:border-white/[0.18] hover:bg-[#222630] text-[#D7DBE4] hover:text-[#ECEEF2] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82]"
            >
              <Search className="w-4 h-4 text-[#B4BAC6] shrink-0" />
              <span className="hidden md:inline text-xs">بحث</span>
            </button>
          )}

          {activeGameId && onOpenGameGuide && (
            <button
              type="button"
              onClick={() => onOpenGameGuide(activeGameId)}
              aria-label="كيف تلعب؟"
              title="تعليمات اللعبة وقواعدها"
              className="min-h-[34px] sm:min-h-[38px] min-w-[34px] sm:min-w-[38px] px-2 sm:px-3 rounded-xl border border-white/[0.09] bg-[#1B1E26] hover:border-white/[0.18] hover:bg-[#222630] text-[#D7DBE4] hover:text-[#ECEEF2] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82]"
            >
              <Info className="w-4 h-4 text-[#E07A82] shrink-0" />
              <span className="hidden sm:inline">كيف تلعب؟</span>
            </button>
          )}

          {showChat && onToggleChat && (
            <button
              type="button"
              onClick={() => {
                sound.click();
                onToggleChat();
              }}
              aria-label={isChatOpen ? 'إغلاق دردشة الغرفة' : 'فتح دردشة الغرفة'}
              aria-expanded={isChatOpen}
              title="دردشة الغرفة"
              className={`relative min-h-[34px] sm:min-h-[38px] min-w-[34px] sm:min-w-[38px] px-2 sm:px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82] ${
                isChatOpen
                  ? 'border-[#C9444F]/60 bg-[#B83842] text-white'
                  : 'border-white/[0.09] bg-[#1B1E26] hover:border-white/[0.18] hover:bg-[#222630] text-[#D7DBE4] hover:text-[#ECEEF2]'
              }`}
            >
              <MessageCircle
                className={`w-4 h-4 shrink-0 ${isChatOpen ? 'text-white' : 'text-[#B4BAC6]'}`}
              />
              <span className="hidden md:inline">الدردشة</span>
              {unreadChatCount > 0 && !isChatOpen && (
                <span className="md:static absolute -top-1.5 -left-1.5 md:top-auto md:left-auto min-w-[18px] h-[18px] px-1 rounded-full bg-[#B83842] ring-2 ring-[#121418] md:ring-0 text-white text-[10px] font-black flex items-center justify-center tabular-nums shrink-0">
                  {unreadChatCount > 99 ? '99+' : unreadChatCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
            aria-pressed={!isMuted}
            title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className={`min-h-[34px] sm:min-h-[38px] min-w-[34px] sm:min-w-[38px] px-2 sm:px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82] cursor-pointer ${
              isMuted
                ? 'border-white/[0.08] bg-[#1B1E26] text-[#8B93A2] hover:text-[#ECEEF2] hover:border-white/[0.16]'
                : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/16'
            }`}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0 text-emerald-300" />
            )}
            <span className="hidden sm:inline">{isMuted ? 'صامت' : 'الصوت'}</span>
          </button>

          {inRoom && onLeaveRoom && (
            confirmLeave ? (
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#B83842]/45 bg-[#2A1C20] p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLeave(false);
                    onLeaveRoom();
                  }}
                  className="min-h-[28px] sm:min-h-[30px] px-2 sm:px-2.5 rounded-lg bg-[#B83842] hover:bg-[#C9444F] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>تأكيد</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLeave(false)}
                  aria-label="إلغاء المغادرة"
                  className="min-h-[28px] sm:min-h-[30px] min-w-[28px] sm:min-w-[30px] rounded-lg bg-[#1B1E26] hover:bg-[#222630] text-[#B4BAC6] hover:text-[#ECEEF2] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.click();
                  setConfirmLeave(true);
                }}
                aria-label="مغادرة الغرفة"
                title="مغادرة الغرفة"
                className="min-h-[34px] sm:min-h-[38px] min-w-[34px] sm:min-w-[38px] px-2 sm:px-3 rounded-xl border border-white/[0.09] bg-[#1B1E26] text-[#B4BAC6] hover:border-[#B83842]/45 hover:bg-[#261B1F] hover:text-[#F4D6D9] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A82] cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0 text-[#E07A82]" />
                <span className="hidden min-[400px]:inline">مغادرة</span>
              </button>
            )
          )}
        </div>
      </div>
    </header>
  );
}
