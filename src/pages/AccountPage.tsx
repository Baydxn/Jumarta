import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Headphones,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  RotateCcw,
  Send,
  Shield,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  UserCog,
  Wallet,
  X,
} from 'lucide-react';
import { formatPrice } from '../data/catalog';
import { useStore } from '../store/useStore';
import type { AccountSubView, Address } from '../types';
import { ProductCard } from '../components/ProductCard';

const ORDER_STEPS = ['Placed', 'Confirmed', 'In Progress', 'Delivered'] as const;

export const AccountPage: React.FC = () => {
  const {
    accountSubView,
    setAccountSubView,
    user,
    updateUser,
    orders,
    serviceBookings,
    walletTopUps,
    requestWalletTopUp,
    confirmServiceDelivery,
    reportServiceIssue,
    reorder,
    threads,
    selectedThreadId,
    setSelectedThreadId,
    sendThreadMessage,
    markThreadRead,
    unreadMessagesCount,
    reviews,
    addReview,
    recentlyViewedIds,
    followedVendorIds,
    toggleFollowVendor,
    vendors,
    getItem,
    addresses,
    saveAddress,
    deleteAddress,
    setDefaultAddress,
    notificationSettings,
    updateNotificationSettings,
    setLiveChatOpen,
    setWhatsAppOpen,
    logout,
    loginDemo,
    signIn,
    signUp,
    resendVerification,
    authUser,
    isAdmin,
    isLoggedOut,
    closeAccount,
    openItem,
    showToast,
  } = useStore();

  // Inbox composer state
  const [replyText, setReplyText] = useState('');

  // Address form state
  const [editingAddr, setEditingAddr] = useState<Partial<Address> | null>(null);

  // Account Management form state
  const [profileForm, setProfileForm] = useState({
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
  });
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });

  // Reviews quick-add state
  const [quickReviewItem, setQuickReviewItem] = useState<string>('');
  const [quickRating, setQuickRating] = useState(5);
  const [quickComment, setQuickComment] = useState('');

  // Close account confirmation
  const [closeReason, setCloseReason] = useState('Taking a break from shopping');
  const [confirmClose, setConfirmClose] = useState(false);

  // Orders filter
  const [orderFilter, setOrderFilter] = useState<'All' | 'Active' | 'Delivered'>('All');

  // Auth form state (when logged out)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Wallet top-up modal state
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('50');
  const [topUpMethod, setTopUpMethod] = useState('Bank Transfer');
  const [topUpRef, setTopUpRef] = useState('');

  // Escrow dispute inline prompt
  const [disputeBookingId, setDisputeBookingId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  // If logged out, show Supabase Auth sign-in / sign-up card
  if (isLoggedOut) {
    const handleAuthSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthError(null);
      setAuthBusy(true);
      const res =
        authMode === 'login'
          ? await signIn(authEmail, authPassword)
          : await signUp({ email: authEmail, password: authPassword, name: authName, username: authUsername });
      setAuthBusy(false);
      if (!res.ok) setAuthError(res.message || 'Authentication failed.');
    };

    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 pt-10 pb-16">
        <div className="overflow-hidden rounded-3xl shadow-xl shadow-orange-200/70">
          <img src="/jumarta-logo.jpg" alt="Jumarta" className="h-20 w-20 object-cover" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-neutral-950">
          {authMode === 'login' ? 'Sign in to Jumarta' : 'Create your account'}
        </h1>
        <p className="mt-1 text-center text-xs text-neutral-500 sm:text-sm">
          Synced securely with Supabase Auth, Wallet Escrow & Realtime Chat.
        </p>

        <form
          onSubmit={handleAuthSubmit}
          className="mt-6 w-full space-y-3 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm"
        >
          {authMode === 'signup' && (
            <>
              <input
                type="text"
                required
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                placeholder="Full name"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
              />
              <input
                type="text"
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
                placeholder="Username (optional, e.g. @alex)"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
              />
            </>
          )}
          <input
            type="email"
            required
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
            placeholder="Email address"
            className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            placeholder="Password (min. 8 characters)"
            className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
          />
          {authError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={authBusy}
            className="w-full rounded-full bg-[#F05206] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-[#D94600] disabled:opacity-60"
          >
            {authBusy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
          </button>

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === 'login' ? 'signup' : 'login');
              setAuthError(null);
            }}
            className="w-full pt-1 text-center text-xs font-bold text-[#F05206] hover:underline"
          >
            {authMode === 'login'
              ? 'New to Jumarta? Create an account'
              : 'Already have an account? Sign in'}
          </button>
        </form>

        <button
          type="button"
          onClick={loginDemo}
          className="mt-4 text-xs font-semibold text-neutral-500 underline-offset-2 hover:text-neutral-800 hover:underline"
        >
          Continue browsing as guest ({user.username})
        </button>
      </div>
    );
  }

  const SubHeader: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
    <div className="mb-4 flex items-center gap-3">
      <button
        type="button"
        onClick={() => {
          setAccountSubView('overview');
          setSelectedThreadId(null);
          setEditingAddr(null);
        }}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition hover:bg-[#FFF2EC] hover:text-[#F05206]"
        aria-label="Back to account overview"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>
      <div>
        <h1 className="text-xl font-extrabold text-neutral-950">{title}</h1>
        {subtitle && <p className="text-xs text-neutral-500">{subtitle}</p>}
      </div>
    </div>
  );

  // ---------------- SUB-VIEWS ----------------
  const renderOrders = () => {
    const filtered = orders.filter((o) => {
      if (orderFilter === 'Delivered') return o.status === 'Delivered';
      if (orderFilter === 'Active') return o.status !== 'Delivered';
      return true;
    });

    return (
      <div>
        <SubHeader title="Orders & Bookings" subtitle="Live tracking for physical goods and scheduled services" />
        <div className="mb-4 flex gap-2">
          {(['All', 'Active', 'Delivered'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setOrderFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                orderFilter === f
                  ? 'bg-[#F05206] text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-[#FFF2EC] hover:text-[#F05206]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {/* Escrow Service Bookings Section */}
          {serviceBookings.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-neutral-400 uppercase">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Service Bookings (Escrow Protected)
                </h2>
                <span className="text-[11px] font-bold text-[#F05206]">
                  {serviceBookings.filter((b) => b.status === 'in_escrow' || b.status === 'delivered').length} active
                </span>
              </div>

              {serviceBookings.map((bk) => {
                const statusBadge =
                  bk.status === 'completed'
                    ? 'bg-emerald-50 text-emerald-700'
                    : bk.status === 'disputed'
                    ? 'bg-red-50 text-red-700'
                    : bk.status === 'refunded'
                    ? 'bg-neutral-100 text-neutral-600'
                    : 'bg-[#FFF2EC] text-[#F05206]';
                const statusLabel =
                  bk.status === 'in_escrow'
                    ? 'In Escrow'
                    : bk.status === 'delivered'
                    ? 'Awaiting Confirmation'
                    : bk.status === 'completed'
                    ? 'Completed â€¢ Released'
                    : bk.status === 'disputed'
                    ? 'Disputed'
                    : 'Refunded';

                return (
                  <div
                    key={bk.id}
                    className="rounded-3xl border border-orange-100 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-neutral-100 pb-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={bk.listingImage}
                          alt={bk.listingTitle}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-neutral-100"
                        />
                        <div>
                          <p className="text-sm font-extrabold text-neutral-950">{bk.listingTitle}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500">
                            <Calendar className="h-3 w-3 text-[#F05206]" />
                            {bk.scheduledDate} at {bk.timeSlot} â€¢ {bk.vendorName || 'Pro'}
                          </p>
                        </div>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${statusBadge}`}>
                        {statusLabel}
                      </span>
                    </div>

                    {bk.instructions && (
                      <p className="mt-2.5 text-xs text-neutral-500">
                        Note: <span className="text-neutral-700">{bk.instructions}</span>
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-neutral-500">
                        Escrow Amount:{' '}
                        <strong className="text-sm font-extrabold text-neutral-950">
                          {formatPrice(bk.escrowAmount)}
                        </strong>
                      </p>

                      {(bk.status === 'in_escrow' || bk.status === 'delivered') && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => confirmServiceDelivery(bk.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#F05206] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#D94600]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirm Delivery & Release Payment
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDisputeBookingId(bk.id);
                              setDisputeReason('');
                            }}
                            className="rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-bold text-neutral-700 transition hover:border-red-300 hover:text-red-600"
                          >
                            Report Issue
                          </button>
                        </div>
                      )}
                    </div>

                    {disputeBookingId === bk.id && (
                      <div className="mt-3 space-y-2 rounded-2xl bg-red-50/70 p-3">
                        <p className="text-xs font-bold text-red-700">
                          Describe the issue (funds remain frozen in Escrow while Admin reviews)
                        </p>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={disputeReason}
                            onChange={(e) => setDisputeReason(e.target.value)}
                            placeholder="e.g. Provider did not arrive on time..."
                            className="h-9 flex-1 rounded-full border border-red-200 bg-white px-3.5 text-xs focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (!disputeReason.trim()) return;
                                reportServiceIssue(bk.id, disputeReason.trim());
                                setDisputeBookingId(null);
                              }}
                              className="rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                            >
                              Submit Dispute
                            </button>
                            <button
                              type="button"
                              onClick={() => setDisputeBookingId(null)}
                              className="rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-600"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {bk.status === 'disputed' && bk.disputeReason && (
                      <p className="mt-2.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                        Dispute under Admin review: â€œ{bk.disputeReason}â€
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-neutral-200 p-10 text-center text-sm text-neutral-400">
              No orders in this filter yet.
            </div>
          ) : (
            filtered.map((order) => {
              const stepIndex = ORDER_STEPS.indexOf(order.status);
              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-neutral-100 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                    <div>
                      <p className="text-sm font-extrabold text-neutral-950">Order #{order.id}</p>
                      <p className="text-xs text-neutral-400">
                        {order.date} â€¢ Tracking: {order.trackingCode}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        order.status === 'Delivered'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#FFF2EC] text-[#F05206]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Progress timeline */}
                  <div className="my-4 grid grid-cols-4 gap-1.5">
                    {ORDER_STEPS.map((st, idx) => (
                      <div key={st} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full ${
                            idx <= stepIndex ? 'bg-[#F05206]' : 'bg-neutral-100'
                          }`}
                        />
                        <p
                          className={`text-[10px] font-semibold ${
                            idx <= stepIndex ? 'text-[#F05206]' : 'text-neutral-400'
                          }`}
                        >
                          {st}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    {order.items.map((oi) => (
                      <div key={`${order.id}-${oi.itemId}`} className="flex items-center gap-3">
                        <img
                          src={oi.image}
                          alt={oi.title}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ring-neutral-100"
                        />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => openItem(oi.itemId)}
                            className="truncate text-left text-xs font-bold text-neutral-900 hover:text-[#F05206] sm:text-sm"
                          >
                            {oi.title}
                          </button>
                          <p className="truncate text-[11px] text-neutral-500">
                            Qty {oi.quantity} {oi.meta ? `â€¢ ${oi.meta}` : ''}
                          </p>
                        </div>
                        <p className="text-xs font-extrabold text-neutral-900 sm:text-sm">
                          {formatPrice(oi.unitPrice * oi.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
                    <p className="text-xs text-neutral-500">
                      Total: <strong className="text-sm text-neutral-950">{formatPrice(order.total)}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => reorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2EC] px-3.5 py-1.5 text-xs font-bold text-[#F05206] transition hover:bg-[#F05206] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reorder
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderInbox = () => {
    const activeThread = threads.find((t) => t.id === selectedThreadId);

    if (activeThread) {
      return (
        <div className="flex flex-col">
          <div className="mb-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedThreadId(null)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-[#FFF2EC] hover:text-[#F05206]"
              aria-label="Back to inbox list"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <img src={activeThread.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
            <div>
              <h2 className="text-sm font-extrabold text-neutral-950">{activeThread.title}</h2>
              <p className="text-[11px] text-neutral-400">Direct marketplace message</p>
            </div>
          </div>

          <div className="min-h-[320px] max-h-[52vh] space-y-3 overflow-y-auto rounded-3xl border border-neutral-100 bg-neutral-50 p-4">
            {activeThread.messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm sm:text-sm ${
                    m.sender === 'user'
                      ? 'rounded-br-sm bg-[#F05206] text-white'
                      : 'rounded-bl-sm bg-white text-neutral-800 ring-1 ring-neutral-100'
                  }`}
                >
                  <p>{m.text}</p>
                  <p className={`mt-1 text-[10px] ${m.sender === 'user' ? 'text-white/75' : 'text-neutral-400'}`}>
                    {m.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!replyText.trim()) return;
              sendThreadMessage(activeThread.id, replyText);
              setReplyText('');
            }}
            className="mt-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Message ${activeThread.title}...`}
              className="h-11 flex-1 rounded-full border border-neutral-200 bg-white px-4 text-sm focus:border-[#F05206] focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F05206] text-white shadow-md hover:bg-[#D94600]"
              aria-label="Send reply"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      );
    }

    return (
      <div>
        <SubHeader title="Inbox" subtitle="Messages from vendors & system updates" />
        <div className="divide-y divide-neutral-100 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm">
          {threads.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                markThreadRead(t.id);
                setSelectedThreadId(t.id);
              }}
              className="flex w-full items-center gap-3.5 p-4 text-left transition hover:bg-neutral-50"
            >
              <img src={t.avatar} alt={t.title} className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold text-neutral-900">{t.title}</p>
                  <span className="shrink-0 text-[11px] text-neutral-400">{t.updatedAt}</span>
                </div>
                <p className="mt-0.5 truncate text-xs text-neutral-500">{t.subtitle}</p>
              </div>
              {t.unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F05206] px-1.5 text-[10px] font-bold text-white">
                  {t.unread}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderReviews = () => {
    const myReviews = reviews.filter((r) => r.author === user.fullName);
    const orderedItems = Array.from(
      new Set(orders.flatMap((o) => o.items.map((i) => i.itemId)))
    )
      .map((id) => getItem(id))
      .filter((i): i is NonNullable<typeof i> => Boolean(i));

    return (
      <div>
        <SubHeader title="Ratings & Reviews" subtitle="Your submitted feedback & recent orders" />
        <div className="mb-5 rounded-3xl border border-neutral-100 bg-[#FFF8F4] p-4">
          <p className="mb-2 text-xs font-extrabold text-neutral-900">Rate a Purchased Item</p>
          <select
            value={quickReviewItem}
            onChange={(e) => setQuickReviewItem(e.target.value)}
            className="mb-3 h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 focus:border-[#F05206] focus:outline-none"
          >
            <option value="">Select an item from your orders...</option>
            {orderedItems.map((it) => (
              <option key={it.id} value={it.id}>{it.title}</option>
            ))}
          </select>

          {quickReviewItem && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickComment.trim()) return;
                addReview(quickReviewItem, quickRating, quickComment);
                setQuickComment('');
                setQuickReviewItem('');
              }}
              className="space-y-2.5"
            >
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setQuickRating(s)}
                    className="p-0.5"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        s <= quickRating ? 'fill-[#F05206] text-[#F05206]' : 'text-neutral-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickComment}
                  onChange={(e) => setQuickComment(e.target.value)}
                  placeholder="Write your honest review..."
                  className="h-10 flex-1 rounded-full border border-neutral-200 bg-white px-4 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#F05206] px-4 text-xs font-bold text-white hover:bg-[#D94600]"
                >
                  Submit
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-3">
          {myReviews.length === 0 ? (
            <p className="text-center text-sm text-neutral-400">You havenâ€™t posted any reviews yet.</p>
          ) : (
            myReviews.map((rev) => {
              const item = getItem(rev.itemId);
              return (
                <div key={rev.id} className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-neutral-900">
                      {item?.shortTitle ?? 'Marketplace Item'}
                    </p>
                    <span className="text-[11px] text-neutral-400">{rev.date}</span>
                  </div>
                  <div className="mt-1 flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating ? 'fill-[#F05206] text-[#F05206]' : 'text-neutral-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-600">{rev.comment}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderRecent = () => {
    const items = recentlyViewedIds
      .map((id) => getItem(id))
      .filter((i): i is NonNullable<typeof i> => Boolean(i));

    return (
      <div>
        <SubHeader title="Recently Viewed" subtitle="Items & services you explored recently" />
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-neutral-400">Start exploring products to see them here.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {items.map((item) => (
              <ProductCard key={item.id} item={item} variant="grid" />
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSellers = () => {
    const followed = vendors.filter((v) => followedVendorIds.includes(v.id));
    return (
      <div>
        <SubHeader title="Followed Sellers" subtitle="Your favorite shops and service pros" />
        <div className="space-y-3">
          {followed.length === 0 && (
            <p className="py-6 text-center text-sm text-neutral-400">You arenâ€™t following any sellers yet.</p>
          )}
          {followed.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <img src={v.avatar} alt={v.name} className="h-12 w-12 rounded-2xl object-cover" />
                <div>
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-extrabold text-neutral-900">{v.name}</p>
                    {v.verified && <BadgeCheck className="h-4 w-4 text-[#F05206]" />}
                  </div>
                  <p className="text-xs text-neutral-500">
                    {v.category} â€¢ â˜… {v.rating}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleFollowVendor(v.id)}
                className="rounded-full bg-neutral-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-neutral-700"
              >
                Following
              </button>
            </div>
          ))}

          <div className="pt-4">
            <p className="mb-2.5 text-xs font-extrabold tracking-wide text-neutral-400 uppercase">
              Discover More Sellers
            </p>
            <div className="space-y-2.5">
              {vendors.filter((v) => !followedVendorIds.includes(v.id)).map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <img src={v.avatar} alt={v.name} className="h-10 w-10 rounded-xl object-cover" />
                    <div>
                      <p className="text-sm font-bold text-neutral-900">{v.name}</p>
                      <p className="text-[11px] text-neutral-500">{v.category} â€¢ â˜… {v.rating}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFollowVendor(v.id)}
                    className="rounded-full bg-[#FFF2EC] px-3.5 py-1.5 text-xs font-bold text-[#F05206] hover:bg-[#F05206] hover:text-white"
                  >
                    + Follow
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAddresses = () => {
    if (editingAddr) {
      return (
        <div>
          <SubHeader title={editingAddr.id ? 'Edit Address' : 'New Delivery Address'} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveAddress({
                id: editingAddr.id,
                label: editingAddr.label?.trim() || 'Home',
                recipient: editingAddr.recipient?.trim() || user.fullName,
                phone: editingAddr.phone?.trim() || user.phone,
                street: editingAddr.street?.trim() || '',
                city: editingAddr.city?.trim() || '',
                state: editingAddr.state?.trim() || '',
                zip: editingAddr.zip?.trim() || '',
                isDefault: Boolean(editingAddr.isDefault),
              });
              setEditingAddr(null);
            }}
            className="space-y-3.5 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm"
          >
            {[
              { key: 'label', label: 'Label (Home, Office, etc.)', req: true },
              { key: 'recipient', label: 'Recipient Name', req: true },
              { key: 'phone', label: 'Phone Number', req: true },
              { key: 'street', label: 'Street Address', req: true },
            ].map((f) => (
              <label key={f.key} className="block">
                <span className="mb-1 block text-xs font-bold text-neutral-700">{f.label}</span>
                <input
                  required={f.req}
                  value={(editingAddr as Record<string, string>)[f.key] ?? ''}
                  onChange={(e) => setEditingAddr((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
                />
              </label>
            ))}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { key: 'city', label: 'City' },
                { key: 'state', label: 'State' },
                { key: 'zip', label: 'ZIP' },
              ].map((f) => (
                <label key={f.key} className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">{f.label}</span>
                  <input
                    required
                    value={(editingAddr as Record<string, string>)[f.key] ?? ''}
                    onChange={(e) => setEditingAddr((prev) => ({ ...prev, [f.key]: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700">
              <input
                type="checkbox"
                checked={Boolean(editingAddr.isDefault)}
                onChange={(e) => setEditingAddr((prev) => ({ ...prev, isDefault: e.target.checked }))}
                className="accent-[#F05206]"
              />
              Set as default delivery address
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white hover:bg-[#D94600]"
              >
                Save Address
              </button>
              <button
                type="button"
                onClick={() => setEditingAddr(null)}
                className="rounded-full border border-neutral-200 px-5 py-3 text-sm font-bold text-neutral-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      );
    }

    return (
      <div>
        <SubHeader title="Address Book" subtitle="Manage delivery & service visit locations" />
        <button
          type="button"
          onClick={() => setEditingAddr({ label: '', recipient: user.fullName, phone: user.phone, isDefault: false })}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#F05206]/40 bg-[#FFF8F4] py-3 text-sm font-extrabold text-[#F05206] transition hover:bg-[#FFF2EC]"
        >
          <Plus className="h-4 w-4" /> Add New Address
        </button>

        <div className="space-y-3">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-extrabold text-neutral-900">{addr.label}</p>
                    {addr.isDefault && (
                      <span className="rounded-full bg-[#FFF2EC] px-2 py-0.5 text-[10px] font-bold text-[#F05206]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-neutral-700">{addr.recipient}</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {addr.street}, {addr.city}, {addr.state} {addr.zip}
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-400">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAddress(addr.id)}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Delete address"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex gap-2 border-t border-neutral-100 pt-2.5">
                <button
                  type="button"
                  onClick={() => setEditingAddr(addr)}
                  className="text-xs font-bold text-neutral-700 hover:text-[#F05206]"
                >
                  Edit
                </button>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => setDefaultAddress(addr.id)}
                    className="text-xs font-bold text-[#F05206] hover:underline"
                  >
                    Set as default
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderManagement = () => (
    <div>
      <SubHeader title="Account Management" subtitle="Update profile details & password" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateUser(profileForm);
        }}
        className="mb-5 space-y-3.5 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm"
      >
        <h2 className="text-sm font-extrabold text-neutral-900">Profile Information</h2>
        {[
          { key: 'username', label: 'Username' },
          { key: 'fullName', label: 'Full Name' },
          { key: 'email', label: 'Email Address', type: 'email' },
          { key: 'phone', label: 'Phone Number' },
        ].map((f) => (
          <label key={f.key} className="block">
            <span className="mb-1 block text-xs font-bold text-neutral-700">{f.label}</span>
            <input
              type={f.type ?? 'text'}
              required
              value={(profileForm as Record<string, string>)[f.key]}
              onChange={(e) => setProfileForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
            />
          </label>
        ))}
        <button
          type="submit"
          className="w-full rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white hover:bg-[#D94600]"
        >
          Save Profile Changes
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (pwForm.next.length < 6) {
            showToast('Password must be at least 6 characters', 'info');
            return;
          }
          if (pwForm.next !== pwForm.confirm) {
            showToast('New passwords do not match', 'info');
            return;
          }
          setPwForm({ current: '', next: '', confirm: '' });
          showToast('Password updated successfully!', 'success');
        }}
        className="space-y-3.5 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm"
      >
        <h2 className="text-sm font-extrabold text-neutral-900">Change Password</h2>
        {[
          { key: 'current', label: 'Current Password' },
          { key: 'next', label: 'New Password' },
          { key: 'confirm', label: 'Confirm New Password' },
        ].map((f) => (
          <label key={f.key} className="block">
            <span className="mb-1 block text-xs font-bold text-neutral-700">{f.label}</span>
            <input
              type="password"
              required
              value={(pwForm as Record<string, string>)[f.key]}
              onChange={(e) => setPwForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
              className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
            />
          </label>
        ))}
        <button
          type="submit"
          className="w-full rounded-full bg-neutral-900 py-3 text-sm font-extrabold text-white hover:bg-neutral-800"
        >
          Update Password
        </button>
      </form>
    </div>
  );

  const renderNotifications = () => {
    const items: { key: keyof typeof notificationSettings; title: string; desc: string }[] = [
      { key: 'orderUpdates', title: 'Order & Service Updates', desc: 'Shipping milestones, booking confirmations & reminders.' },
      { key: 'flashSales', title: 'Flash Sales & Promos', desc: 'Be first to catch limited-time drops and promo codes.' },
      { key: 'vendorMessages', title: 'Vendor Messages', desc: 'Instant alerts when a seller or pro replies to you.' },
      { key: 'priceDrops', title: 'Wishlist Price Drops', desc: 'Notify me when saved items go on discount.' },
      { key: 'emailDigest', title: 'Weekly Email Digest', desc: 'Curated deals and newly verified service providers.' },
      { key: 'smsAlerts', title: 'SMS Delivery Alerts', desc: 'Text updates when your driver or pro is on the way.' },
    ];

    return (
      <div>
        <SubHeader title="Notification Preferences" subtitle="Control which alerts you receive" />
        <div className="divide-y divide-neutral-100 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm">
          {items.map((it) => {
            const on = notificationSettings[it.key];
            return (
              <div key={it.key} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-bold text-neutral-900">{it.title}</p>
                  <p className="text-xs text-neutral-500">{it.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => updateNotificationSettings({ [it.key]: !on })}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    on ? 'bg-[#F05206]' : 'bg-neutral-200'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPrivacy = () => (
    <div>
      <SubHeader title="Privacy Policies" subtitle="Last updated December 2026" />
      <div className="space-y-4 rounded-3xl border border-neutral-100 bg-white p-5 text-sm leading-relaxed text-neutral-600 shadow-sm">
        <section>
          <h2 className="mb-1 text-sm font-extrabold text-neutral-900">1. Information We Collect</h2>
          <p>
            We collect only the details needed to fulfill orders, schedule services, and personalize your marketplace experience â€” including your name, delivery addresses, booking preferences, and message history with sellers.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-sm font-extrabold text-neutral-900">2. Multi-Vendor Sharing</h2>
          <p>
            When you purchase a product or book a service, only the relevant vendor receives the shipping address, booking time slot, and notes required to complete your request.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-sm font-extrabold text-neutral-900">3. Payments & Security</h2>
          <p>
            All transactions are encrypted in transit. You retain full control to edit your profile, manage notification preferences, or permanently close your account at any time.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-sm font-extrabold text-neutral-900">4. Your Choices</h2>
          <p>
            You may opt out of promotional emails or SMS updates from Account Settings â†’ Notifications without affecting essential order updates.
          </p>
        </section>
      </div>
    </div>
  );

  const renderCloseAccount = () => (
    <div>
      <SubHeader title="Close Account" subtitle="Permanent action â€” please review carefully" />
      <div className="space-y-4 rounded-3xl border border-red-100 bg-red-50/40 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-neutral-950">Are you sure you want to close your account?</h2>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              Closing your account clears your local saved addresses, wishlist, cart, order history, and followed sellers.
            </p>
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-neutral-700">Reason (optional)</span>
          <select
            value={closeReason}
            onChange={(e) => setCloseReason(e.target.value)}
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 focus:outline-none"
          >
            <option>Taking a break from shopping</option>
            <option>Privacy concerns</option>
            <option>Created another account</option>
            <option>Other</option>
          </select>
        </label>

        {!confirmClose ? (
          <button
            type="button"
            onClick={() => setConfirmClose(true)}
            className="w-full rounded-full bg-red-600 py-3 text-sm font-extrabold text-white transition hover:bg-red-700"
          >
            Continue to Close Account
          </button>
        ) : (
          <div className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-red-200">
            <p className="text-xs font-bold text-red-700">
              Final confirmation: this will reset and sign out your demo account.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={closeAccount}
                className="flex-1 rounded-full bg-red-600 py-2.5 text-xs font-extrabold text-white hover:bg-red-700"
              >
                Yes, Close Permanently
              </button>
              <button
                type="button"
                onClick={() => setConfirmClose(false)}
                className="rounded-full border border-neutral-200 px-4 py-2.5 text-xs font-bold text-neutral-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Quick menu items
  const marketplaceMenu: { id: AccountSubView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    {
      id: 'orders',
      label: 'Orders & Bookings',
      icon: Package,
      badge:
        orders.filter((o) => o.status !== 'Delivered').length +
        serviceBookings.filter((b) => b.status === 'in_escrow' || b.status === 'delivered').length,
    },
    { id: 'inbox', label: 'Inbox', icon: MessageSquare, badge: unreadMessagesCount },
    { id: 'reviews', label: 'Ratings & Reviews', icon: Star },
    { id: 'recent', label: 'Recently Viewed', icon: Clock },
    { id: 'sellers', label: 'Followed Sellers', icon: Store, badge: followedVendorIds.length },
  ];

  const settingsMenu: { id: AccountSubView; label: string; icon: React.ComponentType<{ className?: string }>; danger?: boolean }[] = [
    { id: 'addresses', label: 'Address Book', icon: MapPin },
    { id: 'management', label: 'Account Management', icon: UserCog },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy Policies', icon: Shield },
    { id: 'close', label: 'Close Account', icon: AlertTriangle, danger: true },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-3 pt-4 pb-8 sm:px-5">
      {accountSubView === 'overview' ? (
        <>
          {/* Profile Header with Live Chat & WhatsApp Support Icons */}
          <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#F05206] via-[#E84B00] to-[#C83E00] p-5 text-white shadow-[0_18px_40px_-16px_rgba(240,82,6,0.55)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={user.avatar}
                  alt={user.fullName}
                  className="h-16 w-16 rounded-2xl object-cover ring-3 ring-white/40 sm:h-[72px] sm:w-[72px]"
                />
                <div className="min-w-0">
                  <p className="truncate text-lg font-extrabold leading-tight sm:text-xl">
                    {user.username}
                  </p>
                  <p className="truncate text-xs font-medium text-white/85 sm:text-sm">
                    {user.email}
                  </p>
                  <span className="mt-1.5 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase backdrop-blur">
                    Member since {user.memberSince}
                  </span>
                </div>
              </div>

              {/* Support icons: Live Chat + WhatsApp */}
              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={() => setLiveChatOpen(true)}
                  title="Live Customer Care"
                  aria-label="Open Live Chat Support"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur transition hover:bg-white hover:text-[#F05206]"
                >
                  <Headphones className="h-5 w-5" />
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={() => setWhatsAppOpen(true)}
                  title="WhatsApp Support"
                  aria-label="Open WhatsApp Support"
                  className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-md transition hover:brightness-105"
                >
                  <MessageCircle className="h-5 w-5" />
                </motion.button>
              </div>
            </div>
          </section>

          {/* Email verification banner (when logged in with Supabase & unverified) */}
          {authUser && !authUser.emailVerification && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <span className="font-semibold">
                Please verify your email ({authUser.email}) to secure your wallet & bookings.
              </span>
              <button
                type="button"
                onClick={resendVerification}
                className="rounded-full bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
              >
                Resend Verification
              </button>
            </div>
          )}

          {/* Jumarta Wallet Balance Card */}
          <section className="overflow-hidden rounded-3xl border border-orange-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF2EC] text-[#F05206]">
                  <Wallet className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wide text-neutral-400 uppercase">
                    Jumarta Wallet Balance
                  </p>
                  <p className="text-2xl font-extrabold tracking-tight text-neutral-950">
                    {formatPrice(user.walletBalance)}
                  </p>
                  <p className="text-[11px] font-medium text-neutral-500">
                    Escrow held:{' '}
                    <span className="font-bold text-[#F05206]">
                      {formatPrice(
                        serviceBookings
                          .filter((b) => b.status === 'in_escrow' || b.status === 'delivered' || b.status === 'disputed')
                          .reduce((sum, b) => sum + b.escrowAmount, 0)
                      )}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => setShowTopUp(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F05206] px-4 py-2.5 text-xs font-extrabold text-white shadow-[0_8px_20px_-8px_rgba(240,82,6,0.7)] transition hover:bg-[#D94600]"
                >
                  <Plus className="h-4 w-4" /> Top Up Wallet
                </motion.button>
                {isAdmin && (
                  <a
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-900 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-neutral-800"
                  >
                    Admin Panel
                  </a>
                )}
              </div>
            </div>

            {walletTopUps.length > 0 && (
              <div className="mt-4 space-y-1.5 border-t border-neutral-100 pt-3">
                <p className="text-[11px] font-bold text-neutral-400 uppercase">Recent Top-Up Requests</p>
                {walletTopUps.slice(0, 3).map((tu) => (
                  <div key={tu.id} className="flex items-center justify-between text-xs">
                    <span className="text-neutral-600">
                      {formatPrice(tu.amount)} via {tu.method} ({tu.reference})
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        tu.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : tu.status === 'rejected'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {tu.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Top Up Wallet Modal */}
          {showTopUp && (
            <div
              className="fixed inset-0 z-[75] flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
              onClick={() => setShowTopUp(false)}
            >
              <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const amt = parseFloat(topUpAmount);
                  const res = await requestWalletTopUp(amt, topUpMethod, topUpRef);
                  if (res.ok) {
                    setShowTopUp(false);
                    setTopUpRef('');
                  } else {
                    showToast(res.message, 'info');
                  }
                }}
                className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-[#F05206]" />
                    <h3 className="text-base font-extrabold text-neutral-950">Top Up Jumarta Wallet</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTopUp(false)}
                    aria-label="Close top up modal"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {['25', '50', '100', '250'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTopUpAmount(preset)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        topUpAmount === preset
                          ? 'bg-[#F05206] text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-[#FFF2EC] hover:text-[#F05206]'
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">Amount (USD)</span>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm font-bold focus:border-[#F05206] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">Payment Method</span>
                  <select
                    value={topUpMethod}
                    onChange={(e) => setTopUpMethod(e.target.value)}
                    className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm font-semibold focus:border-[#F05206] focus:outline-none"
                  >
                    <option>Bank Transfer</option>
                    <option>Debit / Credit Card</option>
                    <option>Mobile Money</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">
                    Transfer Reference (optional)
                  </span>
                  <input
                    type="text"
                    value={topUpRef}
                    onChange={(e) => setTopUpRef(e.target.value)}
                    placeholder="e.g. TXN-984210"
                    className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
                  />
                </label>

                <p className="text-[11px] leading-relaxed text-neutral-500">
                  Your top-up request is sent live to the Jumarta Admin Panel. Once approved, funds reflect in your wallet immediately.
                </p>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#F05206] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-[#D94600]"
                >
                  Submit Top-Up Request
                </button>
              </form>
            </div>
          )}

          {/* Multi-Vendor Marketplace Section */}
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-extrabold tracking-wider text-neutral-400 uppercase">
              My Marketplace
            </h2>
            <div className="divide-y divide-neutral-100 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm">
              {marketplaceMenu.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAccountSubView(id)}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#FFF8F4]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF2EC] text-[#F05206]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-sm font-bold text-neutral-900">{label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {badge !== undefined && badge > 0 && (
                      <span className="rounded-full bg-[#F05206] px-2 py-0.5 text-[10.5px] font-bold text-white">
                        {badge}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-neutral-300" />
                  </div>
                </button>
              ))}
            </div>
          </section>


          {/* Account Settings Section */}
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-extrabold tracking-wider text-neutral-400 uppercase">
              Account Settings
            </h2>
            <div className="divide-y divide-neutral-100 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm">
              {settingsMenu.map(({ id, label, icon: Icon, danger }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAccountSubView(id)}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-neutral-50"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        danger ? 'bg-red-50 text-red-600' : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span
                      className={`text-sm font-bold ${
                        danger ? 'text-red-600' : 'text-neutral-900'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-300" />
                </button>
              ))}
            </div>
          </section>


          {/* Logout Button */}
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-white py-3.5 text-sm font-extrabold text-neutral-800 shadow-sm transition hover:border-[#F05206] hover:bg-[#FFF2EC] hover:text-[#F05206]"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </>
      ) : accountSubView === 'orders' ? (
        renderOrders()
      ) : accountSubView === 'inbox' ? (
        renderInbox()
      ) : accountSubView === 'reviews' ? (
        renderReviews()
      ) : accountSubView === 'recent' ? (
        renderRecent()
      ) : accountSubView === 'sellers' ? (
        renderSellers()
      ) : accountSubView === 'addresses' ? (
        renderAddresses()
      ) : accountSubView === 'management' ? (
        renderManagement()
      ) : accountSubView === 'notifications' ? (
        renderNotifications()
      ) : accountSubView === 'privacy' ? (
        renderPrivacy()
      ) : (
        renderCloseAccount()
      )}

      {/* Account Page Footer â€” Jumarta Logo, Wordmark & Social Media Links */}
      <footer className="mt-10 flex flex-col items-center rounded-[2rem] border border-orange-100 bg-gradient-to-b from-[#FFF8F4] to-white px-6 py-8 text-center">
        <div className="overflow-hidden rounded-2xl shadow-md shadow-orange-200/70">
          <img
            src="/jumarta-logo.jpg"
            alt="Jumarta Logo"
            className="h-16 w-16 object-cover sm:h-20 sm:w-20"
          />
        </div>
        <h3 className="mt-3 text-xl font-extrabold tracking-tight text-neutral-950">
          Jumarta
        </h3>
        <p className="mt-0.5 max-w-xs text-xs text-neutral-500">
          Everything you love to buy & trusted pros you need to book â€” all in one marketplace.
        </p>

        {/* Placeholder Social Media Links (X, Instagram, Facebook) */}
        <div className="mt-5 flex items-center justify-center gap-3">
          {/* X (Twitter) */}
          <a
            href="#x-placeholder"
            onClick={(e) => {
              e.preventDefault();
              showToast('Placeholder link â€” connect your X profile later', 'info');
            }}
            aria-label="Follow Jumarta on X (Twitter)"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm transition hover:border-[#F05206] hover:bg-[#F05206] hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>

          {/* Instagram */}
          <a
            href="#instagram-placeholder"
            onClick={(e) => {
              e.preventDefault();
              showToast('Placeholder link â€” connect your Instagram later', 'info');
            }}
            aria-label="Follow Jumarta on Instagram"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm transition hover:border-[#F05206] hover:bg-[#F05206] hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>

          {/* Facebook */}
          <a
            href="#facebook-placeholder"
            onClick={(e) => {
              e.preventDefault();
              showToast('Placeholder link â€” connect your Facebook page later', 'info');
            }}
            aria-label="Follow Jumarta on Facebook"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm transition hover:border-[#F05206] hover:bg-[#F05206] hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
              <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            </svg>
          </a>
        </div>

        <p className="mt-5 text-[11px] font-medium text-neutral-400">
          Â© {new Date().getFullYear()} Jumarta. All rights reserved.
        </p>
      </footer>
    </div>
  );
};
