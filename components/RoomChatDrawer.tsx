import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { getAvatarById } from '../data/avatars';
import type { RoomChatMessage } from '../types/game';

const MAX_CHAT_LENGTH = 200;

interface RoomChatDrawerProps {
  messages: RoomChatMessage[];
  currentPlayerId: string;
  isInGame: boolean;
  isOpen: boolean;
  unreadCount: number;
  onOpenChange: (open: boolean) => void;
  onSendMessage: (text: string) => Promise<void> | void;
}

function formatShortTime(timestamp: number): string {
  if (!timestamp || !Number.isFinite(timestamp)) return '';
  try {
    return new Date(timestamp).toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    const d = new Date(timestamp);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export const RoomChatDrawer: React.FC<RoomChatDrawerProps> = ({
  messages,
  currentPlayerId,
  isInGame,
  isOpen,
  unreadCount: _unreadCount,
  onOpenChange,
  onSendMessage,
}) => {
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto-scroll to bottom on new messages while open
  useEffect(() => {
    if (!isOpen) return;
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [isOpen, messages.length]);

  // Focus input on desktop when opening & allow Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const timer =
      window.innerWidth >= 768
        ? window.setTimeout(() => inputRef.current?.focus(), 60)
        : null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  const trimmedDraft = draft.trim();
  const canSend = trimmedDraft.length > 0 && !isSending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    inputRef.current?.focus({ preventScroll: true });
    const text = draft.trim().slice(0, MAX_CHAT_LENGTH);
    if (!text || isSending) return;
    setIsSending(true);
    setDraft('');
    try {
      await onSendMessage(text);
    } finally {
      setIsSending(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop when chat panel is open */}
      <div
        aria-hidden="true"
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 z-40 bg-black/50 md:bg-black/25 backdrop-blur-[1px]"
      />

      <div
        className={`fixed inset-x-3 sm:inset-x-auto sm:left-4 lg:left-6 z-50 flex flex-col items-stretch sm:items-start ${
          isInGame ? 'top-[52px] sm:top-[60px]' : 'top-[62px] sm:top-[70px]'
        }`}
        dir="rtl"
      >
        {/* Top-anchored overlay chat panel (never overlaps bottom input/action bars when closed) */}
        <div
          role="dialog"
          aria-label="دردشة الغرفة"
          className="w-full sm:w-[min(370px,calc(100vw-32px))] h-[min(calc(100dvh-76px),460px)] rounded-2xl border border-white/[0.11] bg-[#1B1E26]/98 backdrop-blur-xl shadow-2xl shadow-black/50 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/[0.08] bg-[#222630] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#B83842]/16 border border-[#B83842]/30 flex items-center justify-center text-[#E07A82] shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-[#ECEEF2] leading-tight truncate">
                  دردشة الغرفة
                </h3>
                <p className="text-[11px] font-semibold text-[#8B93A2] truncate">
                  {messages.length > 0
                    ? `${messages.length} رسالة في الجلسة`
                    : 'تواصل سريع مع لاعبي الغرفة'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="إغلاق الدردشة"
              className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[#B4BAC6] hover:text-[#ECEEF2] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages list */}
          <div
            ref={listRef}
            className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5 scroll-smooth"
          >
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 text-[#8B93A2]">
                <MessageCircle className="w-9 h-9 text-[#4A5160] mb-2" />
                <p className="text-sm font-bold text-[#D7DBE4]">لا توجد رسائل بعد</p>
                <p className="text-xs text-[#8B93A2] mt-1">
                  ابدأ المحادثة مع باقي اللاعبين هنا!
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.playerId === currentPlayerId;
                const avatar = getAvatarById(msg.senderAvatarId);
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${
                      isMine ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg bg-gradient-to-br ${avatar.bgClass} border border-white/12 flex items-center justify-center text-sm shrink-0`}
                      title={msg.senderName}
                    >
                      {avatar.emoji}
                    </div>
                    <div
                      className={`max-w-[78%] rounded-2xl px-3 py-2 border ${
                        isMine
                          ? 'bg-[#B83842]/88 border-[#C9444F]/40 text-white rounded-br-md'
                          : 'bg-[#222630] border-white/[0.08] text-[#ECEEF2] rounded-bl-md'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span
                          className={`text-[11px] font-black truncate ${
                            isMine ? 'text-[#F6DADE]' : 'text-[#E07A82]'
                          }`}
                        >
                          {isMine ? 'أنت' : msg.senderName}
                        </span>
                        <span
                          className={`text-[10px] font-semibold tabular-nums shrink-0 ${
                            isMine ? 'text-white/75' : 'text-[#8B93A2]'
                          }`}
                        >
                          {formatShortTime(msg.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] font-medium leading-relaxed break-words whitespace-pre-wrap">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Input composer */}
          <form
            onSubmit={handleSubmit}
            autoComplete="off"
            className="p-2.5 border-t border-white/[0.08] bg-[#222630] shrink-0"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-autocomplete="none"
                data-form-type="other"
                data-lpignore="true"
                data-1p-ignore="true"
                value={draft}
                onChange={(e) => setDraft(e.target.value.slice(0, MAX_CHAT_LENGTH))}
                maxLength={MAX_CHAT_LENGTH}
                placeholder="اكتب رسالة للغرفة..."
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#16191F] border border-white/[0.1] focus:border-[#C9444F]/65 focus:outline-none text-xs sm:text-sm text-[#ECEEF2] placeholder:text-[#7E8696]"
              />
              <button
                type="submit"
                onMouseDown={(e) => e.preventDefault()}
                onPointerDown={(e) => e.preventDefault()}
                disabled={!canSend}
                aria-label="إرسال الرسالة"
                className="w-10 h-10 rounded-xl bg-[#B83842] hover:bg-[#C9444F] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            {draft.length >= 150 && (
              <div className="mt-1 flex justify-end">
                <span
                  className={`text-[10px] font-bold tabular-nums ${
                    draft.length >= MAX_CHAT_LENGTH ? 'text-[#E07A82]' : 'text-[#8B93A2]'
                  }`}
                >
                  {draft.length}/{MAX_CHAT_LENGTH}
                </span>
              </div>
            )}
          </form>
        </div>
      </div>
    </>
  );
};
