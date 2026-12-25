import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info } from 'lucide-react';
import { useStore } from '../store/useStore';

export const ToastContainer: React.FC = () => {
  const { toasts } = useStore();

  return (
    <div
      className="pointer-events-none fixed right-0 bottom-24 left-0 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-28"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 460, damping: 28 }}
            className="flex items-center gap-2 rounded-full bg-[#F05206] px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_12px_30px_-8px_rgba(240,82,6,0.55)] ring-1 ring-white/25"
          >
            {toast.variant === 'info' ? (
              <Info className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
