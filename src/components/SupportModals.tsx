import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Headphones, MessageCircle, Send, X } from 'lucide-react';
import { useStore } from '../store/useStore';

const QUICK_REPLIES = [
  'Where is my order?',
  'How do service bookings work?',
  'Do you have a promo code?',
];

export const SupportModals: React.FC = () => {
  const {
    isLiveChatOpen,
    setLiveChatOpen,
    isWhatsAppOpen,
    setWhatsAppOpen,
    supportMessages,
    sendSupportMessage,
  } = useStore();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [supportMessages, isLiveChatOpen]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendSupportMessage(trimmed);
    setInput('');
  };

  return (
    <>
      {/* Live Chat Support Modal */}
      <AnimatePresence>
        {isLiveChatOpen && (
          <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              className="flex h-[78vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-[560px] sm:max-w-md sm:rounded-3xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between bg-[#F05206] px-5 py-4 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                    <Headphones className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Live Customer Care</h3>
                    <p className="flex items-center gap-1.5 text-xs text-white/85">
                      <span className="h-2 w-2 rounded-full bg-emerald-300" /> Online now • Replies in ~1 min
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveChatOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
                  aria-label="Close live chat"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-neutral-50 p-4">
                {supportMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed shadow-sm ${
                        m.sender === 'user'
                          ? 'rounded-br-sm bg-[#F05206] text-white'
                          : 'rounded-bl-sm bg-white text-neutral-800 ring-1 ring-neutral-100'
                      }`}
                    >
                      <p>{m.text}</p>
                      <p
                        className={`mt-1 text-[10px] ${
                          m.sender === 'user' ? 'text-white/75' : 'text-neutral-400'
                        }`}
                      >
                        {m.timestamp}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              {/* Quick replies */}
              <div className="flex gap-1.5 overflow-x-auto border-t border-neutral-100 bg-white px-3 pt-2.5 pb-1 no-scrollbar">
                {QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => sendMessage(qr)}
                    className="shrink-0 rounded-full border border-[#F05206]/25 bg-[#FFF2EC] px-3 py-1 text-xs font-semibold text-[#F05206] transition hover:bg-[#F05206] hover:text-white"
                  >
                    {qr}
                  </button>
                ))}
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="flex items-center gap-2 bg-white p-3"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your message..."
                  className="h-11 flex-1 rounded-full bg-neutral-100 px-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:ring-2 focus:ring-[#F05206]/30 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F05206] text-white shadow-md transition hover:bg-[#D94600]"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* WhatsApp Direct Messaging Modal */}
      <AnimatePresence>
        {isWhatsAppOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between bg-[#25D366] px-5 py-4 text-white">
                <div className="flex items-center gap-2.5">
                  <MessageCircle className="h-6 w-6" />
                  <h3 className="text-base font-bold">WhatsApp Support</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setWhatsAppOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
                  aria-label="Close WhatsApp dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4 p-5 text-center">
                <p className="text-sm leading-relaxed text-neutral-600">
                  Prefer chatting on WhatsApp? Message our concierge desk directly for quick order help, service reschedules, or bulk requests.
                </p>
                <div className="rounded-2xl bg-neutral-50 p-3 text-sm font-bold text-neutral-900">
                  +1 (555) 019-2834 <span className="block text-xs font-medium text-neutral-400">Placeholder support number — replace anytime</span>
                </div>
                <a
                  href={`https://wa.me/15550192834?text=${encodeURIComponent('Hi Jumarta Support! I need help with my account/order.')}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setWhatsAppOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 text-sm font-bold text-white shadow-md transition hover:brightness-95"
                >
                  Open WhatsApp Chat
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
