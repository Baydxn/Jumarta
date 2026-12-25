import { AppwriteException, type Models } from 'appwrite';
import {
  ADMIN_EMAILS,
  COLLECTIONS,
  DATABASE_ID,
  ID,
  Query,
  account,
  client,
  databases,
  getMediaUrl,
} from './appwrite';
import type {
  Address,
  CatalogItem,
  ChatMessage,
  EscrowStatus,
  HeroBanner,
  MessageThread,
  NotificationItem,
  Order,
  Review,
  SecondaryBanner,
  ServiceBooking,
  StoryBanner,
  UserProfile,
  UserRole,
  Vendor,
  WalletTopUp,
} from '../types';

type AnyDoc = Models.Document & Record<string, any>;

function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return (value as T) ?? fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function isAppwriteNotReadyError(err: unknown): boolean {
  if (err instanceof AppwriteException) {
    return err.code === 404 || err.type === 'database_not_found' || err.type === 'collection_not_found';
  }
  return false;
}

// ---------------- AUTH ----------------
export async function getAuthAccount(): Promise<Models.User<Models.Preferences> | null> {
  try {
    return await account.get();
  } catch {
    return null;
  }
}

export async function signInWithEmail(email: string, password: string) {
  await account.createEmailPasswordSession(email.trim(), password);
  return await account.get();
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  name: string;
  username?: string;
}) {
  const userId = ID.unique();
  await account.create(userId, params.email.trim(), params.password, params.name.trim());
  await account.createEmailPasswordSession(params.email.trim(), params.password);
  const authUser = await account.get();

  // Send email verification link
  try {
    await account.createVerification(`${window.location.origin}/?verify=1`);
  } catch {
    // non-fatal if SMTP/redirect isn't configured yet
  }

  // Create user profile document in `users` collection
  const role: UserRole = ADMIN_EMAILS.includes(authUser.email.toLowerCase()) ? 'admin' : 'customer';
  const username = params.username?.trim() || `@${params.email.split('@')[0]}`;
  await upsertUserDocument(authUser.$id, {
    username,
    fullName: params.name.trim(),
    email: authUser.email,
    phone: '',
    avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(params.name.trim())}&backgroundColor=F05206`,
    memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    walletBalance: 0,
    role,
    emailVerified: authUser.emailVerification,
  });

  return authUser;
}

export async function completeEmailVerification(userId: string, secret: string) {
  return await account.updateVerification(userId, secret);
}

export async function resendVerificationEmail() {
  return await account.createVerification(`${window.location.origin}/?verify=1`);
}

export async function signOutAccount() {
  try {
    await account.deleteSession('current');
  } catch {
    // ignore if already logged out
  }
}

export async function updateAccountPassword(newPassword: string, oldPassword: string) {
  return await account.updatePassword(newPassword, oldPassword);
}

export async function updateAccountName(name: string) {
  return await account.updateName(name);
}

// ---------------- USERS ----------------
export interface UserDocPayload {
  user: UserProfile;
  addresses: Address[];
  followedVendorIds: string[];
  recentlyViewedIds: string[];
  wishlist: string[];
}

export function mapUserDoc(doc: AnyDoc, authUser?: Models.User<Models.Preferences> | null): UserDocPayload {
  const email = String(doc.email || authUser?.email || '');
  const role: UserRole =
    doc.role === 'admin' || ADMIN_EMAILS.includes(email.toLowerCase()) ? 'admin' : 'customer';

  return {
    user: {
      id: doc.$id,
      username: String(doc.username || `@${email.split('@')[0] || 'user'}`),
      fullName: String(doc.full_name || doc.fullName || authUser?.name || 'Jumarta Member'),
      email,
      phone: String(doc.phone || ''),
      avatar: String(
        doc.avatar ||
          `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(doc.full_name || email || 'J')}&backgroundColor=F05206`
      ),
      memberSince: String(
        doc.member_since ||
          new Date(doc.$createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      ),
      walletBalance: Number(doc.wallet_balance ?? doc.walletBalance ?? 0),
      role,
      emailVerified: Boolean(authUser?.emailVerification ?? doc.email_verified ?? false),
    },
    addresses: safeJsonParse<Address[]>(doc.addresses, []),
    followedVendorIds: Array.isArray(doc.followed_vendor_ids)
      ? doc.followed_vendor_ids
      : safeJsonParse<string[]>(doc.followed_vendor_ids, []),
    recentlyViewedIds: Array.isArray(doc.recently_viewed_ids)
      ? doc.recently_viewed_ids
      : safeJsonParse<string[]>(doc.recently_viewed_ids, []),
    wishlist: Array.isArray(doc.wishlist)
      ? doc.wishlist
      : safeJsonParse<string[]>(doc.wishlist, []),
  };
}

export async function fetchUserDocument(
  userId: string,
  authUser?: Models.User<Models.Preferences> | null
): Promise<UserDocPayload | null> {
  try {
    const doc = await databases.getDocument(DATABASE_ID, COLLECTIONS.users, userId);
    return mapUserDoc(doc, authUser);
  } catch {
    return null;
  }
}

export async function fetchAllUsers(): Promise<UserDocPayload[]> {
  try {
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.users, [
      Query.limit(100),
      Query.orderDesc('$createdAt'),
    ]);
    return res.documents.map((d) => mapUserDoc(d));
  } catch {
    return [];
  }
}

export async function upsertUserDocument(
  userId: string,
  patch: Partial<UserProfile> & {
    addresses?: Address[];
    followedVendorIds?: string[];
    recentlyViewedIds?: string[];
    wishlist?: string[];
  }
) {
  const payload: Record<string, unknown> = {};
  if (patch.username !== undefined) payload.username = patch.username;
  if (patch.fullName !== undefined) payload.full_name = patch.fullName;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.phone !== undefined) payload.phone = patch.phone;
  if (patch.avatar !== undefined) payload.avatar = patch.avatar;
  if (patch.memberSince !== undefined) payload.member_since = patch.memberSince;
  if (patch.walletBalance !== undefined) payload.wallet_balance = Number(patch.walletBalance.toFixed(2));
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.addresses !== undefined) payload.addresses = JSON.stringify(patch.addresses);
  if (patch.followedVendorIds !== undefined) payload.followed_vendor_ids = patch.followedVendorIds;
  if (patch.recentlyViewedIds !== undefined) payload.recently_viewed_ids = patch.recentlyViewedIds;
  if (patch.wishlist !== undefined) payload.wishlist = patch.wishlist;

  try {
    return await databases.updateDocument(DATABASE_ID, COLLECTIONS.users, userId, payload);
  } catch {
    return await databases.createDocument(DATABASE_ID, COLLECTIONS.users, userId, payload);
  }
}

// ---------------- VENDORS ----------------
export function mapVendorDoc(doc: AnyDoc): Vendor {
  return {
    id: doc.$id,
    name: String(doc.name || 'Vendor'),
    handle: String(doc.handle || `@${String(doc.name || 'vendor').toLowerCase().replace(/\s+/g, '')}`),
    avatar: getMediaUrl(String(doc.avatar || '')),
    rating: Number(doc.rating ?? 4.8),
    reviewCount: Number(doc.review_count ?? 0),
    followers: Number(doc.followers ?? 0),
    verified: Boolean(doc.verified ?? true),
    category: String(doc.category || 'General'),
    responseTime: String(doc.response_time || 'Usually replies in 15 min'),
    location: String(doc.location || 'Citywide'),
    bio: String(doc.bio || ''),
  };
}

export async function fetchVendors(): Promise<Vendor[] | null> {
  try {
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.vendors, [
      Query.limit(100),
      Query.orderDesc('$createdAt'),
    ]);
    return res.documents.map(mapVendorDoc);
  } catch {
    return null;
  }
}

export async function saveVendorDoc(vendor: Omit<Vendor, 'id'> & { id?: string }): Promise<Vendor> {
  const payload = {
    name: vendor.name,
    handle: vendor.handle,
    avatar: vendor.avatar,
    rating: Number(vendor.rating),
    review_count: Number(vendor.reviewCount || 0),
    followers: Number(vendor.followers || 0),
    verified: Boolean(vendor.verified),
    category: vendor.category,
    response_time: vendor.responseTime,
    location: vendor.location,
    bio: vendor.bio,
  };
  const doc = vendor.id
    ? await databases.updateDocument(DATABASE_ID, COLLECTIONS.vendors, vendor.id, payload)
    : await databases.createDocument(DATABASE_ID, COLLECTIONS.vendors, ID.unique(), payload);
  return mapVendorDoc(doc);
}

export async function deleteVendorDoc(id: string) {
  await databases.deleteDocument(DATABASE_ID, COLLECTIONS.vendors, id);
}

// ---------------- LISTINGS (Goods & Services) ----------------
export function mapListingDoc(doc: AnyDoc): CatalogItem {
  const rawType = String(doc.type || 'good').toLowerCase();
  const type = rawType === 'service' ? 'service' : 'physical';
  const rawImages = Array.isArray(doc.images)
    ? doc.images.map((img: string) => getMediaUrl(img))
    : safeJsonParse<string[]>(doc.images, []).map((img) => getMediaUrl(img));
  const primaryImage = rawImages[0] || getMediaUrl(String(doc.image || ''));
  const promoTag = String(doc.promo_tag || doc.promoTag || '');

  return {
    id: doc.$id,
    title: String(doc.title || 'Untitled Listing'),
    shortTitle: String(doc.short_title || doc.title || 'Listing'),
    type,
    category: String(doc.category || (type === 'service' ? 'Services' : 'Electronics')),
    vendorId: String(doc.vendor_id || doc.vendorId || ''),
    price: Number(doc.price ?? 0),
    originalPrice: doc.original_price ? Number(doc.original_price) : undefined,
    rating: Number(doc.rating ?? 4.8),
    reviewCount: Number(doc.review_count ?? 0),
    soldCount: Number(doc.sold_count ?? 0),
    image: primaryImage,
    gallery: rawImages.length > 0 ? rawImages : [primaryImage],
    description: String(doc.description || ''),
    highlights: Array.isArray(doc.highlights)
      ? doc.highlights
      : safeJsonParse<string[]>(doc.highlights, ['Verified Jumarta listing', 'Buyer protection included']),
    badge: doc.badge ? String(doc.badge) : promoTag === 'flash' ? 'FLASH SALE' : promoTag === 'top_deal' ? 'TOP DEAL' : undefined,
    tags: Array.isArray(doc.tags) ? doc.tags : safeJsonParse<string[]>(doc.tags, []),
    isFlashSale: Boolean(doc.is_flash_sale ?? promoTag === 'flash'),
    flashStockLeft: doc.flash_stock_left !== undefined ? Number(doc.flash_stock_left) : undefined,
    flashStockTotal: doc.flash_stock_total !== undefined ? Number(doc.flash_stock_total) : undefined,
    isTopDeal: Boolean(doc.is_top_deal ?? promoTag === 'top_deal'),
    isFeaturedService: Boolean(doc.is_featured_service ?? (type === 'service' && promoTag === 'featured')),
    promoTag: promoTag || undefined,
    deliveryEstimate: doc.delivery_estimate ? String(doc.delivery_estimate) : undefined,
    stock: doc.stock !== undefined ? Number(doc.stock) : undefined,
    options: safeJsonParse(doc.options, undefined),
    servicePackages: safeJsonParse(doc.service_packages, undefined),
    availableTimeSlots: Array.isArray(doc.available_time_slots)
      ? doc.available_time_slots
      : safeJsonParse<string[]>(doc.available_time_slots, ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM']),
    masonryAspect: (doc.masonry_aspect as CatalogItem['masonryAspect']) || 'square',
  };
}

export async function fetchListings(): Promise<CatalogItem[] | null> {
  try {
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.listings, [
      Query.limit(100),
      Query.orderDesc('$createdAt'),
    ]);
    return res.documents.map(mapListingDoc);
  } catch {
    return null;
  }
}

export async function saveListingDoc(
  item: Partial<CatalogItem> & { id?: string; title: string; price: number; type: 'physical' | 'service'; category: string; vendorId: string }
): Promise<CatalogItem> {
  const promoTag =
    item.promoTag ??
    (item.isFlashSale ? 'flash' : item.isTopDeal ? 'top_deal' : item.isFeaturedService ? 'featured' : '');
  const gallery = item.gallery && item.gallery.length > 0 ? item.gallery : item.image ? [item.image] : [];

  const payload = {
    title: item.title,
    short_title: item.shortTitle || item.title.slice(0, 28),
    type: item.type === 'service' ? 'service' : 'good',
    category: item.category,
    vendor_id: item.vendorId,
    price: Number(item.price),
    original_price: item.originalPrice ? Number(item.originalPrice) : null,
    rating: Number(item.rating ?? 4.8),
    review_count: Number(item.reviewCount ?? 0),
    sold_count: Number(item.soldCount ?? 0),
    images: gallery,
    description: item.description || '',
    highlights: item.highlights || ['Verified Jumarta listing', 'Buyer protection included'],
    badge: item.badge || '',
    tags: item.tags || [item.category.toLowerCase()],
    promo_tag: promoTag,
    is_flash_sale: Boolean(item.isFlashSale || promoTag === 'flash'),
    is_top_deal: Boolean(item.isTopDeal || promoTag === 'top_deal'),
    is_featured_service: Boolean(item.isFeaturedService || (item.type === 'service' && promoTag === 'featured')),
    stock: item.stock ?? 25,
    available_time_slots: item.availableTimeSlots || ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM'],
    masonry_aspect: item.masonryAspect || 'square',
  };

  const doc = item.id
    ? await databases.updateDocument(DATABASE_ID, COLLECTIONS.listings, item.id, payload)
    : await databases.createDocument(DATABASE_ID, COLLECTIONS.listings, ID.unique(), payload);
  return mapListingDoc(doc);
}

export async function deleteListingDoc(id: string) {
  await databases.deleteDocument(DATABASE_ID, COLLECTIONS.listings, id);
}

// ---------------- BANNERS ----------------
export interface AllBannersPayload {
  hero: HeroBanner[];
  secondary: SecondaryBanner[];
  story: StoryBanner[];
}

export async function fetchBanners(): Promise<AllBannersPayload | null> {
  try {
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.banners, [
      Query.limit(100),
      Query.orderAsc('sort_order'),
    ]);
    const hero: HeroBanner[] = [];
    const secondary: SecondaryBanner[] = [];
    const story: StoryBanner[] = [];

    for (const d of res.documents as AnyDoc[]) {
      const kind = String(d.kind || d.banner_type || 'hero').toLowerCase();
      if (kind === 'hero') {
        hero.push({
          id: d.$id,
          title: String(d.title || ''),
          subtitle: String(d.subtitle || ''),
          eyebrow: String(d.eyebrow || d.badge || 'FEATURED'),
          cta: String(d.cta || 'Shop Now'),
          image: getMediaUrl(String(d.image || '')),
          accentGradient: String(d.accent_gradient || 'from-neutral-950/85 via-neutral-950/45 to-transparent'),
          targetType: d.target_type === 'item' ? 'item' : 'category',
          targetId: String(d.target_id || 'All'),
        });
      } else if (kind === 'molded' || kind === 'secondary') {
        secondary.push({
          id: d.$id,
          title: String(d.title || ''),
          subtitle: String(d.subtitle || ''),
          badge: String(d.badge || d.eyebrow || 'PROMO'),
          image: getMediaUrl(String(d.image || '')),
          targetType: d.target_type === 'item' ? 'item' : 'category',
          targetId: String(d.target_id || 'All'),
        });
      } else if (kind === 'circular' || kind === 'story') {
        story.push({
          id: d.$id,
          label: String(d.title || d.label || ''),
          image: getMediaUrl(String(d.image || '')),
          itemId: String(d.target_id || ''),
          isNew: Boolean(d.is_new ?? true),
        });
      }
    }

    return { hero, secondary, story };
  } catch {
    return null;
  }
}

export async function saveBannerDoc(input: {
  id?: string;
  kind: 'hero' | 'molded' | 'circular';
  title: string;
  subtitle?: string;
  badge?: string;
  cta?: string;
  image: string;
  targetType: 'item' | 'category';
  targetId: string;
  sortOrder?: number;
  isNew?: boolean;
}) {
  const payload = {
    kind: input.kind,
    title: input.title,
    subtitle: input.subtitle || '',
    badge: input.badge || '',
    eyebrow: input.badge || 'FEATURED',
    cta: input.cta || 'Explore',
    image: input.image,
    target_type: input.targetType,
    target_id: input.targetId,
    sort_order: input.sortOrder ?? 0,
    is_new: Boolean(input.isNew ?? true),
  };
  if (input.id) {
    return await databases.updateDocument(DATABASE_ID, COLLECTIONS.banners, input.id, payload);
  }
  return await databases.createDocument(DATABASE_ID, COLLECTIONS.banners, ID.unique(), payload);
}

export async function deleteBannerDoc(id: string) {
  await databases.deleteDocument(DATABASE_ID, COLLECTIONS.banners, id);
}

// ---------------- ORDERS ----------------
export function mapOrderDoc(doc: AnyDoc): Order {
  return {
    id: doc.$id,
    date: String(
      doc.date ||
        new Date(doc.$createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
    ),
    status: (doc.status as Order['status']) || 'Confirmed',
    items: safeJsonParse<Order['items']>(doc.items, []),
    subtotal: Number(doc.subtotal ?? 0),
    deliveryFee: Number(doc.delivery_fee ?? 0),
    discount: Number(doc.discount ?? 0),
    total: Number(doc.total ?? 0),
    addressSummary: String(doc.address_summary || ''),
    paymentMethod: String(doc.payment_method || ''),
    promoCode: doc.promo_code ? String(doc.promo_code) : undefined,
    trackingCode: String(doc.tracking_code || `JMT-TRK-${doc.$id.slice(0, 6).toUpperCase()}`),
  };
}

export async function fetchOrders(userId?: string): Promise<Order[] | null> {
  try {
    const queries = [Query.limit(100), Query.orderDesc('$createdAt')];
    if (userId) queries.push(Query.equal('user_id', userId));
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.orders, queries);
    return res.documents.map(mapOrderDoc);
  } catch {
    return null;
  }
}

export async function createOrderDoc(order: Order, userId: string): Promise<Order> {
  const payload = {
    user_id: userId,
    date: order.date,
    status: order.status,
    items: JSON.stringify(order.items),
    subtotal: order.subtotal,
    delivery_fee: order.deliveryFee,
    discount: order.discount,
    total: order.total,
    address_summary: order.addressSummary,
    payment_method: order.paymentMethod,
    promo_code: order.promoCode || '',
    tracking_code: order.trackingCode,
  };
  const doc = await databases.createDocument(DATABASE_ID, COLLECTIONS.orders, ID.unique(), payload);
  return mapOrderDoc(doc);
}

export async function updateOrderStatusDoc(orderId: string, status: Order['status']) {
  return await databases.updateDocument(DATABASE_ID, COLLECTIONS.orders, orderId, { status });
}

// ---------------- SERVICE BOOKINGS (Escrow) ----------------
export function mapServiceBookingDoc(doc: AnyDoc): ServiceBooking {
  return {
    id: doc.$id,
    userId: String(doc.user_id || ''),
    userName: String(doc.user_name || 'Customer'),
    listingId: String(doc.listing_id || ''),
    listingTitle: String(doc.listing_title || 'Service Booking'),
    listingImage: getMediaUrl(String(doc.listing_image || '')),
    vendorId: String(doc.vendor_id || ''),
    vendorName: String(doc.vendor_name || 'Verified Pro'),
    packageId: doc.package_id ? String(doc.package_id) : undefined,
    packageName: doc.package_name ? String(doc.package_name) : undefined,
    scheduledDate: String(doc.scheduled_date || ''),
    timeSlot: String(doc.time_slot || ''),
    instructions: doc.instructions ? String(doc.instructions) : undefined,
    escrowAmount: Number(doc.escrow_amount ?? 0),
    status: (doc.status as EscrowStatus) || 'in_escrow',
    disputeReason: doc.dispute_reason ? String(doc.dispute_reason) : undefined,
    createdAt: doc.created_at || doc.$createdAt,
  };
}

export async function fetchServiceBookings(userId?: string): Promise<ServiceBooking[] | null> {
  try {
    const queries = [Query.limit(100), Query.orderDesc('$createdAt')];
    if (userId) queries.push(Query.equal('user_id', userId));
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.serviceBookings, queries);
    return res.documents.map(mapServiceBookingDoc);
  } catch {
    return null;
  }
}

export async function createServiceBookingDoc(
  booking: Omit<ServiceBooking, 'id' | 'createdAt'>
): Promise<ServiceBooking> {
  const payload = {
    user_id: booking.userId,
    user_name: booking.userName || 'Customer',
    listing_id: booking.listingId,
    listing_title: booking.listingTitle,
    listing_image: booking.listingImage,
    vendor_id: booking.vendorId,
    vendor_name: booking.vendorName || 'Verified Pro',
    package_id: booking.packageId || '',
    package_name: booking.packageName || 'Standard Service',
    scheduled_date: booking.scheduledDate,
    time_slot: booking.timeSlot,
    instructions: booking.instructions || '',
    escrow_amount: Number(booking.escrowAmount),
    status: booking.status,
    dispute_reason: booking.disputeReason || '',
  };
  const doc = await databases.createDocument(
    DATABASE_ID,
    COLLECTIONS.serviceBookings,
    ID.unique(),
    payload
  );
  return mapServiceBookingDoc(doc);
}

export async function updateServiceBookingStatusDoc(
  bookingId: string,
  status: EscrowStatus,
  disputeReason?: string
): Promise<ServiceBooking> {
  const payload: Record<string, unknown> = { status };
  if (disputeReason !== undefined) payload.dispute_reason = disputeReason;
  const doc = await databases.updateDocument(
    DATABASE_ID,
    COLLECTIONS.serviceBookings,
    bookingId,
    payload
  );
  return mapServiceBookingDoc(doc);
}

// ---------------- WALLET TOP-UPS ----------------
export function mapTopUpDoc(doc: AnyDoc): WalletTopUp {
  return {
    id: doc.$id,
    userId: String(doc.user_id || ''),
    userEmail: String(doc.user_email || ''),
    userName: String(doc.user_name || 'Customer'),
    amount: Number(doc.amount ?? 0),
    method: String(doc.method || 'Bank Transfer'),
    reference: String(doc.reference || ''),
    status: (doc.status as WalletTopUp['status']) || 'pending',
    createdAt: doc.$createdAt,
  };
}

export async function fetchWalletTopUps(userId?: string): Promise<WalletTopUp[] | null> {
  try {
    const queries = [Query.limit(100), Query.orderDesc('$createdAt')];
    if (userId) queries.push(Query.equal('user_id', userId));
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.walletTopups, queries);
    return res.documents.map(mapTopUpDoc);
  } catch {
    return null;
  }
}

export async function createWalletTopUpDoc(
  input: Omit<WalletTopUp, 'id' | 'createdAt' | 'status'>
): Promise<WalletTopUp> {
  const doc = await databases.createDocument(
    DATABASE_ID,
    COLLECTIONS.walletTopups,
    ID.unique(),
    {
      user_id: input.userId,
      user_email: input.userEmail,
      user_name: input.userName,
      amount: Number(input.amount),
      method: input.method,
      reference: input.reference,
      status: 'pending',
    }
  );
  return mapTopUpDoc(doc);
}

export async function updateWalletTopUpStatusDoc(
  id: string,
  status: 'approved' | 'rejected'
) {
  return await databases.updateDocument(DATABASE_ID, COLLECTIONS.walletTopups, id, { status });
}

// ---------------- MESSAGES (Realtime DMs + Support) ----------------
export interface StoredMessageRecord {
  id: string;
  threadId: string;
  channel: 'vendor_dm' | 'support';
  userId: string;
  userName?: string;
  vendorId?: string;
  vendorName?: string;
  senderRole: ChatMessage['sender'];
  text: string;
  timestamp: string;
  createdAt: string;
}

export function mapMessageDoc(doc: AnyDoc): StoredMessageRecord {
  return {
    id: doc.$id,
    threadId: String(doc.thread_id || ''),
    channel: doc.channel === 'support' ? 'support' : 'vendor_dm',
    userId: String(doc.user_id || ''),
    userName: String(doc.user_name || 'Customer'),
    vendorId: doc.vendor_id ? String(doc.vendor_id) : undefined,
    vendorName: doc.vendor_name ? String(doc.vendor_name) : undefined,
    senderRole: (doc.sender_role as ChatMessage['sender']) || 'user',
    text: String(doc.text || ''),
    timestamp: String(
      doc.timestamp ||
        new Date(doc.$createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    ),
    createdAt: doc.$createdAt,
  };
}

export async function fetchMessages(params?: { userId?: string; threadId?: string }): Promise<StoredMessageRecord[] | null> {
  try {
    const queries = [Query.limit(200), Query.orderAsc('$createdAt')];
    if (params?.userId) queries.push(Query.equal('user_id', params.userId));
    if (params?.threadId) queries.push(Query.equal('thread_id', params.threadId));
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.messages, queries);
    return res.documents.map(mapMessageDoc);
  } catch {
    return null;
  }
}

export async function createMessageDoc(input: {
  threadId: string;
  channel: 'vendor_dm' | 'support';
  userId: string;
  userName?: string;
  vendorId?: string;
  vendorName?: string;
  senderRole: ChatMessage['sender'];
  text: string;
}): Promise<StoredMessageRecord> {
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const doc = await databases.createDocument(DATABASE_ID, COLLECTIONS.messages, ID.unique(), {
    thread_id: input.threadId,
    channel: input.channel,
    user_id: input.userId,
    user_name: input.userName || 'Customer',
    vendor_id: input.vendorId || '',
    vendor_name: input.vendorName || '',
    sender_role: input.senderRole,
    text: input.text,
    timestamp,
  });
  return mapMessageDoc(doc);
}

export function buildThreadsFromMessages(
  records: StoredMessageRecord[],
  vendors: Vendor[]
): MessageThread[] {
  const map = new Map<string, MessageThread>();
  for (const r of records) {
    if (r.channel === 'support') continue;
    const vendor = vendors.find((v) => v.id === r.vendorId);
    const existing = map.get(r.threadId);
    const chatMsg: ChatMessage = {
      id: r.id,
      sender: r.senderRole,
      text: r.text,
      timestamp: r.timestamp,
    };
    if (!existing) {
      map.set(r.threadId, {
        id: r.threadId,
        title: vendor?.name || r.vendorName || 'Vendor Chat',
        subtitle: r.text,
        vendorId: r.vendorId,
        avatar: vendor?.avatar || '/jumarta-logo.jpg',
        unread: r.senderRole === 'vendor' ? 1 : 0,
        updatedAt: r.timestamp,
        messages: [chatMsg],
      });
    } else {
      existing.messages.push(chatMsg);
      existing.subtitle = r.text;
      existing.updatedAt = r.timestamp;
    }
  }
  return Array.from(map.values());
}

// ---------------- NOTIFICATIONS ----------------
export function mapNotificationDoc(doc: AnyDoc): NotificationItem {
  return {
    id: doc.$id,
    title: String(doc.title || 'Update'),
    message: String(doc.message || ''),
    time: String(
      doc.time_label ||
        new Date(doc.$createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    ),
    type: (doc.type as NotificationItem['type']) || 'promo',
    read: Boolean(doc.read ?? false),
    targetTab: doc.target_tab || undefined,
    targetItemId: doc.target_item_id || undefined,
    targetSubView: doc.target_sub_view || undefined,
  };
}

export async function fetchNotifications(userId?: string): Promise<NotificationItem[] | null> {
  try {
    const queries = [Query.limit(50), Query.orderDesc('$createdAt')];
    if (userId) {
      queries.push(Query.or([Query.equal('user_id', userId), Query.equal('user_id', 'all')]));
    }
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.notifications, queries);
    return res.documents.map(mapNotificationDoc);
  } catch {
    return null;
  }
}

export async function createNotificationDoc(input: {
  userId?: string; // 'all' for broadcast
  title: string;
  message: string;
  type: NotificationItem['type'];
  targetTab?: NotificationItem['targetTab'];
  targetItemId?: string;
  targetSubView?: NotificationItem['targetSubView'];
}): Promise<NotificationItem> {
  const doc = await databases.createDocument(
    DATABASE_ID,
    COLLECTIONS.notifications,
    ID.unique(),
    {
      user_id: input.userId || 'all',
      title: input.title,
      message: input.message,
      type: input.type,
      read: false,
      time_label: 'Just now',
      target_tab: input.targetTab || '',
      target_item_id: input.targetItemId || '',
      target_sub_view: input.targetSubView || '',
    }
  );
  return mapNotificationDoc(doc);
}

export async function markNotificationReadDoc(id: string) {
  try {
    await databases.updateDocument(DATABASE_ID, COLLECTIONS.notifications, id, { read: true });
  } catch {
    // ignore for local fallback items
  }
}

// ---------------- REVIEWS ----------------
export function mapReviewDoc(doc: AnyDoc): Review {
  return {
    id: doc.$id,
    itemId: String(doc.item_id || ''),
    author: String(doc.author || 'Customer'),
    rating: Number(doc.rating ?? 5),
    date: String(
      doc.date ||
        new Date(doc.$createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
    ),
    comment: String(doc.comment || ''),
    verifiedPurchase: Boolean(doc.verified_purchase ?? true),
  };
}

export async function fetchReviews(): Promise<Review[] | null> {
  try {
    const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.reviews, [
      Query.limit(100),
      Query.orderDesc('$createdAt'),
    ]);
    return res.documents.map(mapReviewDoc);
  } catch {
    return null;
  }
}

export async function createReviewDoc(review: Omit<Review, 'id'> & { userId?: string }): Promise<Review> {
  const doc = await databases.createDocument(DATABASE_ID, COLLECTIONS.reviews, ID.unique(), {
    item_id: review.itemId,
    user_id: review.userId || '',
    author: review.author,
    rating: review.rating,
    date: review.date,
    comment: review.comment,
    verified_purchase: review.verifiedPurchase,
  });
  return mapReviewDoc(doc);
}

// ---------------- REALTIME SUBSCRIPTION HELPER ----------------
export function subscribeToCollection(
  collectionId: string,
  callback: (payload: { events: string[]; payload: AnyDoc }) => void
): () => void {
  const channel = `databases.${DATABASE_ID}.collections.${collectionId}.documents`;
  try {
    return client.subscribe(channel, (response) => {
      callback({
        events: response.events,
        payload: response.payload as AnyDoc,
      });
    });
  } catch {
    return () => {};
  }
}
