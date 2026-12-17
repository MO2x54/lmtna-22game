import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Undo2 } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string | number | null;
  onReturnToLobby?: () => Promise<void> | void;
  returnLabel?: string;
  title?: string;
  description?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isRecovering: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    isRecovering: false,
  };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true, isRecovering: false };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught render error:', error, info);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, isRecovering: false });
    }
  }

  private handleReturnToLobby = async () => {
    if (this.state.isRecovering) return;
    if (this.props.onReturnToLobby) {
      this.setState({ isRecovering: true });
      try {
        await Promise.resolve(this.props.onReturnToLobby());
      } catch (err) {
        console.error('Failed during ErrorBoundary recovery action:', err);
      } finally {
        this.setState({ hasError: false, isRecovering: false });
      }
      return;
    }
    this.setState({ hasError: false, isRecovering: false });
  };

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.props.title ?? 'حدث خطأ غير متوقع أثناء العرض';
    const description =
      this.props.description ??
      'تم إيقاف هذا الجزء مؤقتاً لحماية الصفحة من التوقف. يمكنك العودة للوبي أو إعادة تحميل الصفحة.';
    const returnLabel = this.props.returnLabel ?? 'العودة للوبي';

    return (
      <div
        dir="rtl"
        role="alert"
        className="w-full max-w-lg mx-auto my-8 sm:my-14 px-4"
      >
        <div className="rounded-3xl bg-[#1B1E26] border border-[#C9444F]/35 p-6 sm:p-8 text-center space-y-5 shadow-2xl shadow-black/50">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#B83842]/15 border border-[#C9444F]/35 text-[#E07A82] flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#ECEEF2]">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-[#B4BAC6] leading-relaxed">
              {description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={this.state.isRecovering}
              onClick={() => void this.handleReturnToLobby()}
              className="min-h-[44px] px-5 rounded-2xl bg-[#B83842] hover:bg-[#C9444F] disabled:opacity-60 text-[#FAFBFD] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Undo2 className="w-4 h-4 shrink-0" />
              <span>
                {this.state.isRecovering ? 'جاري العودة للوبي...' : returnLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-4 rounded-2xl bg-[#16191F] hover:bg-[#222630] border border-white/[0.1] text-[#D6DBE4] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>تحديث الصفحة</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
