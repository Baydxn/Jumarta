import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Star, Zap } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { useStore } from '../store/useStore';
import type { CatalogItem } from '../types';
import { AddToCartStepper } from './AddToCartStepper';
import { SmartImage } from './BrandLoader';

interface ProductCardProps {
  item: CatalogItem;
  variant?: 'carousel' | 'grid' | 'masonry';
  showFlashBar?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  item,
  variant = 'grid',
  showFlashBar = false,
}) => {
  const { openItem, wishlist, toggleWishlist, getVendor, openBookingModal } = useStore();
  const vendor = getVendor(item.vendorId);
  const isSaved = wishlist.includes(item.id);

  const aspectClass =
    variant === 'masonry'
      ? item.masonryAspect === 'tall'
        ? 'aspect-[3/4]'
        : item.masonryAspect === 'portrait'
        ? 'aspect-[4/5]'
        : item.masonryAspect === 'wide'
        ? 'aspect-[4/3]'
        : 'aspect-square'
      : 'aspect-[4/4]';

  const soldPct =
    showFlashBar && item.flashStockLeft !== undefined && item.flashStockTotal
      ? Math.min(96, Math.round(((item.flashStockTotal - item.flashStockLeft) / item.flashStockTotal) * 100))
      : 0;

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      onClick={() => openItem(item.id)}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-neutral-100 bg-white shadow-[0_2px_14px_-6px_rgba(15,23,42,0.08)] transition-shadow hover:shadow-[0_14px_30px_-14px_rgba(240,82,6,0.2)] ${
        variant === 'carousel' ? 'w-[178px] shrink-0 sm:w-[205px]' : 'w-full'
      }`}
    >
      {/* Image area */}
      <div className="relative overflow-hidden bg-neutral-50">
        <SmartImage
          src={item.image}
          alt={item.title}
          wrapperClassName={`w-full ${aspectClass}`}
          className="transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top-left badge */}
        {item.badge && (
          <span
            className={`absolute top-2.5 left-2.5 inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wide uppercase shadow-sm ${
              item.type === 'service'
                ? 'bg-neutral-900/90 text-white backdrop-blur'
                : 'bg-[#F05206] text-white'
            }`}
          >
            {item.isFlashSale && <Zap className="h-2.5 w-2.5 fill-current" />}
            {item.badge}
          </span>
        )}

        {/* Wishlist toggle button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.78 }}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(item.id);
          }}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
            isSaved
              ? 'bg-white text-[#F05206] shadow-sm'
              : 'bg-white/80 text-neutral-600 hover:bg-white hover:text-[#F05206]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#F05206]' : ''}`} strokeWidth={2.2} />
        </motion.button>

        {/* Subtle service pill */}
        {item.type === 'service' && (
          <span className="absolute bottom-2 left-2 rounded-full bg-white/92 px-2 py-0.5 text-[10px] font-bold text-neutral-800 shadow-sm backdrop-blur">
            Service
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3">
        <div className="mb-1 flex items-center justify-between gap-1 text-[11px] text-neutral-400">
          <span className="truncate font-medium">{vendor.name}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-neutral-700">
            <Star className="h-3 w-3 fill-[#F05206] text-[#F05206]" />
            {item.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="line-clamp-2 text-[13.5px] leading-snug font-bold text-neutral-900 group-hover:text-[#F05206]">
          {item.title}
        </h3>

        {showFlashBar && item.flashStockLeft !== undefined && (
          <div className="mt-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#FFE5D6]">
              <div
                className="h-full rounded-full bg-[#F05206] transition-all duration-500"
                style={{ width: `${soldPct}%` }}
              />
            </div>
            <p className="mt-1 text-[10px] font-semibold text-[#F05206]">
              {item.flashStockLeft} left in flash drop
            </p>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <p className="text-[15.5px] leading-none font-extrabold text-neutral-950">
              {formatPrice(item.price)}
            </p>
            {item.originalPrice && (
              <p className="mt-0.5 text-[11px] font-medium text-neutral-400 line-through">
                {formatPrice(item.originalPrice)}
              </p>
            )}
          </div>

          {item.type === 'service' ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={(e) => {
                e.stopPropagation();
                openBookingModal(item.id);
              }}
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-full bg-[#F05206] px-3 text-[11px] font-extrabold text-white shadow-[0_6px_16px_-6px_rgba(240,82,6,0.65)] transition hover:bg-[#D94600]"
            >
              Book Service
            </motion.button>
          ) : (
            <AddToCartStepper itemId={item.id} size="sm" />
          )}
        </div>
      </div>
    </motion.article>
  );
};
