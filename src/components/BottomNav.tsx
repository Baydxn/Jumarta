import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../store/useStore';
import type { TabId } from '../types';

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'categories', label: 'Categories', icon: LayoutGrid },
  { id: 'cart', label: 'Cart', icon: ShoppingBag },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'account', label: 'Account', icon: User },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, cartCount, wishlist, unreadMessagesCount, selectedItemId } = useStore();
  const [poppedTab, setPoppedTab] = useState<TabId | null>(null);

  const handlePress = (id: TabId) => {
    setPoppedTab(id);
    setActiveTab(id);
    window.setTimeout(() => {
      setPoppedTab((curr) => (curr === id ? null : curr));
    }, 450);
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="pointer-events-none fixed right-0 bottom-3 left-0 z-40 flex justify-center px-3 sm:bottom-5"
    >
      <div className="glass-dock pointer-events-auto flex w-full max-w-[440px] items-center justify-between rounded-[2rem] px-2 py-2 sm:max-w-[480px] sm:px-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id && !selectedItemId;
          const isPopped = poppedTab === id;
          const badge =
            id === 'cart'
              ? cartCount
              : id === 'wishlist'
              ? wishlist.length
              : id === 'account'
              ? unreadMessagesCount
              : 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => handlePress(id)}
              aria-current={isActive ? 'page' : undefined}
              className="group relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 focus:outline-none"
            >
              {/* Animated sliding bubble indicator */}
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-bubble"
                  transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                  className="absolute inset-x-1 inset-y-0.5 rounded-2xl bg-[#FFF2EC]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-[#F05206]/15"
                />
              )}

              <motion.span
                key={isPopped ? `${id}-pop` : id}
                initial={isPopped ? { scale: 0.78, y: 2 } : false}
                animate={
                  isPopped
                    ? { scale: [0.8, 1.28, 0.94, 1.06], y: [2, -5, 1, -1] }
                    : { scale: isActive ? 1.06 : 1, y: isActive ? -1 : 0 }
                }
                transition={{ duration: 0.42, ease: [0.34, 1.56, 0.64, 1] }}
                className="relative z-10 flex items-center justify-center"
              >
                <Icon
                  className={`h-[24px] w-[24px] transition-colors duration-200 sm:h-[25px] sm:w-[25px] ${
                    isActive
                      ? 'text-[#F05206]'
                      : 'text-neutral-500 group-hover:text-neutral-800'
                  }`}
                  strokeWidth={isActive ? 2.4 : 1.9}
                />

                {badge > 0 && (
                  <motion.span
                    key={badge}
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    className={`absolute -top-1.5 -right-2.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white ring-2 ring-white ${
                      id === 'wishlist' ? 'bg-neutral-900' : 'bg-[#F05206]'
                    }`}
                  >
                    {badge > 9 ? '9+' : badge}
                  </motion.span>
                )}
              </motion.span>

              <span
                className={`relative z-10 text-[10.5px] tracking-tight transition-colors ${
                  isActive ? 'font-bold text-[#F05206]' : 'font-medium text-neutral-500'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
