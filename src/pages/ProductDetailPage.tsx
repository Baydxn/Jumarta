import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  Heart,
  MessageSquare,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { useStore } from '../store/useStore';
import { SmartImage } from '../components/BrandLoader';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailPage: React.FC = () => {
  const {
    selectedItemId,
    closeItem,
    wishlist,
    toggleWishlist,
    followedVendorIds,
    toggleFollowVendor,
    startVendorChat,
    addToCart,
    bookService,
    reviews,
    addReview,
    showToast,
    setActiveTab,
    items,
    getItem,
    getVendor,
  } = useStore();

  const item = selectedItemId ? getItem(selectedItemId) : undefined;
  const vendor = item ? getVendor(item.vendorId) : undefined;

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    if (!item?.options) return {};
    const init: Record<string, string> = {};
    item.options.forEach((opt) => {
      init[opt.label] = opt.values[0];
    });
    return init;
  });

  // Service booking state
  const [selectedPkgId, setSelectedPkgId] = useState<string>(item?.servicePackages?.[0]?.id ?? '');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [bookingDate, setBookingDate] = useState<string>(tomorrow);
  const [bookingSlot, setBookingSlot] = useState<string>(item?.availableTimeSlots?.[0] ?? '10:00 AM');
  const [bookingNotes, setBookingNotes] = useState<string>('');

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const itemReviews = useMemo(
    () => (item ? reviews.filter((r) => r.itemId === item.id) : []),
    [item, reviews]
  );

  const relatedItems = useMemo(
    () =>
      item
        ? items.filter((i) => i.id !== item.id && (i.category === item.category || i.type === item.type)).slice(0, 4)
        : [],
    [item, items]
  );

  if (!item || !vendor) return null;

  const isSaved = wishlist.includes(item.id);
  const isFollowing = followedVendorIds.includes(vendor.id);
  const selectedPkg = item.servicePackages?.find((p) => p.id === selectedPkgId) ?? item.servicePackages?.[0];
  const displayPrice = item.type === 'service' && selectedPkg ? selectedPkg.price : item.price;

  const handlePrimaryAction = async () => {
    if (item.type === 'service') {
      const res = await bookService({
        itemId: item.id,
        packageId: selectedPkg?.id,
        packageName: selectedPkg?.name ?? 'Standard Service',
        price: displayPrice,
        date: bookingDate,
        timeSlot: bookingSlot,
        instructions: bookingNotes.trim() || undefined,
      });
      if (!res.ok) {
        showToast(res.message, 'info');
      } else {
        setActiveTab('account', { subView: 'orders' });
      }
    } else {
      addToCart(item.id, {
        selectedOptions: Object.keys(selectedOptions).length ? selectedOptions : undefined,
        unitPrice: item.price,
      });
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast('Link copied to share!', 'info');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    addReview(item.id, reviewRating, reviewComment);
    setReviewComment('');
    setReviewRating(5);
  };

  return (
    <div className="mx-auto max-w-5xl px-3 pt-3 pb-36 sm:px-5 sm:pb-32">
      {/* Top Action Bar */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={closeItem}
          className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3.5 py-2 text-xs font-bold text-neutral-800 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share item"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleWishlist(item.id)}
            aria-label="Save to wishlist"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
              isSaved
                ? 'bg-[#FFF2EC] text-[#F05206]'
                : 'bg-neutral-100 text-neutral-700 hover:bg-[#FFF2EC] hover:text-[#F05206]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#F05206]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
        {/* Left: Image Gallery */}
        <div className="space-y-3 md:col-span-6">
          <div className="relative overflow-hidden rounded-3xl bg-neutral-50 ring-1 ring-neutral-100">
            <SmartImage
              src={item.gallery[activeImageIdx] ?? item.image}
              alt={item.title}
              loading="eager"
              wrapperClassName="aspect-square w-full"
            />
            {item.badge && (
              <span
                className={`absolute top-3.5 left-3.5 rounded-full px-3 py-1 text-[11px] font-extrabold tracking-wide uppercase shadow-md ${
                  item.type === 'service' ? 'bg-neutral-900 text-white' : 'bg-[#F05206] text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
          </div>

          {item.gallery.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {item.gallery.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImageIdx(i)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    i === activeImageIdx
                      ? 'border-[#F05206] shadow-sm'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info, Options / Service Booking */}
        <div className="space-y-5 md:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  item.type === 'service'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-[#FFF2EC] text-[#F05206]'
                }`}
              >
                {item.type === 'service' ? 'Bookable Service' : item.category}
              </span>
              <span className="inline-flex items-center gap-1 text-neutral-700">
                <Star className="h-3.5 w-3.5 fill-[#F05206] text-[#F05206]" />
                {item.rating.toFixed(1)} ({item.reviewCount + itemReviews.length} reviews)
              </span>
              <span className="text-neutral-400">• {item.soldCount}+ {item.type === 'service' ? 'booked' : 'sold'}</span>
            </div>

            <h1 className="mt-2.5 text-2xl leading-tight font-extrabold tracking-tight text-neutral-950 sm:text-[28px]">
              {item.title}
            </h1>

            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-[#F05206]">
                {formatPrice(displayPrice)}
              </span>
              {item.originalPrice && (
                <>
                  <span className="text-base font-semibold text-neutral-400 line-through">
                    {formatPrice(item.originalPrice)}
                  </span>
                  <span className="rounded-full bg-[#FFF2EC] px-2 py-0.5 text-xs font-bold text-[#F05206]">
                    Save {formatPrice(item.originalPrice - item.price)}
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-neutral-600">{item.description}</p>

          {/* Physical Goods Variants */}
          {item.type === 'physical' && item.options && item.options.length > 0 && (
            <div className="space-y-3 rounded-2xl bg-neutral-50/80 p-4 ring-1 ring-neutral-100">
              {item.options.map((opt) => (
                <div key={opt.label}>
                  <p className="mb-2 text-xs font-bold text-neutral-700">
                    {opt.label}:{' '}
                    <span className="text-[#F05206]">{selectedOptions[opt.label] ?? opt.values[0]}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {opt.values.map((val) => {
                      const active = (selectedOptions[opt.label] ?? opt.values[0]) === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() =>
                            setSelectedOptions((prev) => ({ ...prev, [opt.label]: val }))
                          }
                          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                            active
                              ? 'bg-[#F05206] text-white shadow-sm'
                              : 'border border-neutral-200 bg-white text-neutral-700 hover:border-[#F05206]/40'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Service Booking Options */}
          {item.type === 'service' && item.servicePackages && (
            <div className="space-y-4 rounded-2xl border border-[#F05206]/20 bg-[#FFF8F4] p-4">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-neutral-900">
                <Calendar className="h-4 w-4 text-[#F05206]" />
                Customize Your Booking
              </h2>

              <div className="space-y-2">
                {item.servicePackages.map((pkg) => {
                  const active = pkg.id === selectedPkg?.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-[#F05206] bg-white shadow-sm ring-2 ring-[#F05206]/10'
                          : 'border-neutral-200 bg-white/70 hover:border-neutral-300'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {pkg.name}
                          <span className="ml-2 text-xs font-medium text-neutral-400">
                            • {pkg.duration}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">{pkg.description}</p>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold text-[#F05206]">
                        {formatPrice(pkg.price)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">Preferred Date</span>
                  <input
                    type="date"
                    value={bookingDate}
                    min={tomorrow}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-900 focus:border-[#F05206] focus:outline-none"
                  />
                </label>
                <div>
                  <span className="mb-1 block text-xs font-bold text-neutral-700">Time Slot</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(item.availableTimeSlots ?? ['09:00 AM', '01:00 PM', '04:00 PM']).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setBookingSlot(slot)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-bold transition ${
                          bookingSlot === slot
                            ? 'bg-[#F05206] text-white'
                            : 'border border-neutral-200 bg-white text-neutral-700 hover:border-[#F05206]/40'
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-neutral-700">Notes for Provider (optional)</span>
                <input
                  type="text"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Gate code, special requests, parking info..."
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#F05206] focus:outline-none"
                />
              </label>
            </div>
          )}

          {/* Trust Highlights */}
          <div className="space-y-2 rounded-2xl border border-neutral-100 bg-white p-4">
            {item.highlights.map((h) => (
              <div key={h} className="flex items-start gap-2.5 text-xs font-medium text-neutral-700 sm:text-[13px]">
                <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#FFF2EC] text-[#F05206]">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <span>{h}</span>
              </div>
            ))}
            <div className="mt-3 flex flex-wrap gap-4 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Truck className="h-4 w-4 text-[#F05206]" />
                {item.type === 'service' ? 'On-time arrival guarantee' : `Delivery: ${item.deliveryEstimate ?? '2–3 days'}`}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Buyer protection included
              </span>
            </div>
          </div>

          {/* Vendor Card */}
          <div className="flex flex-col gap-3 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <img
                src={vendor.avatar}
                alt={vendor.name}
                className="h-12 w-12 rounded-2xl object-cover ring-2 ring-white"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-extrabold text-neutral-900">{vendor.name}</p>
                  {vendor.verified && <BadgeCheck className="h-4 w-4 text-[#F05206]" />}
                </div>
                <p className="text-xs text-neutral-500">
                  ★ {vendor.rating} • {vendor.followers.toLocaleString()} followers • {vendor.responseTime}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startVendorChat(vendor.id)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-800 transition hover:border-[#F05206] hover:text-[#F05206] sm:flex-none"
              >
                <MessageSquare className="h-3.5 w-3.5" /> Message
              </button>
              <button
                type="button"
                onClick={() => toggleFollowVendor(vendor.id)}
                className={`flex-1 rounded-full px-4 py-2 text-xs font-bold transition sm:flex-none ${
                  isFollowing
                    ? 'bg-neutral-900 text-white'
                    : 'bg-[#FFF2EC] text-[#F05206] hover:bg-[#F05206] hover:text-white'
                }`}
              >
                {isFollowing ? 'Following' : '+ Follow'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-10 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-neutral-950">
            Customer Reviews ({itemReviews.length})
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF2EC] px-3 py-1 text-xs font-bold text-[#F05206]">
            <Star className="h-3.5 w-3.5 fill-[#F05206]" /> {item.rating.toFixed(1)} avg
          </span>
        </div>

        {/* Add Review Form */}
        <form
          onSubmit={handleSubmitReview}
          className="space-y-3 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-neutral-800">Write a review</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-0.5 transition hover:scale-110"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= reviewRating
                        ? 'fill-[#F05206] text-[#F05206]'
                        : 'text-neutral-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share what you liked about this product or service..."
              className="h-10 flex-1 rounded-full border border-neutral-200 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#F05206] focus:outline-none"
            />
            <button
              type="submit"
              className="h-10 rounded-full bg-[#F05206] px-5 text-xs font-bold text-white transition hover:bg-[#D94600]"
            >
              Post Review
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {itemReviews.length === 0 ? (
            <p className="text-sm text-neutral-400">Be the first to leave a review!</p>
          ) : (
            itemReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-neutral-900">{rev.author}</p>
                  <span className="text-[11px] text-neutral-400">{rev.date}</span>
                </div>
                <div className="mt-1 flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`h-3.5 w-3.5 ${
                        idx < rev.rating ? 'fill-[#F05206] text-[#F05206]' : 'text-neutral-200'
                      }`}
                    />
                  ))}
                  {rev.verifiedPurchase && (
                    <span className="ml-2 text-[10px] font-semibold text-emerald-600">
                      Verified
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600 sm:text-[13px]">
                  {rev.comment}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Items */}
      {relatedItems.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3.5 text-lg font-extrabold text-neutral-950">You Might Also Like</h2>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {relatedItems.map((rel) => (
              <ProductCard key={rel.id} item={rel} variant="grid" />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Deep-Orange Bottom Action Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-50 border-t border-neutral-100 bg-white/95 px-4 py-3 shadow-[0_-10px_30px_-10px_rgba(15,23,42,0.12)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-neutral-400">
              {item.type === 'service' ? 'Selected package' : 'Total price'}
            </p>
            <p className="text-xl leading-none font-extrabold text-neutral-950">
              {formatPrice(displayPrice)}
            </p>
          </div>
          <div className="flex flex-1 justify-end gap-2 sm:flex-none">
            {item.type !== 'service' && (
              <button
                type="button"
                onClick={() => {
                  handlePrimaryAction();
                  setActiveTab('cart');
                }}
                className="hidden rounded-full border border-[#F05206] bg-[#FFF2EC] px-5 py-3 text-sm font-extrabold text-[#F05206] transition hover:bg-[#FFE4D5] sm:inline-flex"
              >
                Buy Now
              </button>
            )}
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={handlePrimaryAction}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F05206] px-6 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_-8px_rgba(240,82,6,0.75)] transition hover:bg-[#D94600] sm:flex-none sm:min-w-[200px]"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              {item.type === 'service' ? 'Book Service (Escrow)' : 'Add to Cart'}
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
};
