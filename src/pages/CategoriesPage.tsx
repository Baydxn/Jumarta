import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { useStore } from '../store/useStore';
import { ProductCard } from '../components/ProductCard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export const CategoriesPage: React.FC = () => {
  const { items, getVendor, categoryFilter, setCategoryFilter, searchQuery, setSearchQuery } = useStore();
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filteredItems = useMemo(() => {
    let list = items.filter((item) => {
      // Category pill filter
      if (categoryFilter === 'Physical Goods' && item.type !== 'physical') return false;
      if (categoryFilter === 'Services' && item.type !== 'service') return false;
      if (
        categoryFilter !== 'All' &&
        categoryFilter !== 'Physical Goods' &&
        categoryFilter !== 'Services' &&
        item.category !== categoryFilter
      ) {
        return false;
      }

      // Search filter
      if (!combinedQuery) return true;
      const vendor = getVendor(item.vendorId);
      return (
        item.title.toLowerCase().includes(combinedQuery) ||
        item.category.toLowerCase().includes(combinedQuery) ||
        item.type.toLowerCase().includes(combinedQuery) ||
        item.tags.some((t) => t.toLowerCase().includes(combinedQuery)) ||
        vendor.name.toLowerCase().includes(combinedQuery)
      );
    });

    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);

    return list;
  }, [items, getVendor, categoryFilter, combinedQuery, sortBy]);

  const clearFilters = () => {
    setCategoryFilter('All');
    setLocalSearch('');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 pt-4 pb-8 sm:px-5">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-3xl bg-gradient-to-br from-[#FFF2EC] via-white to-[#FFF7F3] p-4 ring-1 ring-[#F05206]/12 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F05206]/10 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide text-[#F05206] uppercase">
            <Sparkles className="h-3 w-3" /> All Categories
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-neutral-950">
            Discover Goods & Services
          </h1>
          <p className="text-xs text-neutral-500 sm:text-sm">
            {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'} ready to browse in our staggered marketplace view
          </p>
        </div>

        {/* Local Category Search Bar + Sort */}
        <div className="flex flex-col gap-2 sm:w-[340px]">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter inside categories..."
              className="h-10 w-full rounded-full border border-neutral-200 bg-white pr-9 pl-10 text-sm text-neutral-900 shadow-sm placeholder:text-neutral-400 focus:border-[#F05206] focus:ring-3 focus:ring-[#F05206]/10 focus:outline-none"
            />
            {(localSearch || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setLocalSearch('');
                  setSearchQuery('');
                }}
                aria-label="Clear filter"
                className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-neutral-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort items"
              className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 focus:border-[#F05206] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick-Filter Pills */}
      <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:-mx-5 sm:px-5">
        {CATEGORIES.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition sm:text-[13px] ${
                active
                  ? 'bg-[#F05206] text-white shadow-[0_8px_20px_-8px_rgba(240,82,6,0.65)]'
                  : 'border border-neutral-200 bg-white text-neutral-700 hover:border-[#F05206]/40 hover:bg-[#FFF2EC] hover:text-[#F05206]'
              }`}
            >
              {cat}
            </motion.button>
          );
        })}
      </div>

      {/* Active search chip */}
      {combinedQuery && (
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <span>
            Showing results for <strong className="text-neutral-900">“{combinedQuery}”</strong>
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="font-bold text-[#F05206] hover:underline"
          >
            Reset all
          </button>
        </div>
      )}

      {/* Masonry / Staggered Scattered Grid */}
      {filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-neutral-200 bg-neutral-50/70 px-6 py-16 text-center">
          <p className="text-base font-bold text-neutral-800">No items match your filters</p>
          <p className="mt-1 text-sm text-neutral-500">
            Try switching categories or clearing your search keywords.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-full bg-[#F05206] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-[#D94600]"
          >
            Show All Items
          </button>
        </div>
      ) : (
        <div className="masonry-grid">
          {filteredItems.map((item) => (
            <div key={item.id} className="masonry-item">
              <ProductCard item={item} variant="masonry" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
