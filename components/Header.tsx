import { Info, Laptop, LogOut, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import type { RealtimeConnectionStatus } from '../lib/firebaseConfig';
import type { GameId } from '../types/game';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  inRoom: boolean;
  activeGameId?: GameId | null;
  isMuted: boolean;
  connectionStatus: RealtimeConnectionStatus;
  onOpenConnectionInfo: () => void;
  onOpenGameGuide?: (gameId: GameId) => void;
  onToggleMute: () => void;
  onLeaveRoom?: () => void;
}

export function Header({
  inRoom,
  activeGameId,
  isMuted,
  connectionStatus,
  onOpenConnectionInfo,
  onOpenGameGuide,
  onToggleMute,
  onLeaveRoom,
}: HeaderProps) {
  const statusConfig =
    connectionStatus === 'connected'
      ? {
          label: 'أونلاين · Firebase',
          shortLabel: 'أونلاين',
          Icon: Wifi,
          className:
            'border-emerald-400/25 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400/45',
          iconClass: 'text-emerald-400',
        }
      : connectionStatus === 'connecting'
        ? {
            label: 'جارٍ الاتصال بـ Firebase...',
            shortLabel: 'يتصل...',
            Icon: Wifi,
            className:
              'border-amber-400/25 bg-amber-400/10 text-amber-200 hover:border-amber-400/45',
            iconClass: 'text-amber-300',
          }
        : connectionStatus === 'disconnected'
          ? {
              label: 'انقطع الاتصال · جارٍ إعادة المحاولة',
              shortLabel: 'غير متصل',
              Icon: WifiOff,
              className:
                'border-rose-400/30 bg-rose-500/10 text-rose-200 hover:border-rose-400/50',
              iconClass: 'text-rose-400',
            }
          : {
              label: 'الوضع التجريبي المحلي',
              shortLabel: 'وضع تجريبي',
              Icon: Laptop,
              className:
                'border-white/[0.08] bg-[#161F33] text-slate-300 hover:text-white hover:border-white/20',
              iconClass: 'text-amber-400',
            };

  const StatusIcon = statusConfig.Icon;

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0D1321]/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        <BrandLogo size="sm" />

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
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
            onClick={onOpenConnectionInfo}
            title={statusConfig.label}
            aria-label={`حالة الاتصال: ${statusConfig.label}`}
            className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${statusConfig.className}`}
          >
            <StatusIcon className={`w-4 h-4 shrink-0 ${statusConfig.iconClass}`} />
            <span className="hidden sm:inline">{statusConfig.label}</span>
            <span className="sm:hidden">{statusConfig.shortLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
            title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="min-h-[42px] min-w-[42px] rounded-xl border border-white/[0.08] bg-[#161F33] text-slate-300 hover:text-white hover:border-white/20 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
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
