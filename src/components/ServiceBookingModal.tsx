import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Clock, ShieldCheck, Wallet, X } from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { useStore } from '../store/useStore';

export const ServiceBookingModal: React.FC = () => {
  const {
    bookingModalItemId,
    closeBookingModal,
    getItem,
    getVendor,
    user,
    bookService,
    setActiveTab,
  } = useStore();

  const item = bookingModalItemId ? getItem(bookingModalItemId) : undefined;
  const vendor = item ? getVendor(item.vendorId) : undefined;

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [date, setDate] = useState(tomorrow);
  const [timeSlot, setTimeSlot] = useState('10:00 AM');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (item) {
      setSelectedPkgId(item.servicePackages?.[0]?.id ?? '');
      setTimeSlot(item.availableTimeSlots?.[0] ?? '10:00 AM');
      setDate(tomorrow);
      setInstructions('');
      setError(null);
    }
  }, [item, tomorrow]);

  const selectedPkg = item?.servicePackages?.find((p) => p.id === selectedPkgId) ?? item?.servicePackages?.[0];
  const fee = selectedPkg ? selectedPkg.price : item?.price ?? 0;
  const canAfford = user.walletBalance >= fee;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setError(null);
    setSubmitting(true);
    const res = await bookService({
      itemId: item.id,
      packageId: selectedPkg?.id,
      packageName: selectedPkg?.name ?? 'Standard Service',
      price: fee,
      date,
      timeSlot,
      instructions,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setActiveTab('account', { subView: 'orders' });
  };

  return (
    <AnimatePresence>
      {item && vendor && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeBookingModal}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-neutral-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-neutral-100"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wide text-[#F05206] uppercase">
                    Book Service • Escrow Protected
                  </p>
                  <h2 className="truncate text-sm font-extrabold text-neutral-950 sm:text-base">
                    {item.title}
                  </h2>
                  <p className="text-xs text-neutral-500">{vendor.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBookingModal}
                aria-label="Close booking drawer"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-600 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form body */}
            <form onSubmit={handleConfirm} className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Packages */}
              {item.servicePackages && item.servicePackages.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-neutral-700">Select Package</p>
                  {item.servicePackages.map((pkg) => {
                    const active = pkg.id === selectedPkg?.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPkgId(pkg.id)}
                        className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-[#F05206] bg-[#FFF8F4] ring-2 ring-[#F05206]/10'
                            : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-neutral-900">
                            {pkg.name}
                            <span className="ml-1.5 font-medium text-neutral-400">
                              • {pkg.duration}
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-neutral-500">{pkg.description}</p>
                        </div>
                        <span className="shrink-0 text-sm font-extrabold text-[#F05206]">
                          {formatPrice(pkg.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Date & Time Slot */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-neutral-700">
                    <Calendar className="h-3.5 w-3.5 text-[#F05206]" />
                    Preferred Date
                  </span>
                  <input
                    type="date"
                    required
                    min={tomorrow}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs font-semibold text-neutral-900 focus:border-[#F05206] focus:bg-white focus:outline-none"
                  />
                </label>

                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-neutral-700">
                    <Clock className="h-3.5 w-3.5 text-[#F05206]" />
                    Time Slot
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(item.availableTimeSlots ?? ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM']).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeSlot(slot)}
                        className={`rounded-lg px-2.5 py-2 text-[11px] font-bold transition ${
                          timeSlot === slot
                            ? 'bg-[#F05206] text-white shadow-sm'
                            : 'border border-neutral-200 bg-white text-neutral-700 hover:border-[#F05206]/40'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-neutral-700">
                  Special Instructions (optional)
                </span>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Gate code, room details, parking info, or preferences..."
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#F05206] focus:bg-white focus:outline-none"
                />
              </label>

              {/* Wallet & Escrow Summary */}
              <div className="rounded-2xl border border-[#F05206]/20 bg-[#FFF8F4] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-neutral-800">
                    <Wallet className="h-4 w-4 text-[#F05206]" />
                    Jumarta Wallet Balance
                  </span>
                  <span className={`text-sm font-extrabold ${canAfford ? 'text-emerald-700' : 'text-red-600'}`}>
                    {formatPrice(user.walletBalance)}
                  </span>
                </div>
                <div className="mt-2 flex items-start gap-2 border-t border-orange-100 pt-2 text-[11px] leading-relaxed text-neutral-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <p>
                    <strong>{formatPrice(fee)}</strong> will be deducted into <strong>Escrow</strong> and only released to {vendor.name} after you tap <em>Confirm Delivery & Release Payment</em>.
                  </p>
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                {!canAfford ? (
                  <button
                    type="button"
                    onClick={() => {
                      closeBookingModal();
                      setActiveTab('account');
                    }}
                    className="flex-1 rounded-full bg-neutral-900 py-3.5 text-sm font-extrabold text-white transition hover:bg-neutral-800"
                  >
                    Top Up Wallet First
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-full bg-[#F05206] py-3.5 text-sm font-extrabold text-white shadow-[0_10px_24px_-8px_rgba(240,82,6,0.75)] transition hover:bg-[#D94600] disabled:opacity-60"
                  >
                    {submitting ? 'Booking...' : `Pay ${formatPrice(fee)} into Escrow`}
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
