import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Database,
  Image as ImageIcon,
  Layers,
  LogOut,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Store,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { CATEGORIES, formatPrice } from '../data/catalog';
import { uploadMediaFile } from '../lib/supabase';
import {
  createMessageDoc,
  createNotificationDoc,
  deleteBannerDoc,
  deleteListingDoc,
  deleteVendorDoc,
  fetchAllUsers,
  fetchMessages,
  fetchOrders,
  fetchServiceBookings,
  fetchWalletTopUps,
  saveBannerDoc,
  saveListingDoc,
  saveVendorDoc,
  updateOrderStatusDoc,
  updateServiceBookingStatusDoc,
  updateWalletTopUpStatusDoc,
  upsertUserDocument,
  type StoredMessageRecord,
} from '../lib/supabaseService';
import { useStore } from '../store/useStore';
import type { CatalogItem, Order, ServiceBooking, Vendor, WalletTopUp } from '../types';

type AdminTab = 'listings' | 'vendors' | 'banners' | 'orders' | 'inbox';

export const AdminPage: React.FC = () => {
  const {
    authUser,
    isAuthLoading,
    isAdmin,
    signIn,
    logout,
    items,
    vendors,
    heroBanners,
    secondaryBanners,
    storyBanners,
    orders: localOrders,
    serviceBookings: localBookings,
    walletTopUps: localTopUps,
    refreshBackend,
    showToast,
    appwriteConnected,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('listings');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Admin-wide data fetched from Supabase
  const [adminOrders, setAdminOrders] = useState<Order[]>(localOrders);
  const [adminBookings, setAdminBookings] = useState<ServiceBooking[]>(localBookings);
  const [adminTopUps, setAdminTopUps] = useState<WalletTopUp[]>(localTopUps);
  const [allMessages, setAllMessages] = useState<StoredMessageRecord[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [inboxReply, setInboxReply] = useState('');

  // Listing form
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [lTitle, setLTitle] = useState('');
  const [lType, setLType] = useState<'physical' | 'service'>('physical');
  const [lCategory, setLCategory] = useState('Electronics');
  const [lPrice, setLPrice] = useState('');
  const [lVendorId, setLVendorId] = useState(vendors[0]?.id ?? '');
  const [lPromoTag, setLPromoTag] = useState<'none' | 'flash' | 'top_deal' | 'featured'>('none');
  const [lImage, setLImage] = useState('');
  const [lDesc, setLDesc] = useState('');

  // Vendor form
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [vName, setVName] = useState('');
  const [vHandle, setVHandle] = useState('');
  const [vCategory, setVCategory] = useState('Electronics');
  const [vLocation, setVLocation] = useState('Citywide');
  const [vBio, setVBio] = useState('');
  const [vAvatar, setVAvatar] = useState('');
  const [vRating, setVRating] = useState('4.9');

  // Banner form
  const [bKind, setBKind] = useState<'hero' | 'molded' | 'circular'>('hero');
  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bBadge, setBBadge] = useState('NEW DROP');
  const [bImage, setBImage] = useState('');
  const [bTargetType, setBTargetType] = useState<'category' | 'item'>('category');
  const [bTargetId, setBTargetId] = useState('All');

  // Notification broadcast form
  const [nTitle, setNTitle] = useState('');
  const [nMessage, setNMessage] = useState('');
  const [nType, setNType] = useState<'promo' | 'order' | 'service' | 'message'>('promo');
  const [nUserId, setNUserId] = useState('all');

  const loadAdminData = useCallback(async () => {
    const [o, b, t, m] = await Promise.all([
      fetchOrders(),
      fetchServiceBookings(),
      fetchWalletTopUps(),
      fetchMessages(),
    ]);
    if (o) setAdminOrders(o);
    if (b) setAdminBookings(b);
    if (t) setAdminTopUps(t);
    if (m) setAllMessages(m);
  }, []);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  // Upload helper for Storage
  const handleFileUpload = async (file: File, onUrl: (url: string) => void) => {
    setBusy(true);
    try {
      const url = await uploadMediaFile(file);
      onUrl(url);
      showToast('Uploaded to Supabase Storage!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Storage upload failed — check bucket permissions.', 'info');
    } finally {
      setBusy(false);
    }
  };

  // Grouping messages into unified inbox threads
  const threads = useMemo(() => {
    const map = new Map<
      string,
      {
        threadId: string;
        channel: 'support' | 'vendor_dm';
        userId: string;
        userName: string;
        vendorId?: string;
        vendorName?: string;
        messages: StoredMessageRecord[];
        lastText: string;
        lastTime: string;
      }
    >();
    for (const m of allMessages) {
      const existing = map.get(m.threadId);
      if (!existing) {
        map.set(m.threadId, {
          threadId: m.threadId,
          channel: m.channel,
          userId: m.userId,
          userName: m.userName || 'Customer',
          vendorId: m.vendorId,
          vendorName: m.vendorName,
          messages: [m],
          lastText: m.text,
          lastTime: m.timestamp,
        });
      } else {
        existing.messages.push(m);
        existing.lastText = m.text;
        existing.lastTime = m.timestamp;
      }
    }
    return Array.from(map.values());
  }, [allMessages]);

  const escrowHeldTotal = useMemo(
    () =>
      adminBookings
        .filter((b) => b.status === 'in_escrow' || b.status === 'delivered' || b.status === 'disputed')
        .reduce((sum, b) => sum + b.escrowAmount, 0),
    [adminBookings]
  );

  // ---------------- AUTH GATE ----------------
  if (isAuthLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-white text-sm font-bold text-neutral-500">
        Checking admin session...
      </div>
    );
  }

  if (!authUser || !isAdmin) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#FFF8F4] p-4">
        <div className="w-full max-w-md rounded-3xl border border-orange-100 bg-white p-6 shadow-xl shadow-orange-100/60">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F05206] text-white shadow-lg shadow-orange-200">
              <Shield className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-neutral-950">Jumarta Admin Console</h1>
            <p className="mt-1 text-xs text-neutral-500">
              Role-protected access. Sign in with your Admin Supabase email.
            </p>
          </div>

          {authUser && !isAdmin && (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-center text-xs font-semibold text-red-700">
              Signed in as <strong>{authUser.email}</strong>, which does not have the <code>admin</code> role.
              <button
                type="button"
                onClick={logout}
                className="mt-2 block w-full rounded-full bg-red-600 py-2 font-bold text-white"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setLoginError(null);
              setBusy(true);
              const res = await signIn(loginEmail, loginPassword);
              setBusy(false);
              if (!res.ok) setLoginError(res.message || 'Sign in failed.');
            }}
            className="mt-5 space-y-3"
          >
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Admin email (e.g. admin@jumarta.com)"
              className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
            />
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password"
              className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-[#F05206] focus:outline-none"
            />
            {loginError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-[#F05206] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-[#D94600] disabled:opacity-60"
            >
              {busy ? 'Signing in...' : 'Sign In to Admin'}
            </button>
          </form>

          <a
            href="/"
            className="mt-5 flex items-center justify-center gap-1.5 text-xs font-bold text-neutral-500 hover:text-[#F05206]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Storefront
          </a>
        </div>
      </div>
    );
  }

  // ---------------- ACTIONS ----------------
  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveListingDoc({
        id: editingListingId || undefined,
        title: lTitle.trim(),
        type: lType,
        category: lCategory,
        price: parseFloat(lPrice) || 0,
        vendorId: lVendorId || vendors[0]?.id || '',
        image: lImage.trim() || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
        gallery: lImage.trim() ? [lImage.trim()] : undefined,
        description: lDesc.trim(),
        promoTag: lPromoTag === 'none' ? undefined : lPromoTag,
        isFlashSale: lPromoTag === 'flash',
        isTopDeal: lPromoTag === 'top_deal',
        isFeaturedService: lPromoTag === 'featured',
      });
      await refreshBackend();
      setEditingListingId(null);
      setLTitle('');
      setLPrice('');
      setLImage('');
      setLDesc('');
      showToast(editingListingId ? 'Listing updated live!' : 'Listing added live!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save listing — ensure `listings` collection exists.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveVendorDoc({
        id: editingVendorId || undefined,
        name: vName.trim(),
        handle: vHandle.trim() || `@${vName.toLowerCase().replace(/\s+/g, '')}`,
        category: vCategory,
        location: vLocation,
        bio: vBio.trim(),
        avatar: vAvatar.trim() || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=200&q=80',
        rating: parseFloat(vRating) || 4.8,
        reviewCount: 0,
        followers: 0,
        verified: true,
        responseTime: 'Usually replies in 15 min',
      });
      await refreshBackend();
      setEditingVendorId(null);
      setVName('');
      setVHandle('');
      setVBio('');
      setVAvatar('');
      showToast(editingVendorId ? 'Vendor updated!' : 'Vendor profile created!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save vendor — ensure `vendors` collection exists.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveBannerDoc({
        kind: bKind,
        title: bTitle.trim(),
        subtitle: bSubtitle.trim(),
        badge: bBadge.trim(),
        image: bImage.trim(),
        targetType: bTargetType,
        targetId: bTargetId.trim() || 'All',
      });
      await refreshBackend();
      setBTitle('');
      setBSubtitle('');
      setBImage('');
      showToast('Banner published live to Storefront!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to publish banner.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handlePushNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle.trim() || !nMessage.trim()) return;
    setBusy(true);
    try {
      await createNotificationDoc({
        userId: nUserId.trim() || 'all',
        title: nTitle.trim(),
        message: nMessage.trim(),
        type: nType,
        targetTab: 'home',
      });
      setNTitle('');
      setNMessage('');
      showToast('Realtime notification pushed to users!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to push notification.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleTopUpDecision = async (tu: WalletTopUp, decision: 'approved' | 'rejected') => {
    setBusy(true);
    try {
      await updateWalletTopUpStatusDoc(tu.id, decision);
      if (decision === 'approved') {
        const users = await fetchAllUsers();
        const target = users.find((u) => u.user.id === tu.userId);
        const currentBal = target?.user.walletBalance ?? 0;
        await upsertUserDocument(tu.userId, { walletBalance: currentBal + tu.amount });
        await createNotificationDoc({
          userId: tu.userId,
          title: `Wallet Top-Up Approved (+${formatPrice(tu.amount)})`,
          message: `Your top-up via ${tu.method} (${tu.reference}) is approved and added to your wallet.`,
          type: 'order',
          targetTab: 'account',
        });
      }
      await loadAdminData();
      showToast(`Top-up ${decision}!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not update top-up.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const handleEscrowAction = async (bk: ServiceBooking, action: 'completed' | 'refunded') => {
    setBusy(true);
    try {
      await updateServiceBookingStatusDoc(bk.id, action);
      if (action === 'refunded') {
        const users = await fetchAllUsers();
        const target = users.find((u) => u.user.id === bk.userId);
        const currentBal = target?.user.walletBalance ?? 0;
        await upsertUserDocument(bk.userId, { walletBalance: currentBal + bk.escrowAmount });
        await createNotificationDoc({
          userId: bk.userId,
          title: `Escrow Refunded (+${formatPrice(bk.escrowAmount)})`,
          message: `Admin refunded your disputed booking for ${bk.listingTitle} back to your Jumarta Wallet.`,
          type: 'service',
          targetTab: 'account',
          targetSubView: 'orders',
        });
      } else {
        await createNotificationDoc({
          userId: bk.userId,
          title: `Escrow Payment Released`,
          message: `Admin marked ${bk.listingTitle} completed and released ${formatPrice(bk.escrowAmount)} to ${bk.vendorName || 'vendor'}.`,
          type: 'service',
          targetTab: 'account',
          targetSubView: 'orders',
        });
      }
      await loadAdminData();
      showToast(action === 'refunded' ? 'Refunded to user wallet' : 'Escrow released to vendor', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Escrow update failed.', 'info');
    } finally {
      setBusy(false);
    }
  };

  const activeThread = threads.find((t) => t.threadId === selectedThreadId);

  const navTabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'listings', label: 'Listings', icon: Layers },
    { id: 'vendors', label: 'Vendors', icon: Store },
    { id: 'banners', label: 'Banners & Alerts', icon: Bell },
    { id: 'orders', label: 'Orders & Escrow', icon: Wallet },
    { id: 'inbox', label: 'Unified Inbox', icon: MessageSquare },
  ];

  return (
    <div className="min-h-dvh bg-[#F9FAFB] text-neutral-900">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <img src="/jumarta-logo.jpg" alt="Jumarta" className="h-9 w-9 rounded-xl object-cover" />
            <div>
              <h1 className="text-base font-extrabold leading-tight text-neutral-950">
                Jumarta Master Admin
              </h1>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold">
                <Database className="h-3 w-3 text-[#F05206]" />
                <span className={appwriteConnected ? 'text-emerald-600' : 'text-amber-600'}>
                  {appwriteConnected ? 'Connected to Supabase Live' : 'Setup Pending (Using local seed)'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                refreshBackend();
                loadAdminData();
                showToast('Synced with Supabase', 'info');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 hover:border-[#F05206] hover:text-[#F05206]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Sync
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2EC] px-3.5 py-1.5 text-xs font-bold text-[#F05206] hover:bg-[#F05206] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Storefront
            </a>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-neutral-800"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
          {navTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === id
                  ? 'bg-[#F05206] text-white shadow-sm'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-[#FFF2EC] hover:text-[#F05206]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'Listings', value: items.length, icon: Layers },
            { label: 'Vendors', value: vendors.length, icon: Store },
            { label: 'Pending Top-Ups', value: adminTopUps.filter((t) => t.status === 'pending').length, icon: Wallet },
            { label: 'Held in Escrow', value: formatPrice(escrowHeldTotal), icon: Shield },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-neutral-500">{k.label}</p>
                <k.icon className="h-4 w-4 text-[#F05206]" />
              </div>
              <p className="mt-1.5 text-2xl font-extrabold text-neutral-950">{k.value}</p>
            </div>
          ))}
        </div>

        {/* 1. LISTINGS & CATEGORIES MANAGER */}
        {tab === 'listings' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveListing}
              className="space-y-3 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm lg:col-span-5"
            >
              <h2 className="text-sm font-extrabold text-neutral-950">
                {editingListingId ? 'Edit Listing' : 'Add Good or Service'}
              </h2>
              <input
                required
                value={lTitle}
                onChange={(e) => setLTitle(e.target.value)}
                placeholder="Listing title"
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={lType}
                  onChange={(e) => setLType(e.target.value as 'physical' | 'service')}
                  className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-bold focus:border-[#F05206] focus:outline-none"
                >
                  <option value="physical">Physical Good (Cart)</option>
                  <option value="service">Service (Escrow Book)</option>
                </select>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={lPrice}
                  onChange={(e) => setLPrice(e.target.value)}
                  placeholder="Price ($)"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={lCategory}
                  onChange={(e) => setLCategory(e.target.value)}
                  className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold focus:border-[#F05206] focus:outline-none"
                >
                  {CATEGORIES.filter((c) => !['All', 'Physical Goods'].includes(c)).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={lVendorId}
                  onChange={(e) => setLVendorId(e.target.value)}
                  className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold focus:border-[#F05206] focus:outline-none"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
              <select
                value={lPromoTag}
                onChange={(e) => setLPromoTag(e.target.value as typeof lPromoTag)}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold focus:border-[#F05206] focus:outline-none"
              >
                <option value="none">No Promo Section</option>
                <option value="flash">Flash Sales</option>
                <option value="top_deal">Top Deals</option>
                <option value="featured">Featured Service</option>
              </select>
              <div className="flex gap-2">
                <input
                  value={lImage}
                  onChange={(e) => setLImage(e.target.value)}
                  placeholder="Image URL or upload →"
                  className="h-10 flex-1 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl bg-[#FFF2EC] px-3 text-xs font-bold text-[#F05206] hover:bg-[#FFE5D6]">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, setLImage);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={lDesc}
                onChange={(e) => setLDesc(e.target.value)}
                placeholder="Description..."
                className="w-full rounded-xl border border-neutral-200 p-3 text-xs focus:border-[#F05206] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white hover:bg-[#D94600]"
              >
                <Plus className="h-4 w-4" />
                {editingListingId ? 'Update Listing' : 'Publish Listing'}
              </button>
            </form>

            <div className="space-y-2.5 lg:col-span-7">
              {items.map((item: CatalogItem) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-white p-3 shadow-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img src={item.image} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-neutral-900">{item.title}</p>
                      <p className="text-xs text-neutral-500">
                        {item.type === 'service' ? 'Service' : 'Good'} • {item.category} •{' '}
                        <strong className="text-[#F05206]">{formatPrice(item.price)}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingListingId(item.id);
                        setLTitle(item.title);
                        setLType(item.type);
                        setLCategory(item.category);
                        setLPrice(String(item.price));
                        setLVendorId(item.vendorId);
                        setLImage(item.image);
                        setLDesc(item.description);
                        setLPromoTag(
                          item.isFlashSale ? 'flash' : item.isTopDeal ? 'top_deal' : item.isFeaturedService ? 'featured' : 'none'
                        );
                      }}
                      className="rounded-lg bg-neutral-100 px-2.5 py-1.5 text-xs font-bold text-neutral-700 hover:bg-[#FFF2EC] hover:text-[#F05206]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteListingDoc(item.id);
                          await refreshBackend();
                          showToast('Listing deleted');
                        } catch {
                          showToast('Delete failed (item may be local seed)', 'info');
                        }
                      }}
                      className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete listing"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. VENDOR PROFILE MANAGER */}
        {tab === 'vendors' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveVendor}
              className="space-y-3 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm lg:col-span-5"
            >
              <h2 className="text-sm font-extrabold text-neutral-950">
                {editingVendorId ? 'Edit Vendor Profile' : 'Create Vendor / Expert'}
              </h2>
              <input
                required
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                placeholder="Shop or Expert Name"
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={vHandle}
                  onChange={(e) => setVHandle(e.target.value)}
                  placeholder="@handle"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <input
                  value={vRating}
                  onChange={(e) => setVRating(e.target.value)}
                  placeholder="Rating (e.g. 4.9)"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={vCategory}
                  onChange={(e) => setVCategory(e.target.value)}
                  placeholder="Specialty Category"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <input
                  value={vLocation}
                  onChange={(e) => setVLocation(e.target.value)}
                  placeholder="Location"
                  className="h-10 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <input
                  value={vAvatar}
                  onChange={(e) => setVAvatar(e.target.value)}
                  placeholder="Avatar URL or upload →"
                  className="h-10 flex-1 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <label className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-[#FFF2EC] px-3 text-xs font-bold text-[#F05206]">
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, setVAvatar);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={vBio}
                onChange={(e) => setVBio(e.target.value)}
                placeholder="Vendor bio..."
                className="w-full rounded-xl border border-neutral-200 p-3 text-xs focus:border-[#F05206] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white hover:bg-[#D94600]"
              >
                {editingVendorId ? 'Save Vendor Changes' : 'Create Vendor Profile'}
              </button>
            </form>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {vendors.map((v: Vendor) => (
                <div key={v.id} className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-3">
                    <img src={v.avatar} alt={v.name} className="h-12 w-12 rounded-2xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-neutral-900">{v.name}</p>
                      <p className="text-xs text-neutral-500">
                        {v.handle} • ★ {v.rating}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-neutral-600">{v.bio}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVendorId(v.id);
                        setVName(v.name);
                        setVHandle(v.handle);
                        setVCategory(v.category);
                        setVLocation(v.location);
                        setVBio(v.bio);
                        setVAvatar(v.avatar);
                        setVRating(String(v.rating));
                      }}
                      className="rounded-lg bg-neutral-100 px-3 py-1 text-xs font-bold text-neutral-700 hover:bg-[#FFF2EC] hover:text-[#F05206]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteVendorDoc(v.id);
                          await refreshBackend();
                          showToast('Vendor deleted');
                        } catch {
                          showToast('Delete failed (vendor may be local seed)', 'info');
                        }
                      }}
                      className="rounded-lg px-2 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. BANNERS & NOTIFICATIONS CONTROLLER */}
        {tab === 'banners' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <form
                onSubmit={handleSaveBanner}
                className="space-y-3 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm"
              >
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-neutral-950">
                  <ImageIcon className="h-4 w-4 text-[#F05206]" />
                  Upload / Add Storefront Banner
                </h2>
                <select
                  value={bKind}
                  onChange={(e) => setBKind(e.target.value as typeof bKind)}
                  className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-bold focus:border-[#F05206] focus:outline-none"
                >
                  <option value="hero">Hero Carousel Banner</option>
                  <option value="molded">Molded Secondary Promo Banner</option>
                  <option value="circular">Circular Story Quick-Pick</option>
                </select>
                <input
                  required
                  value={bTitle}
                  onChange={(e) => setBTitle(e.target.value)}
                  placeholder="Title / Label"
                  className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
                />
                <input
                  value={bSubtitle}
                  onChange={(e) => setBSubtitle(e.target.value)}
                  placeholder="Subtitle (for Hero/Molded)"
                  className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    value={bBadge}
                    onChange={(e) => setBBadge(e.target.value)}
                    placeholder="Badge (e.g. FLASH DROP)"
                    className="h-10 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                  />
                  <select
                    value={bTargetType}
                    onChange={(e) => setBTargetType(e.target.value as 'category' | 'item')}
                    className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="category">Link to Category</option>
                    <option value="item">Link to Listing ID</option>
                  </select>
                </div>
                <input
                  value={bTargetId}
                  onChange={(e) => setBTargetId(e.target.value)}
                  placeholder="Target Category name or Listing ID"
                  className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    required
                    value={bImage}
                    onChange={(e) => setBImage(e.target.value)}
                    placeholder="Banner image URL or upload →"
                    className="h-10 flex-1 rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
                  />
                  <label className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-[#FFF2EC] px-3 text-xs font-bold text-[#F05206]">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, setBImage);
                      }}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white hover:bg-[#D94600]"
                >
                  Publish Banner Live
                </button>
              </form>

              <div className="rounded-3xl border border-neutral-100 bg-white p-4 shadow-sm">
                <p className="mb-2 text-xs font-extrabold text-neutral-500 uppercase">
                  Active Banners ({heroBanners.length} Hero • {secondaryBanners.length} Molded • {storyBanners.length} Circular)
                </p>
                <div className="space-y-2">
                  {[...heroBanners, ...secondaryBanners].map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 p-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <img src={b.image} alt="" className="h-9 w-14 rounded-lg object-cover" />
                        <p className="truncate text-xs font-bold text-neutral-800">{b.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteBannerDoc(b.id);
                            await refreshBackend();
                            showToast('Banner deleted');
                          } catch {
                            showToast('Banner may be local seed', 'info');
                          }
                        }}
                        className="p-1.5 text-neutral-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <form
              onSubmit={handlePushNotification}
              className="h-fit space-y-3 rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-neutral-950">
                <Bell className="h-4 w-4 text-[#F05206]" />
                Send Real-Time Notification (Bell Icon)
              </h2>
              <input
                value={nUserId}
                onChange={(e) => setNUserId(e.target.value)}
                placeholder="Target user ID or 'all' for broadcast"
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-xs focus:border-[#F05206] focus:outline-none"
              />
              <select
                value={nType}
                onChange={(e) => setNType(e.target.value as typeof nType)}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-semibold"
              >
                <option value="promo">Promo / Flash Sale</option>
                <option value="order">Order Update</option>
                <option value="service">Service Booking</option>
                <option value="message">Message Alert</option>
              </select>
              <input
                required
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
                placeholder="Notification headline"
                className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-[#F05206] focus:outline-none"
              />
              <textarea
                required
                rows={3}
                value={nMessage}
                onChange={(e) => setNMessage(e.target.value)}
                placeholder="Notification message body..."
                className="w-full rounded-xl border border-neutral-200 p-3 text-xs focus:border-[#F05206] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#F05206] py-3 text-sm font-extrabold text-white hover:bg-[#D94600]"
              >
                <Send className="h-4 w-4" /> Push Live Alert
              </button>
            </form>
          </div>
        )}

        {/* 4. ORDERS & ESCROW MANAGEMENT */}
        {tab === 'orders' && (
          <div className="space-y-6">
            {/* Wallet Top-Ups */}
            <section className="rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-neutral-950">
                <Wallet className="h-4 w-4 text-[#F05206]" />
                Wallet Top-Up Requests
              </h2>
              {adminTopUps.length === 0 ? (
                <p className="text-xs text-neutral-400">No top-up requests yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {adminTopUps.map((tu) => (
                    <div
                      key={tu.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-100 bg-neutral-50 p-3.5"
                    >
                      <div>
                        <p className="text-sm font-extrabold text-neutral-900">
                          {formatPrice(tu.amount)} — {tu.userName} ({tu.userEmail})
                        </p>
                        <p className="text-xs text-neutral-500">
                          {tu.method} • Ref: {tu.reference}
                        </p>
                      </div>
                      {tu.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleTopUpDecision(tu, 'approved')}
                            className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Approve & Credit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTopUpDecision(tu, 'rejected')}
                            className="rounded-full bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="rounded-full bg-neutral-200 px-3 py-1 text-[11px] font-bold uppercase text-neutral-700">
                          {tu.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Escrow Bookings */}
            <section className="rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-neutral-950">
                <Shield className="h-4 w-4 text-[#F05206]" />
                Service Bookings & Escrow ({formatPrice(escrowHeldTotal)} currently held)
              </h2>
              <div className="space-y-3">
                {adminBookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-neutral-50 p-4"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-neutral-900">
                        {bk.listingTitle} • {formatPrice(bk.escrowAmount)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        Client: {bk.userName || bk.userId} • Vendor: {bk.vendorName || bk.vendorId} • {bk.scheduledDate} {bk.timeSlot}
                      </p>
                      {bk.disputeReason && (
                        <p className="mt-1 text-xs font-semibold text-red-600">
                          Dispute: “{bk.disputeReason}”
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold uppercase ${
                          bk.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : bk.status === 'disputed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-[#FFF2EC] text-[#F05206]'
                        }`}
                      >
                        {bk.status}
                      </span>
                      {(bk.status === 'in_escrow' || bk.status === 'delivered' || bk.status === 'disputed') && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEscrowAction(bk, 'completed')}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F05206] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#D94600]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Release
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEscrowAction(bk, 'refunded')}
                            className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 hover:border-red-400 hover:text-red-600"
                          >
                            Refund
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Physical Product Orders */}
            <section className="rounded-3xl border border-neutral-100 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-neutral-950">
                <Package className="h-4 w-4 text-[#F05206]" />
                Physical Product Orders
              </h2>
              <div className="space-y-2.5">
                {adminOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-100 bg-neutral-50 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-neutral-900">
                        Order #{ord.id} • {formatPrice(ord.total)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {ord.date} • {ord.addressSummary} • Tracking: {ord.trackingCode}
                      </p>
                    </div>
                    <select
                      value={ord.status}
                      onChange={async (e) => {
                        const next = e.target.value as Order['status'];
                        try {
                          await updateOrderStatusDoc(ord.id, next);
                          await loadAdminData();
                          showToast(`Order #${ord.id} → ${next}`, 'success');
                        } catch {
                          showToast('Could not update order status', 'info');
                        }
                      }}
                      className="h-9 rounded-full border border-neutral-200 bg-white px-3 text-xs font-bold text-neutral-800"
                    >
                      <option value="Placed">Placed</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* 5. UNIFIED SUPPORT & VENDOR INBOX */}
        {tab === 'inbox' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="divide-y divide-neutral-100 overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm lg:col-span-4">
              <div className="bg-neutral-50 px-4 py-3 text-xs font-extrabold text-neutral-500 uppercase">
                Conversations ({threads.length})
              </div>
              {threads.length === 0 ? (
                <p className="p-6 text-center text-xs text-neutral-400">
                  No live messages yet. Customer Support chats and Vendor DMs appear here in real time.
                </p>
              ) : (
                threads.map((t) => (
                  <button
                    key={t.threadId}
                    type="button"
                    onClick={() => setSelectedThreadId(t.threadId)}
                    className={`flex w-full items-start justify-between gap-2 p-4 text-left transition hover:bg-[#FFF8F4] ${
                      selectedThreadId === t.threadId ? 'bg-[#FFF2EC]' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-neutral-900">
                        {t.userName} {t.vendorName ? `→ ${t.vendorName}` : ''}
                      </p>
                      <p className="truncate text-xs text-neutral-500">{t.lastText}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        t.channel === 'support'
                          ? 'bg-[#F05206] text-white'
                          : 'bg-neutral-900 text-white'
                      }`}
                    >
                      {t.channel === 'support' ? 'Support' : 'Vendor DM'}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="flex min-h-[420px] flex-col overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm lg:col-span-8">
              {!activeThread ? (
                <div className="flex flex-1 items-center justify-center text-sm text-neutral-400">
                  Select a conversation to reply as Support or on behalf of a Vendor.
                </div>
              ) : (
                <>
                  <div className="border-b border-neutral-100 px-5 py-3.5">
                    <p className="text-sm font-extrabold text-neutral-950">
                      {activeThread.channel === 'support'
                        ? `Live Support — ${activeThread.userName}`
                        : `Vendor DM — Acting as ${activeThread.vendorName || 'Vendor'}`}
                    </p>
                  </div>
                  <div className="flex-1 space-y-2.5 overflow-y-auto bg-neutral-50 p-4">
                    {activeThread.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.senderRole === 'user' ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                            m.senderRole === 'user'
                              ? 'bg-white text-neutral-800 ring-1 ring-neutral-100'
                              : 'bg-[#F05206] text-white'
                          }`}
                        >
                          <p>{m.text}</p>
                          <p className="mt-1 text-[10px] opacity-70">
                            {m.senderRole} • {m.timestamp}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!inboxReply.trim()) return;
                      try {
                        await createMessageDoc({
                          threadId: activeThread.threadId,
                          channel: activeThread.channel,
                          userId: activeThread.userId,
                          userName: activeThread.userName,
                          vendorId: activeThread.vendorId,
                          vendorName: activeThread.vendorName,
                          senderRole: activeThread.channel === 'support' ? 'support' : 'vendor',
                          text: inboxReply.trim(),
                        });
                        setInboxReply('');
                        await loadAdminData();
                      } catch (err: any) {
                        showToast(err?.message || 'Could not send reply.', 'info');
                      }
                    }}
                    className="flex gap-2 border-t border-neutral-100 p-3"
                  >
                    <input
                      value={inboxReply}
                      onChange={(e) => setInboxReply(e.target.value)}
                      placeholder={
                        activeThread.channel === 'support'
                          ? 'Reply as Jumarta Support...'
                          : `Reply as ${activeThread.vendorName || 'Vendor'}...`
                      }
                      className="h-10 flex-1 rounded-full bg-neutral-100 px-4 text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F05206] text-white hover:bg-[#D94600]"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
