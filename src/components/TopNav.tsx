import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Briefcase,
  CheckCheck,
  Clock,
  MessageSquare,
  Package,
  Search,
  Sparkles,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import { CATEGORIES, TRENDING_SEARCHES, formatPrice } from '../data/catalog';
import { useStore } from '../store/useStore';
import type { NotificationItem } from '../types';

export const TopNav: React.FC = () => {
  const {
    items,
    getVendor,
    searchQuery,
    setSearchQuery,
    recentSearches,
    addRecentSearch,
    openItem,
    setActiveTab,
    notifications,
    unreadNotificationsCount,
    isNotificationOpen,
    setNotificationOpen,
    markNotificationRead,
    markAllNotificationsRead,
  } = useStore();

  const [focused, setFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notifWrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target as Node)) {
        setNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [setNotificationOpen]);

  // Predictive autocomplete tailored to customer intent
  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { items: [], categories: [], intentHints: [] as string[] };

    const matchingItems = items.filter((item) => {
      const vendor = getVendor(item.vendorId);
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        vendor.name.toLowerCase().includes(q)
      );
    }).slice(0, 6);

    const matchingCategories = CATEGORIES.filter(
      (c) => c !== 'All' && c.toLowerCase().includes(q)
    ).slice(0, 3);

    const intentHints: string[] = [];
    if (['clean', 'fix', 'repair', 'book', 'service', 'hire', 'ac', 'design', 'photo'].some((w) => q.includes(w))) {
      intentHints.push(`Book "${searchQuery.trim()}" services`);
    }
    if (['cheap', 'deal', 'sale', 'discount', 'offer'].some((w) => q.includes(w))) {
      intentHints.push('Explore today’s Flash Sales & Top Deals');
    }

    return { items: matchingItems, categories: matchingCategories, intentHints };
  }, [searchQuery, items, getVendor]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    addRecentSearch(q);
    setFocused(false);
    inputRef.current?.blur();
    setActiveTab('categories', { category: 'All' });
  };

  const handleSelectQuery = (q: string) => {
    setSearchQuery(q);
    addRecentSearch(q);
    setFocused(false);
    setActiveTab('categories', { category: 'All' });
  };

  const handleNotificationClick = (n: NotificationItem) => {
    markNotificationRead(n.id);
    setNotificationOpen(false);
    if (n.targetItemId) {
      openItem(n.targetItemId);
    } else if (n.targetTab) {
      setActiveTab(n.targetTab, { subView: n.targetSubView });
    }
  };

  const renderNotifIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'order':
        return <Package className="h-4 w-4 text-[#F05206]" />;
      case 'service':
        return <Briefcase className="h-4 w-4 text-emerald-600" />;
      case 'message':
        return <MessageSquare className="h-4 w-4 text-sky-600" />;
      default:
        return <Tag className="h-4 w-4 text-[#F05206]" />;
    }
  };

  return (
    <header className="fixed top-0 right-0 left-0 z-50 border-b border-neutral-100/90 bg-white/92 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2.5 px-3 sm:gap-3.5 sm:px-5">
        {/* Long Google-style Search Bar — NO store name */}
        <div ref={searchWrapRef} className="relative flex-1">
          <form
            onSubmit={handleSubmit}
            className={`flex h-11 w-full items-center rounded-full border bg-neutral-50/90 px-3.5 transition-all duration-200 sm:px-4 ${
              focused
                ? 'border-[#F05206]/60 bg-white shadow-[0_6px_24px_-6px_rgba(240,82,6,0.22)] ring-4 ring-[#F05206]/10'
                : 'border-neutral-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.06)] hover:border-neutral-300 hover:bg-white'
            }`}
          >
            <Search
              className={`mr-2.5 h-[19px] w-[19px] shrink-0 transition-colors ${
                focused ? 'text-[#F05206]' : 'text-neutral-400'
              }`}
              strokeWidth={2.2}
            />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, brands, or book a service..."
              className="w-full bg-transparent text-[14.5px] font-medium text-neutral-900 placeholder:font-normal placeholder:text-neutral-400 focus:outline-none"
              aria-label="Search marketplace"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  inputRef.current?.focus();
                }}
                className="ml-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          {/* Predictive Autocomplete Dropdown */}
          <AnimatePresence>
            {focused && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.99 }}
                transition={{ duration: 0.16 }}
                className="absolute top-[calc(100%+8px)] right-0 left-0 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-neutral-100 bg-white p-2 shadow-[0_18px_48px_-12px_rgba(15,23,42,0.18)]"
              >
                {!searchQuery.trim() ? (
                  <div className="space-y-3 p-2">
                    {recentSearches.length > 0 && (
                      <div>
                        <p className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                          <Clock className="h-3.5 w-3.5" /> Recent Searches
                        </p>
                        <div className="flex flex-wrap gap-1.5 px-1">
                          {recentSearches.map((rs) => (
                            <button
                              key={rs}
                              type="button"
                              onClick={() => handleSelectQuery(rs)}
                              className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
                            >
                              {rs}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                        <TrendingUp className="h-3.5 w-3.5 text-[#F05206]" /> Trending Now
                      </p>
                      <div className="space-y-0.5">
                        {TRENDING_SEARCHES.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => handleSelectQuery(term)}
                            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-neutral-700 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
                          >
                            <Search className="h-3.5 w-3.5 text-neutral-400" />
                            <span>{term}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 p-1">
                    {suggestions.intentHints.map((hint) => (
                      <button
                        key={hint}
                        type="button"
                        onClick={() => {
                          setFocused(false);
                          setActiveTab('categories', {
                            category: hint.includes('Book') ? 'Services' : 'All',
                          });
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl bg-[#FFF2EC] px-3 py-2 text-left text-sm font-semibold text-[#F05206] transition hover:bg-[#FFE5D6]"
                      >
                        <Sparkles className="h-4 w-4 shrink-0" />
                        <span>{hint}</span>
                      </button>
                    ))}

                    {suggestions.categories.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 px-2 py-1">
                        {suggestions.categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setFocused(false);
                              setSearchQuery('');
                              setActiveTab('categories', { category: cat });
                            }}
                            className="rounded-full border border-[#F05206]/25 bg-white px-3 py-1 text-xs font-semibold text-[#F05206] transition hover:bg-[#F05206] hover:text-white"
                          >
                            in {cat}
                          </button>
                        ))}
                      </div>
                    )}

                    {suggestions.items.length > 0 ? (
                      <div className="divide-y divide-neutral-50">
                        {suggestions.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              addRecentSearch(item.shortTitle);
                              setFocused(false);
                              openItem(item.id);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-neutral-50"
                          >
                            <img
                              src={item.image}
                              alt={item.shortTitle}
                              className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-neutral-100"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-neutral-900">
                                {item.title}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-neutral-500">
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                    item.type === 'service'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-orange-50 text-[#F05206]'
                                  }`}
                                >
                                  {item.type === 'service' ? 'Service' : item.category}
                                </span>
                                <span className="font-bold text-neutral-900">
                                  {formatPrice(item.price)}
                                </span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="px-4 py-6 text-center">
                        <p className="text-sm font-semibold text-neutral-700">
                          No instant matches for “{searchQuery}”
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-400">
                          Try “headphones”, “cleaning”, “coffee”, or “design”
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Notification Bell with Badge */}
        <div ref={notifWrapRef} className="relative shrink-0">
          <motion.button
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={() => setNotificationOpen(!isNotificationOpen)}
            className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition ${
              isNotificationOpen
                ? 'border-[#F05206] bg-[#FFF2EC] text-[#F05206]'
                : 'border-neutral-200/80 bg-neutral-50/90 text-neutral-700 hover:border-[#F05206]/40 hover:bg-[#FFF2EC] hover:text-[#F05206]'
            }`}
            aria-label="Notifications"
          >
            <Bell className="h-[21px] w-[21px]" strokeWidth={2.1} />
            {unreadNotificationsCount > 0 && (
              <span className="animate-badge-pulse absolute -top-0.5 -right-0.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#F05206] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </motion.button>

          {/* Slide-down Notifications Panel */}
          <AnimatePresence>
            {isNotificationOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="fixed top-[72px] right-3 left-3 z-50 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] sm:absolute sm:top-[calc(100%+10px)] sm:right-0 sm:left-auto sm:w-[370px]"
              >
                <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-neutral-900">Alerts & Updates</h3>
                    {unreadNotificationsCount > 0 && (
                      <span className="rounded-full bg-[#FFF2EC] px-2 py-0.5 text-[11px] font-bold text-[#F05206]">
                        {unreadNotificationsCount} new
                      </span>
                    )}
                  </div>
                  {unreadNotificationsCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="flex items-center gap-1 text-xs font-semibold text-[#F05206] transition hover:text-[#D94600]"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-[60vh] divide-y divide-neutral-50 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-sm text-neutral-400">
                      You’re all caught up!
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-neutral-50 ${
                          !n.read ? 'bg-[#FFF8F4]' : 'bg-white'
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            n.type === 'service'
                              ? 'bg-emerald-50'
                              : n.type === 'message'
                              ? 'bg-sky-50'
                              : 'bg-[#FFF2EC]'
                          }`}
                        >
                          {renderNotifIcon(n.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-[13.5px] font-bold text-neutral-900">
                              {n.title}
                            </p>
                            {!n.read && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#F05206]" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-neutral-600">
                            {n.message}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-neutral-400">
                            {n.time}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
