import { CheckCircle2, Database, Laptop, Wifi, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { RealtimeConnectionStatus } from '../lib/firebaseConfig';
import type { ConnectionMode } from '../types/game';

interface FirebaseSetupModalProps {
  isOpen: boolean;
  mode: ConnectionMode;
  connectionStatus: RealtimeConnectionStatus;
  onClose: () => void;
}

export function FirebaseSetupModal({
  isOpen,
  mode,
  connectionStatus,
  onClose,
}: FirebaseSetupModalProps) {
  const statusDescription =
    connectionStatus === 'connected'
      ? 'متصل الآن بـ Firebase Realtime Database (أونلاين بين الأجهزة المختلفة)'
      : connectionStatus === 'connecting'
        ? 'جارٍ الاتصال بـ Firebase Realtime Database...'
        : connectionStatus === 'disconnected'
          ? 'تم ضبط Firebase لكن الاتصال بالشبكة منقطع مؤقتاً — سيُعاد الاتصال تلقائياً'
          : 'الوضع التجريبي المحلي (Local Multi-Tab) — متغيرات Firebase غير مضبوطة بعد';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="firebase-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#161F33] border border-white/10 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-amber-400" />
                <h2
                  id="firebase-modal-title"
                  className="font-display font-bold text-lg text-white"
                >
                  حالة الاتصال وربط Firebase
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-white hover:bg-white/5 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Connection Status Card */}
            <div className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-4 flex items-start gap-3">
              {connectionStatus === 'connected' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : connectionStatus === 'disconnected' ? (
                <WifiOff className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              ) : mode === 'firebase' ? (
                <Wifi className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              ) : (
                <Laptop className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-white">الوضع النشط حالياً</p>
                <p className="text-xs text-slate-300 leading-relaxed">{statusDescription}</p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
              <p>
                لتفعيل اللعب الجماعي الحقيقي بين أجهزة مختلفة، أضف متغيرات بيئة مشروع Firebase
                Realtime Database التالية:
              </p>

              <pre
                dir="ltr"
                className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-3.5 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed"
              >
{`VITE_FIREBASE_API_KEY="..."
VITE_FIREBASE_AUTH_DOMAIN="..."
VITE_FIREBASE_DATABASE_URL="https://<project>-default-rtdb.firebaseio.com"
VITE_FIREBASE_PROJECT_ID="..."
VITE_FIREBASE_STORAGE_BUCKET="..."
VITE_FIREBASE_MESSAGING_SENDER_ID="..."
VITE_FIREBASE_APP_ID="..."`}
              </pre>

              <p className="text-xs text-slate-300">
                قواعد Realtime Database المقترحة للمسار <code dir="ltr" className="font-mono text-amber-300">rooms/$roomCode</code>:
              </p>

              <pre
                dir="ltr"
                className="rounded-2xl bg-[#0E1525] border border-white/[0.08] p-3.5 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed"
              >
{`{
  "rules": {
    "rooms": {
      "$roomCode": {
        ".read": true,
        ".write": true
      }
    }
  }
}`}
              </pre>

              <p className="text-xs text-slate-400">
                بمجرد ضبط المتغيرات وإعادة البناء، ينتقل التطبيق تلقائياً للّعب الأونلاين مع حفظ
                الغرف ومزامنة كل الألعاب ونقل الهوست تلقائياً عند انقطاع الاتصال.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#0D1321] font-display font-bold text-sm cursor-pointer transition-colors"
              >
                فهمت
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
