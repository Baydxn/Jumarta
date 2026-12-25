import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { SmartImage } from '../components/BrandLoader';
import { ProductCard } from '../components/ProductCard';

function useCountdown(initialSeconds: number) {
  const [left, setLeft] = useState(initialSeconds);
  useEffect(() => {
    const id = window.setInterval(() => {
      setLeft((s) => (s > 0 ? s - 1 : initialSeconds));
    }, 1000);
    return () => window.clearInterval(id);
  }, [initialSeconds]);
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  return {
    h: String(h).padStart(2, '0'),
    m: String(m).padStart(2, '0'),
    s: String(s).padStart(2, '0'),
  };
}

export const HomePage: React.FC = () => {
  const { openItem, setActiveTab, items, heroBanners, secondaryBanners, storyBanners } = useStore();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const timer = useCountdown(5 * 3600 + 42 * 60 + 18);

  const flashSales = useMemo(() => items.filter((i) => i.isFlashSale), [items]);
  const topDeals = useMemo(() => items.filter((i) => i.isTopDeal), [items]);
  const featuredServices = useMemo(
    () => items.filter((i) => i.isFeaturedService || i.type === 'service').slice(0, 8),
    [items]
  );
  const moreItems = useMemo(() => items.slice(0, 8), [items]);

  const safeSlide = heroBanners.length > 0 ? slide % heroBanners.length : 0;

  useEffect(() => {
    if (paused || heroBanners.length === 0) return;
    const id = window.setInterval(() => {
      setSlide((curr) => (curr + 1) % heroBanners.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [paused, heroBanners.length]);

  const activeBanner = heroBanners[safeSlide];

  const handleBannerRoute = (type: 'item' | 'category', id: string) => {
    if (type === 'item') openItem(id);
    else setActiveTab('categories', { category: id });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || heroBanners.length === 0) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) setSlide((curr) => (curr + 1) % heroBanners.length);
      else setSlide((curr) => (curr - 1 + heroBanners.length) % heroBanners.length);
    }
    touchStartX.current = null;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-3 pt-4 pb-6 sm:px-5 md:space-y-10">
      {/* 1. Hero Swipeable Carousel */}
      <section
        className="relative overflow-hidden rounded-[28px] bg-neutral-900 shadow-[0_18px_45px_-20px_rgba(240,82,6,0.35)]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        aria-label="Featured campaigns"
      >
        <div className="relative h-[240px] w-full sm:h-[310px] md:h-[360px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBanner.id}
              initial={{ opacity: 0.4, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.35, scale: 0.99 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              onClick={() => handleBannerRoute(activeBanner.targetType, activeBanner.targetId)}
              className="group absolute inset-0 cursor-pointer"
            >
              <SmartImage
                src={activeBanner.image}
                alt={activeBanner.title}
                loading="eager"
                wrapperClassName="h-full w-full"
                className="transition-transform duration-700 group-hover:scale-105"
              />
              <div
                className={`absolute inset-0 bg-gradient-to-r ${activeBanner.accentGradient}`}
              />

              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:justify-center sm:p-10 md:max-w-[62%]">
                <span className="mb-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F05206] px-3 py-1 text-[10.5px] font-extrabold tracking-wider text-white uppercase shadow-md">
                  <Sparkles className="h-3 w-3" />
                  {activeBanner.eyebrow}
                </span>
                <h1 className="text-[24px] leading-[1.12] font-extrabold tracking-tight text-white sm:text-[36px] md:text-[42px]">
                  {activeBanner.title}
                </h1>
                <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-white/85 sm:block">
                  {activeBanner.subtitle}
                </p>
                <div className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#F05206] shadow-lg transition group-hover:translate-x-1 group-hover:bg-[#FFF2EC] sm:text-sm">
                  {activeBanner.cta}
                  <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Desktop prev/next arrows */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlide((curr) => (curr - 1 + heroBanners.length) % heroBanners.length);
            }}
            aria-label="Previous slide"
            className="absolute top-1/2 left-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-neutral-900 shadow-md backdrop-blur transition hover:bg-white sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSlide((curr) => (curr + 1) % heroBanners.length);
            }}
            aria-label="Next slide"
            className="absolute top-1/2 right-3 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-neutral-900 shadow-md backdrop-blur transition hover:bg-white sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Slide indicator dots */}
          <div className="absolute right-4 bottom-3.5 flex items-center gap-1.5 sm:right-auto sm:bottom-5 sm:left-10">
            {heroBanners.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSlide(idx);
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === safeSlide ? 'w-7 bg-[#F05206]' : 'w-2 bg-white/60 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Flash Sales Row */}
      <section>
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EC] text-[#F05206]">
              <Zap className="h-5 w-5 fill-[#F05206]" />
            </span>
            <div>
              <h2 className="text-[18px] leading-tight font-extrabold text-neutral-950 sm:text-[20px]">
                Flash Sales
              </h2>
              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-[#F05206]">
                <span className="rounded bg-[#F05206] px-1.5 py-0.5 text-white tabular-nums">{timer.h}</span>:
                <span className="rounded bg-[#F05206] px-1.5 py-0.5 text-white tabular-nums">{timer.m}</span>:
                <span className="rounded bg-[#F05206] px-1.5 py-0.5 text-white tabular-nums">{timer.s}</span>
                <span className="ml-1 font-medium text-neutral-400">left</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('categories', { category: 'All' })}
            className="inline-flex items-center gap-1 rounded-full bg-[#FFF2EC] px-3.5 py-1.5 text-xs font-bold text-[#F05206] transition hover:bg-[#F05206] hover:text-white"
          >
            See all <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar -mx-3 flex gap-3.5 overflow-x-auto px-3 pb-2 sm:-mx-5 sm:px-5">
          {flashSales.map((item) => (
            <ProductCard key={item.id} item={item} variant="carousel" showFlashBar />
          ))}
        </div>
      </section>

      {/* 3. Top Deals Row */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EC] text-[#F05206]">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[18px] leading-tight font-extrabold text-neutral-950 sm:text-[20px]">
                Top Deals
              </h2>
              <p className="text-xs text-neutral-500">Highest-rated picks with major savings</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('categories', { category: 'Physical Goods' })}
            className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3.5 py-1.5 text-xs font-bold text-neutral-700 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
          >
            View all <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar -mx-3 flex gap-3.5 overflow-x-auto px-3 pb-2 sm:-mx-5 sm:px-5">
          {topDeals.map((item) => (
            <ProductCard key={item.id} item={item} variant="carousel" />
          ))}
        </div>
      </section>

      {/* 4. Featured Services Row */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-900 text-white">
              <Wrench className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-[18px] leading-tight font-extrabold text-neutral-950 sm:text-[20px]">
                Featured Services
              </h2>
              <p className="text-xs text-neutral-500">Book trusted pros, coaches & creatives</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('categories', { category: 'Services' })}
            className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3.5 py-1.5 text-xs font-bold text-neutral-700 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
          >
            All services <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar -mx-3 flex gap-3.5 overflow-x-auto px-3 pb-2 sm:-mx-5 sm:px-5">
          {featuredServices.map((item) => (
            <ProductCard key={item.id} item={item} variant="carousel" />
          ))}
        </div>
      </section>

      {/* 5. Secondary Molded/Rounded Campaign Banners */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {secondaryBanners.map((banner, idx) => (
          <motion.button
            key={banner.id}
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => handleBannerRoute(banner.targetType, banner.targetId)}
            className="group relative h-[185px] w-full overflow-hidden rounded-[2rem] text-left shadow-[0_14px_34px_-16px_rgba(15,23,42,0.22)] sm:h-[210px]"
          >
            <SmartImage
              src={banner.image}
              alt={banner.title}
              wrapperClassName="h-full w-full"
              className="transition-transform duration-700 group-hover:scale-105"
            />
            <div
              className={`absolute inset-0 bg-gradient-to-tr ${
                idx === 0
                  ? 'from-[#2A1002]/90 via-[#2A1002]/45 to-transparent'
                  : 'from-[#F05206]/92 via-[#F05206]/58 to-transparent'
              }`}
            />
            <div className="absolute inset-0 flex flex-col justify-between p-6 text-white">
              <span className="inline-flex w-fit rounded-full bg-white/20 px-3 py-1 text-[10.5px] font-extrabold tracking-wider uppercase backdrop-blur-md">
                {banner.badge}
              </span>
              <div>
                <h3 className="text-xl leading-tight font-extrabold sm:text-2xl">
                  {banner.title}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-white/90 sm:text-sm">
                  {banner.subtitle}
                </p>
              </div>
            </div>
          </motion.button>
        ))}
      </section>

      {/* 6. Circular Swipeable Story-Style Banner Carousel */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold text-neutral-950 sm:text-[19px]">
            Quick Picks
          </h2>
          <span className="text-xs font-medium text-neutral-400">Swipe to explore</span>
        </div>

        <div className="no-scrollbar -mx-3 flex gap-4 overflow-x-auto px-3 py-1 sm:-mx-5 sm:gap-5 sm:px-5">
          {storyBanners.map((story) => (
            <motion.button
              key={story.id}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => openItem(story.itemId)}
              className="group flex shrink-0 flex-col items-center gap-2 focus:outline-none"
            >
              <div
                className={`rounded-full p-[3px] transition-transform duration-300 group-hover:scale-105 ${
                  story.isNew
                    ? 'bg-gradient-to-tr from-[#F05206] via-[#FF8A3D] to-[#FFB380]'
                    : 'bg-neutral-200'
                }`}
              >
                <div className="rounded-full bg-white p-[2.5px]">
                  <SmartImage
                    src={story.image}
                    alt={story.label}
                    wrapperClassName="h-[68px] w-[68px] rounded-full sm:h-[78px] sm:w-[78px]"
                  />
                </div>
              </div>
              <span className="max-w-[78px] truncate text-xs font-semibold text-neutral-700 group-hover:text-[#F05206]">
                {story.label}
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* 7. Popular Goods & Services Grid */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[18px] font-extrabold text-neutral-950 sm:text-[20px]">
            Picked For You
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('categories', { category: 'All' })}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#F05206] hover:text-[#D94600]"
          >
            Browse all categories <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {moreItems.map((item) => (
            <ProductCard key={item.id} item={item} variant="grid" />
          ))}
        </div>
      </section>
    </div>
  );
};
