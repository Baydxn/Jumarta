import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { useStore } from '../store/useStore';

interface AddToCartStepperProps {
  itemId: string;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Signature Jumarta interactive control:
 * Starts as a sleek deep-orange (+) button.
 * Smoothly morphs/expands into a (- [qty] +) stepper when clicked.
 */
export const AddToCartStepper: React.FC<AddToCartStepperProps> = ({
  itemId,
  size = 'sm',
  className = '',
}) => {
  const { getItemQuantity, addToCart, decrementItemById } = useStore();
  const qty = getItemQuantity(itemId);

  const h = size === 'md' ? 'h-9' : 'h-8';
  const btnW = size === 'md' ? 'w-9' : 'w-8';

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 480, damping: 32 }}
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center overflow-hidden rounded-full bg-[#F05206] text-white shadow-[0_6px_16px_-6px_rgba(240,82,6,0.65)] ${h} ${className}`}
    >
      <AnimatePresence initial={false} mode="wait">
        {qty === 0 ? (
          <motion.button
            key="plus-only"
            type="button"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.16 }}
            whileTap={{ scale: 0.86 }}
            onClick={() => addToCart(itemId)}
            aria-label="Add to cart"
            className={`flex ${h} ${btnW} items-center justify-center transition hover:bg-[#D94600]`}
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.8} />
          </motion.button>
        ) : (
          <motion.div
            key="stepper"
            initial={{ opacity: 0, width: size === 'md' ? 36 : 32 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: size === 'md' ? 36 : 32 }}
            transition={{ type: 'spring', stiffness: 440, damping: 30 }}
            className="flex items-center"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.82 }}
              onClick={() => decrementItemById(itemId)}
              aria-label="Decrease quantity"
              className={`flex ${h} ${size === 'md' ? 'w-8' : 'w-7'} items-center justify-center transition hover:bg-[#D94600]`}
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2.8} />
            </motion.button>

            <motion.span
              key={qty}
              initial={{ scale: 0.65, y: -2 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 20 }}
              className="min-w-[22px] text-center text-[13px] font-extrabold tabular-nums select-none"
            >
              {qty}
            </motion.span>

            <motion.button
              type="button"
              whileTap={{ scale: 0.82 }}
              onClick={() => addToCart(itemId)}
              aria-label="Increase quantity"
              className={`flex ${h} ${size === 'md' ? 'w-8' : 'w-7'} items-center justify-center transition hover:bg-[#D94600]`}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
