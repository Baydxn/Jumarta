import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * Custom Jumarta U-Cart icon with spinning wheels/tires.
 * Directly inspired by the uploaded Jumarta logo mark.
 */
export const UCartIcon: React.FC<{ size?: number; color?: string; className?: string }> = ({
  size = 64,
  color = '#F05206',
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 110 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle speed lines behind the rolling cart */}
      <line
        x1="8"
        y1="38"
        x2="20"
        y2="38"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.55"
        className="animate-speed-line-1"
      />
      <line
        x1="12"
        y1="52"
        x2="24"
        y2="52"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.4"
        className="animate-speed-line-2"
      />

      {/* Cart body with letter "U" inside */}
      <g className="animate-cart-bounce">
        {/* Handle + Basket outline */}
        <path
          d="M16 18H28L35 58C35.8 62.6 39.8 66 44.5 66H78C82.4 66 86.2 63 87.3 58.7L94 31H31"
          stroke={color}
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Stylized bold letter "U" nestled inside the cart */}
        <path
          d="M50 38V49.5C50 55.2 54.6 59 60.5 59C66.4 59 71 55.2 71 49.5V38"
          stroke={color}
          strokeWidth="6.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Left Spinning Wheel / Tire */}
        <g className="animate-wheel-spin">
          <circle cx="44" cy="81" r="9.5" fill={color} />
          <circle cx="44" cy="81" r="4" fill="#ffffff" />
          <line x1="44" y1="71.5" x2="44" y2="75.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="44" y1="86.5" x2="44" y2="90.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* Right Spinning Wheel / Tire */}
        <g className="animate-wheel-spin">
          <circle cx="77" cy="81" r="9.5" fill={color} />
          <circle cx="77" cy="81" r="4" fill="#ffffff" />
          <line x1="77" y1="71.5" x2="77" y2="75.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="77" y1="86.5" x2="77" y2="90.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
};

/**
 * Full overlay loader: skeleton backdrop + custom U-cart spinning animation.
 */
export const BrandPageLoader: React.FC<{ visible: boolean }> = ({ visible }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="brand-loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-white/85 backdrop-blur-md"
          role="status"
          aria-live="polite"
        >
          {/* Underlying subtle skeleton grid behind the spinning U-cart */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-45">
            <div className="mx-auto max-w-6xl px-4 pt-20 pb-24">
              <div className="mb-5 h-44 w-full rounded-3xl skeleton-shimmer md:h-64" />
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2.5 rounded-2xl border border-neutral-100 bg-white p-3">
                    <div className="h-32 w-full rounded-xl skeleton-shimmer" />
                    <div className="h-3 w-3/4 rounded-full skeleton-shimmer" />
                    <div className="h-3 w-1/2 rounded-full skeleton-shimmer" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Centered custom U-cart spinning animation */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative z-10 flex flex-col items-center gap-3 rounded-3xl bg-white/95 px-8 py-6 shadow-[0_20px_60px_-15px_rgba(240,82,6,0.28)] ring-1 ring-orange-100"
          >
            <UCartIcon size={76} color="#F05206" />
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#F05206] [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#F05206] [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#F05206]" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * Image component with built-in skeleton shimmer placeholder and graceful fallback.
 */
interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  loading?: 'lazy' | 'eager';
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-neutral-100 ${wrapperClassName}`}>
      {!loaded && !failed && (
        <div className="absolute inset-0 skeleton-shimmer" aria-hidden="true" />
      )}
      {failed ? (
        <div className="flex h-full w-full items-center justify-center bg-[#FFF2EC] text-[#F05206]">
          <UCartIcon size={36} color="#F05206" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setFailed(true);
            setLoaded(true);
          }}
          className={`h-full w-full object-cover transition-all duration-500 ${
            loaded ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0'
          } ${className}`}
        />
      )}
    </div>
  );
};

/**
 * Product card skeleton placeholder for grids.
 */
export const SkeletonProductCard: React.FC = () => (
  <div className="overflow-hidden rounded-2xl border border-neutral-100 bg-white p-2.5">
    <div className="aspect-square w-full rounded-xl skeleton-shimmer" />
    <div className="mt-3 space-y-2 px-1">
      <div className="h-3 w-1/3 rounded-full skeleton-shimmer" />
      <div className="h-3.5 w-5/6 rounded-full skeleton-shimmer" />
      <div className="mt-2 flex items-center justify-between">
        <div className="h-4 w-16 rounded-full skeleton-shimmer" />
        <div className="h-8 w-8 rounded-full skeleton-shimmer" />
      </div>
    </div>
  </div>
);
