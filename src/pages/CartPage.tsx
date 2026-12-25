import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { useStore } from '../store/useStore';
import type { Order } from '../types';
import { SmartImage } from '../components/BrandLoader';

type CheckoutStep = 'cart' | 'checkout' | 'success';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartTotals,
    incrementCartItem,
    decrementCartItem,
    removeCartItem,
    appliedPromo,
    applyPromoCode,
    clearPromoCode,
    addresses,
    placeOrder,
    openItem,
    setActiveTab,
    getItem,
    getVendor,
  } = useStore();

  const [step, setStep] = useState<CheckoutStep>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState(
    addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? ''
  );
  const [paymentMethod, setPaymentMethod] = useState('Card ending •• 4242');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback(res);
    if (res.ok) setPromoInput('');
  };

  const handlePlaceOrder = () => {
    const order = placeOrder(selectedAddressId, paymentMethod);
    if (order) {
      setConfirmedOrder(order);
      setStep('success');
    }
  };

  if (step === 'success' && confirmedOrder) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 pt-10 pb-12 text-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF2EC] text-[#F05206] shadow-lg shadow-orange-100"
        >
          <CheckCircle2 className="h-11 w-11" />
        </motion.div>
        <h1 className="mt-5 text-2xl font-extrabold text-neutral-950">Order Confirmed!</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Your order <strong className="text-neutral-900">#{confirmedOrder.id}</strong> has been placed successfully. We’ll notify you with live tracking updates.
        </p>

        <div className="mt-6 w-full space-y-2.5 rounded-3xl border border-neutral-100 bg-neutral-50 p-5 text-left text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-500">Tracking Code</span>
            <span className="font-bold text-neutral-900">{confirmedOrder.trackingCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Payment</span>
            <span className="font-semibold text-neutral-800">{confirmedOrder.paymentMethod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Total Paid</span>
            <span className="font-extrabold text-[#F05206]">{formatPrice(confirmedOrder.total)}</span>
          </div>
        </div>

        <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setStep('cart');
              setActiveTab('account', { subView: 'orders' });
            }}
            className="flex-1 rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#D94600]"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('cart');
              setActiveTab('home');
            }}
            className="flex-1 rounded-full border border-neutral-200 bg-white py-3 text-sm font-bold text-neutral-800 transition hover:bg-neutral-50"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 pt-16 pb-16 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF2EC] text-[#F05206]">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="mt-5 text-xl font-extrabold text-neutral-950">Your cart is empty</h1>
        <p className="mt-1.5 text-sm text-neutral-500">
          Add physical goods or book a trusted service to see them here.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="mt-6 rounded-full bg-[#F05206] px-7 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-[#D94600]"
        >
          Start Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-3 pt-4 pb-8 sm:px-5">
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {step === 'checkout' && (
            <button
              type="button"
              onClick={() => setStep('cart')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-[#FFF2EC] hover:text-[#F05206]"
              aria-label="Back to cart"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">
              {step === 'checkout' ? 'Checkout' : 'Your Cart'}
            </h1>
            <p className="text-xs text-neutral-500">
              {cart.reduce((s, c) => s + c.quantity, 0)} item(s) •{' '}
              {cartTotals.deliveryFee === 0 ? 'Free standard shipping unlocked' : 'Free shipping over $100'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-3.5 lg:col-span-8">
          {step === 'cart' ? (
            cart.map((c) => {
              const item = getItem(c.itemId);
              if (!item) return null;
              const vendor = getVendor(item.vendorId);

              return (
                <div
                  key={c.key}
                  className="flex gap-3.5 rounded-2xl border border-neutral-100 bg-white p-3.5 shadow-[0_2px_12px_-6px_rgba(0,0,0,0.08)]"
                >
                  <button
                    type="button"
                    onClick={() => openItem(item.id)}
                    className="shrink-0 overflow-hidden rounded-xl"
                  >
                    <SmartImage
                      src={item.image}
                      alt={item.title}
                      wrapperClassName="h-24 w-24 sm:h-28 sm:w-28"
                    />
                  </button>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-neutral-400">
                            {vendor.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => openItem(item.id)}
                            className="line-clamp-2 text-left text-sm font-bold text-neutral-900 hover:text-[#F05206]"
                          >
                            {item.title}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeCartItem(c.key)}
                          aria-label="Remove item"
                          className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {c.selectedOptions && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {Object.entries(c.selectedOptions).map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-600"
                            >
                              {k}: {v}
                            </span>
                          ))}
                        </div>
                      )}

                      {c.serviceBooking && (
                        <div className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {c.serviceBooking.packageName} • {c.serviceBooking.date} at{' '}
                            {c.serviceBooking.timeSlot}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-base font-extrabold text-neutral-950">
                        {formatPrice(c.unitPrice * c.quantity)}
                      </p>

                      <div className="inline-flex items-center overflow-hidden rounded-full bg-[#F05206] text-white shadow-sm">
                        <button
                          type="button"
                          onClick={() => decrementCartItem(c.key)}
                          className="flex h-8 w-8 items-center justify-center hover:bg-[#D94600]"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={2.8} />
                        </button>
                        <span className="min-w-[26px] text-center text-xs font-extrabold tabular-nums">
                          {c.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementCartItem(c.key)}
                          className="flex h-8 w-8 items-center justify-center hover:bg-[#D94600]"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.8} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="space-y-5">
              {/* Delivery Address */}
              <div className="rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-extrabold text-neutral-900">
                    <MapPin className="h-4 w-4 text-[#F05206]" />
                    Delivery / Service Address
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('account', { subView: 'addresses' })}
                    className="text-xs font-bold text-[#F05206] hover:underline"
                  >
                    Manage
                  </button>
                </div>
                <div className="space-y-2.5">
                  {addresses.map((addr) => {
                    const active = addr.id === selectedAddressId;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`w-full rounded-2xl border p-3.5 text-left transition ${
                          active
                            ? 'border-[#F05206] bg-[#FFF8F4] ring-2 ring-[#F05206]/10'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-neutral-900">
                            {addr.label} • {addr.recipient}
                          </span>
                          {addr.isDefault && (
                            <span className="rounded-full bg-[#FFF2EC] px-2 py-0.5 text-[10px] font-bold text-[#F05206]">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-neutral-600">
                          {addr.street}, {addr.city}, {addr.state} {addr.zip}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-400">{addr.phone}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-neutral-900">
                  <CreditCard className="h-4 w-4 text-[#F05206]" />
                  Payment Method
                </h2>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    'Card ending •• 4242',
                    'Instant Bank Transfer',
                    'Pay on Delivery',
                  ].map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPaymentMethod(pm)}
                      className={`rounded-2xl border p-3.5 text-left text-xs font-bold transition ${
                        paymentMethod === pm
                          ? 'border-[#F05206] bg-[#FFF8F4] text-[#F05206] ring-2 ring-[#F05206]/10'
                          : 'border-neutral-200 text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      {pm}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right column: Summary & Promo */}
        <div className="lg:col-span-4">
          <div className="sticky top-20 space-y-4 rounded-3xl border border-neutral-100 bg-neutral-50/80 p-5">
            <h2 className="text-base font-extrabold text-neutral-950">Order Summary</h2>

            {/* Promo code input */}
            <div>
              {appliedPromo ? (
                <div className="flex items-center justify-between rounded-2xl bg-[#FFF2EC] px-3.5 py-2.5 text-xs font-bold text-[#F05206]">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" />
                    Code {appliedPromo} applied
                  </span>
                  <button
                    type="button"
                    onClick={clearPromoCode}
                    className="rounded-full p-0.5 hover:bg-orange-100"
                    aria-label="Remove promo code"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. JUMARTA10)"
                    className="h-10 flex-1 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-semibold text-neutral-900 uppercase placeholder:font-normal placeholder:normal-case placeholder:text-neutral-400 focus:border-[#F05206] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-full bg-neutral-900 px-4 text-xs font-bold text-white transition hover:bg-neutral-800"
                  >
                    Apply
                  </button>
                </form>
              )}
              {promoFeedback && !appliedPromo && (
                <p className={`mt-1.5 text-[11px] font-medium ${promoFeedback.ok ? 'text-emerald-600' : 'text-[#F05206]'}`}>
                  {promoFeedback.message}
                </p>
              )}
            </div>

            <div className="space-y-2.5 border-t border-neutral-200/70 pt-3.5 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="font-semibold text-neutral-900">
                  {formatPrice(cartTotals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>Delivery</span>
                <span className="font-semibold text-neutral-900">
                  {cartTotals.deliveryFee === 0 ? (
                    <span className="text-emerald-600">Free</span>
                  ) : (
                    formatPrice(cartTotals.deliveryFee)
                  )}
                </span>
              </div>
              {cartTotals.discount > 0 && (
                <div className="flex justify-between text-[#F05206]">
                  <span>Discount</span>
                  <span className="font-bold">−{formatPrice(cartTotals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-neutral-200/70 pt-3 text-base">
                <span className="font-extrabold text-neutral-950">Total</span>
                <span className="text-xl font-extrabold text-[#F05206]">
                  {formatPrice(cartTotals.total)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full rounded-full bg-[#F05206] py-3.5 text-sm font-extrabold text-white shadow-[0_12px_26px_-8px_rgba(240,82,6,0.75)] transition hover:bg-[#D94600]"
              >
                Proceed to Checkout
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handlePlaceOrder}
                className="w-full rounded-full bg-[#F05206] py-3.5 text-sm font-extrabold text-white shadow-[0_12px_26px_-8px_rgba(240,82,6,0.75)] transition hover:bg-[#D94600]"
              >
                Place Order • {formatPrice(cartTotals.total)}
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
