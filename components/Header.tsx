import { Info, LogOut, Volume2, VolumeX, WifiOff } from 'lucide-react';
import type { RealtimeConnectionStatus } from '../lib/firebaseConfig';
import type { GameId } from '../types/game';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  inRoom: boolean;
  activeGameId?: GameId | null;
  isMuted: boolean;
  connectionStatus: RealtimeConnectionStatus;
  onOpenGameGuide?: (gameId: GameId) => void;
  onToggleMute: () => void;
  onLeaveRoom?: () => void;
}

export function Header({
  inRoom,
  activeGameId,
  isMuted,
  connectionStatus,
  onOpenGameGuide,
  onToggleMute,
  onLeaveRoom,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0D1321]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        <BrandLogo size="sm" />

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {inRoom && connectionStatus === 'disconnected' && (
            <span
              role="status"
              className="min-h-[38px] px-3 rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="hidden sm:inline">إعادة الاتصال...</span>
            </span>
          )}

          {activeGameId && onOpenGameGuide && (
            <button
              type="button"
              onClick={() => onOpenGameGuide(activeGameId)}
              aria-label="كيف تلعب؟"
              title="تعليمات اللعبة وقواعدها"
              className="min-h-[42px] px-3 sm:px-3.5 rounded-xl border border-amber-400/35 bg-amber-400/12 hover:bg-amber-400/20 text-amber-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <Info className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="hidden xs:inline sm:inline">كيف تلعب؟</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
            aria-pressed={!isMuted}
            title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer ${
              isMuted
                ? 'border-white/[0.08] bg-[#161F33] text-slate-400 hover:text-white hover:border-white/20'
                : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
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
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[42px] px-3.5 sm:px-4 rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 hover:text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>مغادرة</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
