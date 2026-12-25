import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Models } from 'appwrite';
import {
  CATALOG_ITEMS,
  HERO_BANNERS,
  INITIAL_ADDRESSES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_REVIEWS,
  INITIAL_THREADS,
  INITIAL_USER,
  PROMO_CODES,
  SECONDARY_BANNERS,
  STORY_BANNERS,
  VENDORS,
} from '../data/catalog';
import { ADMIN_EMAILS, COLLECTIONS } from '../lib/appwrite';
import {
  buildThreadsFromMessages,
  completeEmailVerification,
  createMessageDoc,
  createNotificationDoc,
  createOrderDoc,
  createReviewDoc,
  createServiceBookingDoc,
  createWalletTopUpDoc,
  fetchBanners,
  fetchListings,
  fetchMessages,
  fetchNotifications,
  fetchOrders,
  fetchReviews,
  fetchServiceBookings,
  fetchUserDocument,
  fetchVendors,
  fetchWalletTopUps,
  getAuthAccount,
  mapListingDoc,
  mapMessageDoc,
  mapNotificationDoc,
  mapOrderDoc,
  mapServiceBookingDoc,
  mapTopUpDoc,
  markNotificationReadDoc,
  resendVerificationEmail,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
  subscribeToCollection,
  updateAccountName,
  updateServiceBookingStatusDoc,
  upsertUserDocument,
} from '../lib/appwriteService';
import type {
  AccountSubView,
  Address,
  CartItem,
  CatalogItem,
  ChatMessage,
  HeroBanner,
  MessageThread,
  NotificationItem,
  NotificationSettings,
  Order,
  Review,
  SecondaryBanner,
  ServiceBooking,
  StoryBanner,
  TabId,
  ToastMessage,
  UserProfile,
  Vendor,
  WalletTopUp,
} from '../types';

const STORAGE_KEY = 'jumarta_store_v2';

interface PersistedState {
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  serviceBookings: ServiceBooking[];
  walletTopUps: WalletTopUp[];
  addresses: Address[];
  followedVendorIds: string[];
  recentlyViewedIds: string[];
  reviews: Review[];
  threads: MessageThread[];
  supportMessages: ChatMessage[];
  notifications: NotificationItem[];
  user: UserProfile;
  notificationSettings: NotificationSettings;
  recentSearches: string[];
  isLoggedOut: boolean;
}

const INITIAL_SUPPORT_MESSAGES: ChatMessage[] = [
  {
    id: 'lc-1',
    sender: 'support',
    text: 'Hi! 👋 I’m Sara from Jumarta Customer Care. How can I help you with an order or service booking today?',
    timestamp: 'Just now',
  },
];

const INITIAL_SERVICE_BOOKINGS: ServiceBooking[] = [
  {
    id: 'bk-demo-1',
    userId: 'demo-user',
    userName: INITIAL_USER.fullName,
    listingId: 'srv-deep-clean',
    listingTitle: 'Full Home Deep Cleaning Service',
    listingImage: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&q=80',
    vendorId: 'v-sparklepro',
    vendorName: 'SparklePro Services',
    packageName: '2-Bedroom Apartment',
    scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    timeSlot: '11:00 AM',
    instructions: 'Ring bell #204 at the front gate.',
    escrowAmount: 119,
    status: 'in_escrow',
    createdAt: new Date().toISOString(),
  },
];

const defaultPersisted: PersistedState = {
  cart: [],
  wishlist: ['item-headphones', 'srv-deep-clean'],
  orders: INITIAL_ORDERS,
  serviceBookings: INITIAL_SERVICE_BOOKINGS,
  walletTopUps: [],
  addresses: INITIAL_ADDRESSES,
  followedVendorIds: ['v-novatech', 'v-sparklepro'],
  recentlyViewedIds: ['item-headphones', 'srv-brand-design', 'item-sneakers'],
  reviews: INITIAL_REVIEWS,
  threads: INITIAL_THREADS,
  supportMessages: INITIAL_SUPPORT_MESSAGES,
  notifications: INITIAL_NOTIFICATIONS,
  user: INITIAL_USER,
  notificationSettings: {
    orderUpdates: true,
    flashSales: true,
    vendorMessages: true,
    priceDrops: true,
    emailDigest: false,
    smsAlerts: true,
  },
  recentSearches: ['AeroPods', 'Deep Cleaning'],
  isLoggedOut: false,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPersisted;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...defaultPersisted,
      ...parsed,
      notificationSettings: {
        ...defaultPersisted.notificationSettings,
        ...(parsed.notificationSettings ?? {}),
      },
      user: {
        ...defaultPersisted.user,
        ...(parsed.user ?? {}),
        walletBalance: Number(parsed.user?.walletBalance ?? defaultPersisted.user.walletBalance),
      },
    };
  } catch {
    return defaultPersisted;
  }
}

export interface BookServiceInput {
  itemId: string;
  packageId?: string;
  packageName?: string;
  price: number;
  date: string;
  timeSlot: string;
  instructions?: string;
}

interface StoreContextValue {
  // Navigation
  activeTab: TabId;
  selectedItemId: string | null;
  categoryFilter: string;
  accountSubView: AccountSubView;
  searchQuery: string;
  isPageLoading: boolean;
  isNotificationOpen: boolean;
  isLiveChatOpen: boolean;
  isWhatsAppOpen: boolean;
  selectedThreadId: string | null;
  bookingModalItemId: string | null;

  setActiveTab: (tab: TabId, opts?: { category?: string; subView?: AccountSubView; showLoader?: boolean }) => void;
  openItem: (itemId: string) => void;
  closeItem: () => void;
  setCategoryFilter: (cat: string) => void;
  setAccountSubView: (subView: AccountSubView) => void;
  setSearchQuery: (q: string) => void;
  addRecentSearch: (q: string) => void;
  setNotificationOpen: (open: boolean) => void;
  setLiveChatOpen: (open: boolean) => void;
  setWhatsAppOpen: (open: boolean) => void;
  setSelectedThreadId: (id: string | null) => void;
  openBookingModal: (itemId: string) => void;
  closeBookingModal: () => void;
  triggerLoader: (ms?: number) => void;

  // Dynamic Catalog & Banners (from Appwrite with fallback)
  items: CatalogItem[];
  vendors: Vendor[];
  heroBanners: HeroBanner[];
  secondaryBanners: SecondaryBanner[];
  storyBanners: StoryBanner[];
  getItem: (id: string) => CatalogItem | undefined;
  getVendor: (id: string) => Vendor;
  appwriteConnected: boolean;
  refreshBackend: () => Promise<void>;

  // Auth
  authUser: Models.User<Models.Preferences> | null;
  isAuthLoading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signUp: (params: { email: string; password: string; name: string; username?: string }) => Promise<{ ok: boolean; message?: string }>;
  resendVerification: () => Promise<void>;

  // Data
  cart: CartItem[];
  cartCount: number;
  wishlist: string[];
  orders: Order[];
  serviceBookings: ServiceBooking[];
  walletTopUps: WalletTopUp[];
  addresses: Address[];
  followedVendorIds: string[];
  recentlyViewedIds: string[];
  reviews: Review[];
  threads: MessageThread[];
  supportMessages: ChatMessage[];
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  user: UserProfile;
  notificationSettings: NotificationSettings;
  recentSearches: string[];
  isLoggedOut: boolean;
  toasts: ToastMessage[];
  appliedPromo: string | null;

  // Actions
  addToCart: (itemId: string, opts?: { selectedOptions?: Record<string, string>; unitPrice?: number; silent?: boolean }) => void;
  incrementCartItem: (key: string) => void;
  decrementCartItem: (key: string) => void;
  removeCartItem: (key: string) => void;
  getItemQuantity: (itemId: string) => number;
  decrementItemById: (itemId: string) => void;
  clearCart: () => void;

  applyPromoCode: (code: string) => { ok: boolean; message: string };
  clearPromoCode: () => void;
  cartTotals: { subtotal: number; deliveryFee: number; discount: number; total: number };

  placeOrder: (addressId: string, paymentMethod: string) => Order | null;
  reorder: (order: Order) => void;

  // Wallet & Escrow Service Bookings
  requestWalletTopUp: (amount: number, method: string, reference: string) => Promise<{ ok: boolean; message: string }>;
  bookService: (input: BookServiceInput) => Promise<{ ok: boolean; message: string; booking?: ServiceBooking }>;
  confirmServiceDelivery: (bookingId: string) => Promise<void>;
  reportServiceIssue: (bookingId: string, reason: string) => Promise<void>;

  toggleWishlist: (itemId: string) => void;
  toggleFollowVendor: (vendorId: string) => void;
  addReview: (itemId: string, rating: number, comment: string) => void;

  saveAddress: (address: Omit<Address, 'id'> & { id?: string }) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  updateUser: (patch: Partial<UserProfile>) => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  startVendorChat: (vendorId: string) => void;
  sendThreadMessage: (threadId: string, text: string) => void;
  sendSupportMessage: (text: string) => void;
  markThreadRead: (threadId: string) => void;

  logout: () => void;
  loginDemo: () => void;
  closeAccount: () => void;

  showToast: (message: string, variant?: ToastMessage['variant']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);

  // Live Appwrite catalog & banner state (seeded with catalog.ts as instant fallback)
  const [items, setItems] = useState<CatalogItem[]>(CATALOG_ITEMS);
  const [vendors, setVendors] = useState<Vendor[]>(VENDORS);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(HERO_BANNERS);
  const [secondaryBanners, setSecondaryBanners] = useState<SecondaryBanner[]>(SECONDARY_BANNERS);
  const [storyBanners, setStoryBanners] = useState<StoryBanner[]>(STORY_BANNERS);
  const [appwriteConnected, setAppwriteConnected] = useState(false);

  // Auth state
  const [authUser, setAuthUser] = useState<Models.User<Models.Preferences> | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [activeTab, setActiveTabState] = useState<TabId>('home');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [accountSubView, setAccountSubView] = useState<AccountSubView>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isPageLoading, setIsPageLoading] = useState<boolean>(true);
  const [isNotificationOpen, setNotificationOpen] = useState<boolean>(false);
  const [isLiveChatOpen, setLiveChatOpen] = useState<boolean>(false);
  const [isWhatsAppOpen, setWhatsAppOpen] = useState<boolean>(false);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [bookingModalItemId, setBookingModalItemId] = useState<string | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const loaderTimerRef = useRef<number | null>(null);

  const getItem = useCallback((id: string) => items.find((i) => i.id === id), [items]);
  const getVendor = useCallback(
    (id: string) => vendors.find((v) => v.id === id) ?? vendors[0] ?? VENDORS[0],
    [vendors]
  );

  const isAdmin = useMemo(() => {
    const email = (authUser?.email || persisted.user.email || '').toLowerCase();
    return persisted.user.role === 'admin' || (Boolean(authUser) && ADMIN_EMAILS.includes(email));
  }, [authUser, persisted.user.email, persisted.user.role]);

  const triggerLoader = useCallback((ms = 520) => {
    setIsPageLoading(true);
    if (loaderTimerRef.current) window.clearTimeout(loaderTimerRef.current);
    loaderTimerRef.current = window.setTimeout(() => {
      setIsPageLoading(false);
    }, ms);
  }, []);

  const showToast = useCallback((message: string, variant: ToastMessage['variant'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  // Load live data from Appwrite
  const refreshBackend = useCallback(async () => {
    const [remoteVendors, remoteListings, remoteBanners, remoteReviews] = await Promise.all([
      fetchVendors(),
      fetchListings(),
      fetchBanners(),
      fetchReviews(),
    ]);

    let anyConnected = false;
    if (remoteVendors !== null) {
      anyConnected = true;
      if (remoteVendors.length > 0) setVendors(remoteVendors);
    }
    if (remoteListings !== null) {
      anyConnected = true;
      if (remoteListings.length > 0) setItems(remoteListings);
    }
    if (remoteBanners !== null) {
      anyConnected = true;
      if (remoteBanners.hero.length > 0) setHeroBanners(remoteBanners.hero);
      if (remoteBanners.secondary.length > 0) setSecondaryBanners(remoteBanners.secondary);
      if (remoteBanners.story.length > 0) setStoryBanners(remoteBanners.story);
    }
    if (remoteReviews !== null) {
      anyConnected = true;
      if (remoteReviews.length > 0) {
        setPersisted((prev) => ({ ...prev, reviews: remoteReviews }));
      }
    }

    const activeAuth = await getAuthAccount();
    setAuthUser(activeAuth);

    if (activeAuth) {
      const [userDoc, remoteOrders, remoteBookings, remoteTopUps, remoteNotifs, remoteMsgs] =
        await Promise.all([
          fetchUserDocument(activeAuth.$id, activeAuth),
          fetchOrders(activeAuth.$id),
          fetchServiceBookings(activeAuth.$id),
          fetchWalletTopUps(activeAuth.$id),
          fetchNotifications(activeAuth.$id),
          fetchMessages({ userId: activeAuth.$id }),
        ]);

      if (userDoc) {
        anyConnected = true;
        setPersisted((prev) => ({
          ...prev,
          user: userDoc.user,
          addresses: userDoc.addresses.length > 0 ? userDoc.addresses : prev.addresses,
          followedVendorIds: userDoc.followedVendorIds,
          recentlyViewedIds: userDoc.recentlyViewedIds.length > 0 ? userDoc.recentlyViewedIds : prev.recentlyViewedIds,
          wishlist: userDoc.wishlist,
          isLoggedOut: false,
        }));
      } else {
        const email = activeAuth.email;
        const role = ADMIN_EMAILS.includes(email.toLowerCase()) ? 'admin' : 'customer';
        setPersisted((prev) => ({
          ...prev,
          user: {
            ...prev.user,
            id: activeAuth.$id,
            email,
            fullName: activeAuth.name || prev.user.fullName,
            username: `@${email.split('@')[0]}`,
            role,
            emailVerified: activeAuth.emailVerification,
          },
          isLoggedOut: false,
        }));
      }

      if (remoteOrders !== null) {
        anyConnected = true;
        setPersisted((prev) => ({ ...prev, orders: remoteOrders }));
      }
      if (remoteBookings !== null) {
        anyConnected = true;
        setPersisted((prev) => ({ ...prev, serviceBookings: remoteBookings }));
      }
      if (remoteTopUps !== null) {
        anyConnected = true;
        setPersisted((prev) => ({ ...prev, walletTopUps: remoteTopUps }));
      }
      if (remoteNotifs !== null) {
        anyConnected = true;
        if (remoteNotifs.length > 0) {
          setPersisted((prev) => ({ ...prev, notifications: remoteNotifs }));
        }
      }
      if (remoteMsgs !== null && remoteMsgs.length > 0) {
        anyConnected = true;
        const builtThreads = buildThreadsFromMessages(remoteMsgs, remoteVendors ?? VENDORS);
        const support = remoteMsgs
          .filter((m) => m.channel === 'support')
          .map<ChatMessage>((m) => ({
            id: m.id,
            sender: m.senderRole,
            text: m.text,
            timestamp: m.timestamp,
          }));
        setPersisted((prev) => ({
          ...prev,
          threads: builtThreads.length > 0 ? builtThreads : prev.threads,
          supportMessages: support.length > 0 ? support : prev.supportMessages,
        }));
      }
    } else {
      const publicNotifs = await fetchNotifications();
      if (publicNotifs && publicNotifs.length > 0) {
        anyConnected = true;
        setPersisted((prev) => ({ ...prev, notifications: publicNotifs }));
      }
    }

    setAppwriteConnected(anyConnected);
    setIsAuthLoading(false);
  }, []);

  // Handle email verification redirect (?verify=1&userId=...&secret=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const userId = params.get('userId');
    const secret = params.get('secret');
    if (params.get('verify') === '1' && userId && secret) {
      completeEmailVerification(userId, secret)
        .then(() => {
          showToast('Email verified successfully!', 'success');
          window.history.replaceState({}, '', window.location.pathname);
          refreshBackend();
        })
        .catch(() => {
          showToast('Verification link expired or invalid', 'info');
        });
    }
  }, [refreshBackend, showToast]);

  // Initial branded load animation + Appwrite fetch
  useEffect(() => {
    triggerLoader(850);
    refreshBackend();
    return () => {
      if (loaderTimerRef.current) window.clearTimeout(loaderTimerRef.current);
    };
  }, [triggerLoader, refreshBackend]);

  // Appwrite Realtime subscriptions so Admin panel & Storefront stay live
  useEffect(() => {
    const unsubs: (() => void)[] = [];

    unsubs.push(
      subscribeToCollection(COLLECTIONS.listings, ({ events, payload }) => {
        if (!payload?.$id) return;
        const isDelete = events.some((e) => e.endsWith('.delete'));
        if (isDelete) {
          setItems((prev) => prev.filter((i) => i.id !== payload.$id));
        } else {
          const mapped = mapListingDoc(payload);
          setItems((prev) => {
            const exists = prev.some((i) => i.id === mapped.id);
            return exists ? prev.map((i) => (i.id === mapped.id ? mapped : i)) : [mapped, ...prev];
          });
        }
      })
    );

    unsubs.push(
      subscribeToCollection(COLLECTIONS.banners, () => {
        fetchBanners().then((res) => {
          if (!res) return;
          if (res.hero.length > 0) setHeroBanners(res.hero);
          if (res.secondary.length > 0) setSecondaryBanners(res.secondary);
          if (res.story.length > 0) setStoryBanners(res.story);
        });
      })
    );

    unsubs.push(
      subscribeToCollection(COLLECTIONS.notifications, ({ events, payload }) => {
        if (!payload?.$id) return;
        const isCreate = events.some((e) => e.endsWith('.create'));
        if (isCreate) {
          const targetUser = String(payload.user_id || 'all');
          if (targetUser === 'all' || (authUser && targetUser === authUser.$id)) {
            const notif = mapNotificationDoc(payload);
            setPersisted((prev) => {
              if (prev.notifications.some((n) => n.id === notif.id)) return prev;
              return { ...prev, notifications: [notif, ...prev.notifications] };
            });
            showToast(notif.title, 'info');
          }
        }
      })
    );

    unsubs.push(
      subscribeToCollection(COLLECTIONS.serviceBookings, ({ payload }) => {
        if (!payload?.$id) return;
        if (authUser && payload.user_id !== authUser.$id) return;
        const bk = mapServiceBookingDoc(payload);
        setPersisted((prev) => {
          const exists = prev.serviceBookings.some((b) => b.id === bk.id);
          return {
            ...prev,
            serviceBookings: exists
              ? prev.serviceBookings.map((b) => (b.id === bk.id ? bk : b))
              : [bk, ...prev.serviceBookings],
          };
        });
      })
    );

    unsubs.push(
      subscribeToCollection(COLLECTIONS.orders, ({ payload }) => {
        if (!payload?.$id) return;
        if (authUser && payload.user_id !== authUser.$id) return;
        const ord = mapOrderDoc(payload);
        setPersisted((prev) => {
          const exists = prev.orders.some((o) => o.id === ord.id);
          return {
            ...prev,
            orders: exists
              ? prev.orders.map((o) => (o.id === ord.id ? ord : o))
              : [ord, ...prev.orders],
          };
        });
      })
    );

    unsubs.push(
      subscribeToCollection(COLLECTIONS.walletTopups, ({ payload }) => {
        if (!payload?.$id) return;
        if (authUser && payload.user_id !== authUser.$id) return;
        const tu = mapTopUpDoc(payload);
        setPersisted((prev) => {
          const exists = prev.walletTopUps.some((t) => t.id === tu.id);
          return {
            ...prev,
            walletTopUps: exists
              ? prev.walletTopUps.map((t) => (t.id === tu.id ? tu : t))
              : [tu, ...prev.walletTopUps],
          };
        });
        if (tu.status === 'approved' && authUser) {
          fetchUserDocument(authUser.$id, authUser).then((doc) => {
            if (doc) setPersisted((prev) => ({ ...prev, user: doc.user }));
          });
        }
      })
    );

    unsubs.push(
      subscribeToCollection(COLLECTIONS.messages, ({ events, payload }) => {
        if (!payload?.$id) return;
        if (!events.some((e) => e.endsWith('.create'))) return;
        const rec = mapMessageDoc(payload);
        if (authUser && rec.userId && rec.userId !== authUser.$id) return;

        if (rec.channel === 'support') {
          setPersisted((prev) => {
            if (prev.supportMessages.some((m) => m.id === rec.id)) return prev;
            return {
              ...prev,
              supportMessages: [
                ...prev.supportMessages,
                { id: rec.id, sender: rec.senderRole, text: rec.text, timestamp: rec.timestamp },
              ],
            };
          });
        } else {
          setPersisted((prev) => {
            const existing = prev.threads.find((t) => t.id === rec.threadId);
            const msg: ChatMessage = {
              id: rec.id,
              sender: rec.senderRole,
              text: rec.text,
              timestamp: rec.timestamp,
            };
            if (!existing) {
              const v = getVendor(rec.vendorId || '');
              return {
                ...prev,
                threads: [
                  {
                    id: rec.threadId,
                    title: v.name,
                    subtitle: rec.text,
                    vendorId: rec.vendorId,
                    avatar: v.avatar,
                    unread: rec.senderRole === 'vendor' ? 1 : 0,
                    updatedAt: rec.timestamp,
                    messages: [msg],
                  },
                  ...prev.threads,
                ],
              };
            }
            if (existing.messages.some((m) => m.id === rec.id)) return prev;
            return {
              ...prev,
              threads: prev.threads.map((t) =>
                t.id === rec.threadId
                  ? {
                      ...t,
                      messages: [...t.messages, msg],
                      subtitle: rec.text,
                      updatedAt: rec.timestamp,
                      unread: rec.senderRole === 'vendor' ? t.unread + 1 : t.unread,
                    }
                  : t
              ),
            };
          });
        }
      })
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authUser, getVendor, showToast]);

  // Persist to localStorage for instant reloads & offline fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // ignore storage quota errors
    }
  }, [persisted]);

  // Helper to sync user doc fields to Appwrite when logged in
  const syncUserPatch = useCallback(
    (patch: Parameters<typeof upsertUserDocument>[1]) => {
      if (!authUser) return;
      upsertUserDocument(authUser.$id, patch).catch(() => {});
    },
    [authUser]
  );

  // Auth actions
  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        await signInWithEmail(email, password);
        await refreshBackend();
        showToast('Signed in successfully!', 'success');
        return { ok: true };
      } catch (err: any) {
        return { ok: false, message: err?.message || 'Invalid email or password.' };
      }
    },
    [refreshBackend, showToast]
  );

  const signUp = useCallback(
    async (params: { email: string; password: string; name: string; username?: string }) => {
      try {
        await signUpWithEmail(params);
        await refreshBackend();
        showToast('Account created! Check your inbox to verify your email.', 'success');
        return { ok: true };
      } catch (err: any) {
        return { ok: false, message: err?.message || 'Could not create account.' };
      }
    },
    [refreshBackend, showToast]
  );

  const resendVerification = useCallback(async () => {
    try {
      await resendVerificationEmail();
      showToast('Verification email sent!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not send verification email yet.', 'info');
    }
  }, [showToast]);

  const setActiveTab = useCallback(
    (tab: TabId, opts?: { category?: string; subView?: AccountSubView; showLoader?: boolean }) => {
      setSelectedItemId(null);
      setActiveTabState(tab);
      if (opts?.category) setCategoryFilter(opts.category);
      if (opts?.subView) setAccountSubView(opts.subView);
      else if (tab === 'account') setAccountSubView('overview');
      if (opts?.showLoader) triggerLoader(380);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [triggerLoader]
  );

  const openItem = useCallback(
    (itemId: string) => {
      setSelectedItemId(itemId);
      setPersisted((prev) => {
        const nextRecent = [itemId, ...prev.recentlyViewedIds.filter((id) => id !== itemId)].slice(0, 12);
        syncUserPatch({ recentlyViewedIds: nextRecent });
        return { ...prev, recentlyViewedIds: nextRecent };
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncUserPatch]
  );

  const closeItem = useCallback(() => {
    setSelectedItemId(null);
  }, []);

  const openBookingModal = useCallback((itemId: string) => {
    setBookingModalItemId(itemId);
  }, []);

  const closeBookingModal = useCallback(() => {
    setBookingModalItemId(null);
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setPersisted((prev) => ({
      ...prev,
      recentSearches: [trimmed, ...prev.recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6),
    }));
  }, []);

  // Cart actions — STRICTLY for physical "good" listings only
  const addToCart = useCallback(
    (
      itemId: string,
      opts?: {
        selectedOptions?: Record<string, string>;
        unitPrice?: number;
        silent?: boolean;
      }
    ) => {
      const item = getItem(itemId);
      if (!item) return;
      if (item.type === 'service') {
        setBookingModalItemId(itemId);
        return;
      }

      const optKey = opts?.selectedOptions
        ? Object.entries(opts.selectedOptions)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}:${v}`)
            .join('|')
        : '';
      const key = `${itemId}::${optKey}`;
      const price = opts?.unitPrice ?? item.price;

      setPersisted((prev) => {
        const existing = prev.cart.find((c) => c.key === key);
        if (existing) {
          return {
            ...prev,
            cart: prev.cart.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c)),
          };
        }
        return {
          ...prev,
          cart: [
            ...prev.cart,
            {
              key,
              itemId,
              quantity: 1,
              selectedOptions: opts?.selectedOptions,
              unitPrice: price,
            },
          ],
        };
      });

      if (!opts?.silent) {
        showToast('Added to Cart', 'success');
      }
    },
    [getItem, showToast]
  );

  const incrementCartItem = useCallback((key: string) => {
    setPersisted((prev) => ({
      ...prev,
      cart: prev.cart.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c)),
    }));
  }, []);

  const decrementCartItem = useCallback((key: string) => {
    setPersisted((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.key === key ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0),
    }));
  }, []);

  const removeCartItem = useCallback(
    (key: string) => {
      setPersisted((prev) => ({
        ...prev,
        cart: prev.cart.filter((c) => c.key !== key),
      }));
      showToast('Removed from Cart');
    },
    [showToast]
  );

  const getItemQuantity = useCallback(
    (itemId: string) => persisted.cart.filter((c) => c.itemId === itemId).reduce((sum, c) => sum + c.quantity, 0),
    [persisted.cart]
  );

  const decrementItemById = useCallback((itemId: string) => {
    setPersisted((prev) => {
      const idx = [...prev.cart].reverse().findIndex((c) => c.itemId === itemId);
      if (idx === -1) return prev;
      const realIndex = prev.cart.length - 1 - idx;
      const target = prev.cart[realIndex];
      if (target.quantity <= 1) {
        return { ...prev, cart: prev.cart.filter((_, i) => i !== realIndex) };
      }
      return {
        ...prev,
        cart: prev.cart.map((c, i) => (i === realIndex ? { ...c, quantity: c.quantity - 1 } : c)),
      };
    });
  }, []);

  const clearCart = useCallback(() => {
    setPersisted((prev) => ({ ...prev, cart: [] }));
    setAppliedPromo(null);
  }, []);

  const cartCount = useMemo(
    () => persisted.cart.reduce((sum, item) => sum + item.quantity, 0),
    [persisted.cart]
  );

  const cartTotals = useMemo(() => {
    const subtotal = persisted.cart.reduce((sum, c) => sum + c.unitPrice * c.quantity, 0);
    let deliveryFee = subtotal === 0 || subtotal >= 100 ? 0 : 7.99;
    let discount = 0;

    if (appliedPromo && PROMO_CODES[appliedPromo]) {
      const promo = PROMO_CODES[appliedPromo];
      if (promo.type === 'percent') {
        discount = +(subtotal * (promo.value / 100)).toFixed(2);
      } else if (promo.type === 'fixed') {
        discount = Math.min(subtotal, promo.value);
      } else if (promo.type === 'freeship') {
        deliveryFee = 0;
      }
    }

    const total = Math.max(0, +(subtotal - discount + deliveryFee).toFixed(2));
    return {
      subtotal: +subtotal.toFixed(2),
      deliveryFee: +deliveryFee.toFixed(2),
      discount: +discount.toFixed(2),
      total,
    };
  }, [persisted.cart, appliedPromo]);

  const applyPromoCode = useCallback(
    (raw: string) => {
      const code = raw.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Enter a promo code.' };
      if (!PROMO_CODES[code]) {
        return { ok: false, message: 'Invalid code. Try JUMARTA10, SAVE15, or FREESHIP.' };
      }
      setAppliedPromo(code);
      showToast(`Promo ${code} applied!`, 'success');
      return { ok: true, message: `${PROMO_CODES[code].label} applied!` };
    },
    [showToast]
  );

  const clearPromoCode = useCallback(() => {
    setAppliedPromo(null);
    showToast('Promo code removed');
  }, [showToast]);

  const placeOrder = useCallback(
    (addressId: string, paymentMethod: string): Order | null => {
      if (persisted.cart.length === 0) return null;
      const addr = persisted.addresses.find((a) => a.id === addressId) ?? persisted.addresses[0];
      const orderId = `JMT-${Math.floor(10000 + Math.random() * 89999)}`;
      const dateStr = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const orderItems = persisted.cart
        .map((c) => {
          const item = getItem(c.itemId);
          if (!item) return null;
          const metaParts: string[] = [];
          if (c.selectedOptions) {
            Object.entries(c.selectedOptions).forEach(([k, v]) => metaParts.push(`${k}: ${v}`));
          }
          return {
            itemId: item.id,
            title: item.title,
            image: item.image,
            type: item.type,
            vendorId: item.vendorId,
            quantity: c.quantity,
            unitPrice: c.unitPrice,
            meta: metaParts.join(' · ') || undefined,
          };
        })
        .filter(Boolean) as Order['items'];

      const newOrder: Order = {
        id: orderId,
        date: dateStr,
        status: 'Confirmed',
        items: orderItems,
        subtotal: cartTotals.subtotal,
        deliveryFee: cartTotals.deliveryFee,
        discount: cartTotals.discount,
        total: cartTotals.total,
        addressSummary: addr
          ? `${addr.street}, ${addr.city}, ${addr.state} ${addr.zip}`
          : 'Default delivery address',
        paymentMethod,
        promoCode: appliedPromo ?? undefined,
        trackingCode: `JMT-TRK-${Math.floor(10000 + Math.random() * 89999)}`,
      };

      const newNotification: NotificationItem = {
        id: `n-${Date.now()}`,
        title: `Order #${orderId} Confirmed`,
        message: `Thank you! Your order of ${orderItems.length} item(s) totaling $${cartTotals.total.toFixed(2)} is confirmed.`,
        time: 'Just now',
        type: 'order',
        read: false,
        targetTab: 'account',
        targetSubView: 'orders',
      };

      setPersisted((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        cart: [],
        notifications: [newNotification, ...prev.notifications],
      }));
      setAppliedPromo(null);

      if (authUser) {
        createOrderDoc(newOrder, authUser.$id).catch(() => {});
        createNotificationDoc({
          userId: authUser.$id,
          title: newNotification.title,
          message: newNotification.message,
          type: 'order',
          targetTab: 'account',
          targetSubView: 'orders',
        }).catch(() => {});
      }

      showToast(`Order #${orderId} placed!`, 'success');
      return newOrder;
    },
    [persisted.cart, persisted.addresses, cartTotals, appliedPromo, getItem, authUser, showToast]
  );

  const reorder = useCallback(
    (order: Order) => {
      order.items.forEach((oi) => {
        const item = getItem(oi.itemId);
        if (item && item.type === 'physical') {
          addToCart(oi.itemId, { unitPrice: oi.unitPrice, silent: true });
        }
      });
      showToast('Physical items added back to Cart', 'success');
      setActiveTab('cart');
    },
    [getItem, addToCart, showToast, setActiveTab]
  );

  // ---------------- WALLET & ESCROW ----------------
  const requestWalletTopUp = useCallback(
    async (amount: number, method: string, reference: string) => {
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, message: 'Enter a valid amount greater than $0.' };
      }
      const userId = authUser?.$id || persisted.user.id || 'demo-user';
      const newTopUp: WalletTopUp = {
        id: `tu-${Date.now()}`,
        userId,
        userEmail: persisted.user.email,
        userName: persisted.user.fullName,
        amount: +amount.toFixed(2),
        method,
        reference: reference.trim() || `REF-${Math.floor(100000 + Math.random() * 899999)}`,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      setPersisted((prev) => ({
        ...prev,
        walletTopUps: [newTopUp, ...prev.walletTopUps],
      }));

      if (authUser) {
        try {
          const saved = await createWalletTopUpDoc({
            userId: authUser.$id,
            userEmail: persisted.user.email,
            userName: persisted.user.fullName,
            amount: newTopUp.amount,
            method: newTopUp.method,
            reference: newTopUp.reference,
          });
          setPersisted((prev) => ({
            ...prev,
            walletTopUps: prev.walletTopUps.map((t) => (t.id === newTopUp.id ? saved : t)),
          }));
        } catch {
          // keep local entry if collection isn't created yet
        }
      }

      showToast(`Top-up request for $${newTopUp.amount.toFixed(2)} submitted for approval`, 'success');
      return { ok: true, message: 'Request submitted! Admin will approve shortly.' };
    },
    [authUser, persisted.user, showToast]
  );

  const bookService = useCallback(
    async (input: BookServiceInput) => {
      const item = getItem(input.itemId);
      if (!item) return { ok: false, message: 'Service not found.' };
      if (persisted.user.walletBalance < input.price) {
        return {
          ok: false,
          message: `Insufficient Jumarta Wallet balance ($${persisted.user.walletBalance.toFixed(2)}). Top up in Account → Wallet.`,
        };
      }

      const vendor = getVendor(item.vendorId);
      const nextBalance = +(persisted.user.walletBalance - input.price).toFixed(2);
      const userId = authUser?.$id || persisted.user.id || 'demo-user';

      const newBooking: ServiceBooking = {
        id: `bk-${Date.now()}`,
        userId,
        userName: persisted.user.fullName,
        listingId: item.id,
        listingTitle: item.title,
        listingImage: item.image,
        vendorId: vendor.id,
        vendorName: vendor.name,
        packageId: input.packageId,
        packageName: input.packageName || 'Standard Service',
        scheduledDate: input.date,
        timeSlot: input.timeSlot,
        instructions: input.instructions?.trim() || undefined,
        escrowAmount: input.price,
        status: 'in_escrow',
        createdAt: new Date().toISOString(),
      };

      const notif: NotificationItem = {
        id: `n-bk-${Date.now()}`,
        title: `Service Booked • $${input.price.toFixed(2)} in Escrow`,
        message: `${item.title} scheduled for ${input.date} at ${input.timeSlot}. Funds stay safe in escrow until you confirm delivery.`,
        time: 'Just now',
        type: 'service',
        read: false,
        targetTab: 'account',
        targetSubView: 'orders',
      };

      setPersisted((prev) => ({
        ...prev,
        user: { ...prev.user, walletBalance: nextBalance },
        serviceBookings: [newBooking, ...prev.serviceBookings],
        notifications: [notif, ...prev.notifications],
      }));

      syncUserPatch({ walletBalance: nextBalance });

      if (authUser) {
        try {
          const saved = await createServiceBookingDoc({
            userId: authUser.$id,
            userName: persisted.user.fullName,
            listingId: newBooking.listingId,
            listingTitle: newBooking.listingTitle,
            listingImage: newBooking.listingImage,
            vendorId: newBooking.vendorId,
            vendorName: newBooking.vendorName,
            packageId: newBooking.packageId,
            packageName: newBooking.packageName,
            scheduledDate: newBooking.scheduledDate,
            timeSlot: newBooking.timeSlot,
            instructions: newBooking.instructions,
            escrowAmount: newBooking.escrowAmount,
            status: 'in_escrow',
          });
          setPersisted((prev) => ({
            ...prev,
            serviceBookings: prev.serviceBookings.map((b) => (b.id === newBooking.id ? saved : b)),
          }));
        } catch {
          // keep local entry if collection isn't created yet
        }
        createNotificationDoc({
          userId: authUser.$id,
          title: notif.title,
          message: notif.message,
          type: 'service',
          targetTab: 'account',
          targetSubView: 'orders',
        }).catch(() => {});
      }

      setBookingModalItemId(null);
      showToast('Service booked! Funds safely held in Escrow.', 'success');
      return { ok: true, message: 'Service booked!', booking: newBooking };
    },
    [getItem, getVendor, persisted.user, authUser, syncUserPatch, showToast]
  );

  const confirmServiceDelivery = useCallback(
    async (bookingId: string) => {
      setPersisted((prev) => ({
        ...prev,
        serviceBookings: prev.serviceBookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'completed' } : b
        ),
      }));
      if (authUser) {
        updateServiceBookingStatusDoc(bookingId, 'completed').catch(() => {});
      }
      showToast('Delivery confirmed! Escrowed payment released to vendor.', 'success');
    },
    [authUser, showToast]
  );

  const reportServiceIssue = useCallback(
    async (bookingId: string, reason: string) => {
      setPersisted((prev) => ({
        ...prev,
        serviceBookings: prev.serviceBookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'disputed', disputeReason: reason } : b
        ),
      }));
      if (authUser) {
        updateServiceBookingStatusDoc(bookingId, 'disputed', reason).catch(() => {});
      }
      showToast('Issue reported. Funds remain frozen in escrow while Admin reviews.', 'info');
    },
    [authUser, showToast]
  );

  const toggleWishlist = useCallback(
    (itemId: string) => {
      setPersisted((prev) => {
        const exists = prev.wishlist.includes(itemId);
        const next = exists ? prev.wishlist.filter((id) => id !== itemId) : [itemId, ...prev.wishlist];
        syncUserPatch({ wishlist: next });
        showToast(exists ? 'Removed from Wishlist' : 'Saved to Wishlist', exists ? 'default' : 'success');
        return { ...prev, wishlist: next };
      });
    },
    [syncUserPatch, showToast]
  );

  const toggleFollowVendor = useCallback(
    (vendorId: string) => {
      const vendor = getVendor(vendorId);
      setPersisted((prev) => {
        const exists = prev.followedVendorIds.includes(vendorId);
        const next = exists
          ? prev.followedVendorIds.filter((id) => id !== vendorId)
          : [vendorId, ...prev.followedVendorIds];
        syncUserPatch({ followedVendorIds: next });
        showToast(exists ? `Unfollowed ${vendor.name}` : `Following ${vendor.name}`);
        return { ...prev, followedVendorIds: next };
      });
    },
    [getVendor, syncUserPatch, showToast]
  );

  const addReview = useCallback(
    (itemId: string, rating: number, comment: string) => {
      const newRev: Review = {
        id: `rev-${Date.now()}`,
        itemId,
        author: persisted.user.fullName,
        rating,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        comment: comment.trim(),
        verifiedPurchase: true,
      };
      setPersisted((prev) => ({
        ...prev,
        reviews: [newRev, ...prev.reviews],
      }));
      if (authUser) {
        createReviewDoc({ ...newRev, userId: authUser.$id }).catch(() => {});
      }
      showToast('Review submitted — thank you!', 'success');
    },
    [persisted.user.fullName, authUser, showToast]
  );

  const saveAddress = useCallback(
    (address: Omit<Address, 'id'> & { id?: string }) => {
      setPersisted((prev) => {
        let updated: Address[];
        if (address.id) {
          updated = prev.addresses.map((a) => (a.id === address.id ? { ...address, id: a.id } : a));
        } else {
          const newId = `addr-${Date.now()}`;
          updated = [...prev.addresses, { ...address, id: newId }];
        }
        if (address.isDefault) {
          const targetId = address.id ?? updated[updated.length - 1].id;
          updated = updated.map((a) => ({ ...a, isDefault: a.id === targetId }));
        }
        syncUserPatch({ addresses: updated });
        return { ...prev, addresses: updated };
      });
      showToast(address.id ? 'Address updated' : 'Address saved', 'success');
    },
    [syncUserPatch, showToast]
  );

  const deleteAddress = useCallback(
    (id: string) => {
      setPersisted((prev) => {
        const remaining = prev.addresses.filter((a) => a.id !== id);
        if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }
        syncUserPatch({ addresses: remaining });
        return { ...prev, addresses: remaining };
      });
      showToast('Address removed');
    },
    [syncUserPatch, showToast]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      setPersisted((prev) => {
        const updated = prev.addresses.map((a) => ({ ...a, isDefault: a.id === id }));
        syncUserPatch({ addresses: updated });
        return { ...prev, addresses: updated };
      });
      showToast('Default address updated', 'success');
    },
    [syncUserPatch, showToast]
  );

  const updateUser = useCallback(
    (patch: Partial<UserProfile>) => {
      setPersisted((prev) => ({ ...prev, user: { ...prev.user, ...patch } }));
      if (authUser && patch.fullName) {
        updateAccountName(patch.fullName).catch(() => {});
      }
      syncUserPatch(patch);
      showToast('Profile saved', 'success');
    },
    [authUser, syncUserPatch, showToast]
  );

  const updateNotificationSettings = useCallback((patch: Partial<NotificationSettings>) => {
    setPersisted((prev) => ({
      ...prev,
      notificationSettings: { ...prev.notificationSettings, ...patch },
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    markNotificationReadDoc(id);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setPersisted((prev) => {
      prev.notifications.filter((n) => !n.read).forEach((n) => markNotificationReadDoc(n.id));
      return {
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      };
    });
    showToast('All alerts marked as read');
  }, [showToast]);

  const startVendorChat = useCallback(
    (vendorId: string) => {
      const vendor = getVendor(vendorId);
      setPersisted((prev) => {
        const existing = prev.threads.find((t) => t.vendorId === vendorId);
        if (existing) {
          setSelectedThreadId(existing.id);
          return prev;
        }
        const newThreadId = authUser ? `dm-${authUser.$id}-${vendorId}` : `th-${vendorId}-${Date.now()}`;
        const newThread: MessageThread = {
          id: newThreadId,
          title: vendor.name,
          subtitle: `Chat with ${vendor.handle}`,
          vendorId,
          avatar: vendor.avatar,
          unread: 0,
          updatedAt: 'Now',
          messages: [
            {
              id: `m-init-${Date.now()}`,
              sender: 'vendor',
              text: `Hi there! Welcome to ${vendor.name}. How can we help you today?`,
              timestamp: 'Just now',
            },
          ],
        };
        setSelectedThreadId(newThread.id);
        return { ...prev, threads: [newThread, ...prev.threads] };
      });
      setSelectedItemId(null);
      setActiveTabState('account');
      setAccountSubView('inbox');
    },
    [authUser, getVendor]
  );

  const sendThreadMessage = useCallback(
    (threadId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const msg: ChatMessage = {
        id: `m-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: nowTime,
      };
      const thread = persisted.threads.find((t) => t.id === threadId);
      setPersisted((prev) => ({
        ...prev,
        threads: prev.threads.map((t) =>
          t.id === threadId
            ? { ...t, messages: [...t.messages, msg], subtitle: trimmed, updatedAt: 'Just now', unread: 0 }
            : t
        ),
      }));

      if (authUser) {
        createMessageDoc({
          threadId,
          channel: 'vendor_dm',
          userId: authUser.$id,
          userName: persisted.user.fullName,
          vendorId: thread?.vendorId,
          vendorName: thread?.title,
          senderRole: 'user',
          text: trimmed,
        }).catch(() => {});
      }
    },
    [authUser, persisted.threads, persisted.user.fullName]
  );

  const sendSupportMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const msg: ChatMessage = {
        id: `sup-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: nowTime,
      };
      setPersisted((prev) => ({
        ...prev,
        supportMessages: [...prev.supportMessages, msg],
      }));

      if (authUser) {
        createMessageDoc({
          threadId: `support-${authUser.$id}`,
          channel: 'support',
          userId: authUser.$id,
          userName: persisted.user.fullName,
          senderRole: 'user',
          text: trimmed,
        }).catch(() => {});
      } else {
        // Offline quick auto-response for guest users
        window.setTimeout(() => {
          setPersisted((prev) => ({
            ...prev,
            supportMessages: [
              ...prev.supportMessages,
              {
                id: `sup-r-${Date.now()}`,
                sender: 'support',
                text: 'Thanks for reaching out! Sign in inside Account to connect live with our support team via Appwrite Realtime.',
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ],
          }));
        }, 700);
      }
    },
    [authUser, persisted.user.fullName]
  );

  const markThreadRead = useCallback((threadId: string) => {
    setPersisted((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)),
    }));
  }, []);

  const logout = useCallback(() => {
    signOutAccount();
    setAuthUser(null);
    setPersisted((prev) => ({ ...prev, isLoggedOut: true }));
    setAccountSubView('overview');
    showToast('Signed out');
  }, [showToast]);

  const loginDemo = useCallback(() => {
    setPersisted((prev) => ({ ...prev, isLoggedOut: false }));
    showToast('Welcome back!', 'success');
  }, [showToast]);

  const closeAccount = useCallback(() => {
    signOutAccount();
    setAuthUser(null);
    localStorage.removeItem(STORAGE_KEY);
    setPersisted({ ...defaultPersisted, isLoggedOut: true });
    setAccountSubView('overview');
    setActiveTabState('home');
    showToast('Account closed and local data cleared');
  }, [showToast]);

  const unreadNotificationsCount = useMemo(
    () => persisted.notifications.filter((n) => !n.read).length,
    [persisted.notifications]
  );

  const unreadMessagesCount = useMemo(
    () => persisted.threads.reduce((sum, t) => sum + t.unread, 0),
    [persisted.threads]
  );

  const value: StoreContextValue = {
    activeTab,
    selectedItemId,
    categoryFilter,
    accountSubView,
    searchQuery,
    isPageLoading,
    isNotificationOpen,
    isLiveChatOpen,
    isWhatsAppOpen,
    selectedThreadId,
    bookingModalItemId,
    setActiveTab,
    openItem,
    closeItem,
    setCategoryFilter,
    setAccountSubView,
    setSearchQuery,
    addRecentSearch,
    setNotificationOpen,
    setLiveChatOpen,
    setWhatsAppOpen,
    setSelectedThreadId,
    openBookingModal,
    closeBookingModal,
    triggerLoader,
    items,
    vendors,
    heroBanners,
    secondaryBanners,
    storyBanners,
    getItem,
    getVendor,
    appwriteConnected,
    refreshBackend,
    authUser,
    isAuthLoading,
    isAdmin,
    signIn,
    signUp,
    resendVerification,
    cart: persisted.cart,
    cartCount,
    wishlist: persisted.wishlist,
    orders: persisted.orders,
    serviceBookings: persisted.serviceBookings,
    walletTopUps: persisted.walletTopUps,
    addresses: persisted.addresses,
    followedVendorIds: persisted.followedVendorIds,
    recentlyViewedIds: persisted.recentlyViewedIds,
    reviews: persisted.reviews,
    threads: persisted.threads,
    supportMessages: persisted.supportMessages,
    notifications: persisted.notifications,
    unreadNotificationsCount,
    unreadMessagesCount,
    user: persisted.user,
    notificationSettings: persisted.notificationSettings,
    recentSearches: persisted.recentSearches,
    isLoggedOut: persisted.isLoggedOut,
    toasts,
    appliedPromo,
    addToCart,
    incrementCartItem,
    decrementCartItem,
    removeCartItem,
    getItemQuantity,
    decrementItemById,
    clearCart,
    applyPromoCode,
    clearPromoCode,
    cartTotals,
    placeOrder,
    reorder,
    requestWalletTopUp,
    bookService,
    confirmServiceDelivery,
    reportServiceIssue,
    toggleWishlist,
    toggleFollowVendor,
    addReview,
    saveAddress,
    deleteAddress,
    setDefaultAddress,
    updateUser,
    updateNotificationSettings,
    markNotificationRead,
    markAllNotificationsRead,
    startVendorChat,
    sendThreadMessage,
    sendSupportMessage,
    markThreadRead,
    logout,
    loginDemo,
    closeAccount,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
