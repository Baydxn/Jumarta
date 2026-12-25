import type { User as SupabaseUser } from '@supabase/supabase-js';
import { ADMIN_EMAILS, TABLES, getMediaUrl, supabase } from './supabase';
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

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  emailVerification: boolean;
};

type Row = Record<string, any>;

function mapSupabaseUser(u: SupabaseUser | null): AuthUser | null {
  if (!u || !u.email) return null;
  return {
    id: u.id,
    email: u.email,
    name: String(u.user_metadata?.full_name || u.email.split('@')[0]),
    emailVerification: Boolean(u.email_confirmed_at),
  };
}

function safeJsonParse<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string') return (value as T) ?? fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

// ---------------- AUTH ----------------
export async function getAuthAccount(): Promise<AuthUser | null> {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return mapSupabaseUser(data.user);
  } catch {
    return null;
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Could not load signed-in user.');
  return mapped;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  name: string;
  username?: string;
}): Promise<AuthUser | null> {
  const username = params.username?.trim() || `@${params.email.split('@')[0]}`;
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      emailRedirectTo: `${window.location.origin}/`,
      data: {
        full_name: params.name.trim(),
        username,
      },
    },
  });
  if (error) throw error;

  if (data.user) {
    const role: UserRole = ADMIN_EMAILS.includes((data.user.email || '').toLowerCase())
      ? 'admin'
      : 'customer';
    await upsertUserDocument(data.user.id, {
      username,
      fullName: params.name.trim(),
      email: data.user.email || params.email.trim(),
      phone: '',
      avatar: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(params.name.trim())}&backgroundColor=F05206`,
      memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      walletBalance: 0,
      role,
    }).catch(() => {});
  }

  return mapSupabaseUser(data.user);
}

export async function resendVerificationEmail(email?: string) {
  let target = email;
  if (!target) {
    const u = await getAuthAccount();
    target = u?.email;
  }
  if (!target) throw new Error('No email address available.');
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: target,
    options: { emailRedirectTo: `${window.location.origin}/` },
  });
  if (error) throw error;
}

export async function signOutAccount() {
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore
  }
}

export async function updateAccountName(name: string) {
  await supabase.auth.updateUser({ data: { full_name: name } });
}

// ---------------- USERS ----------------
export interface UserDocPayload {
  user: UserProfile;
  addresses: Address[];
  followedVendorIds: string[];
  recentlyViewedIds: string[];
  wishlist: string[];
}

export function mapUserDoc(row: Row, authUser?: AuthUser | null): UserDocPayload {
  const email = String(row.email || authUser?.email || '');
  const role: UserRole =
    row.role === 'admin' || ADMIN_EMAILS.includes(email.toLowerCase()) ? 'admin' : 'customer';

  return {
    user: {
      id: String(row.id),
      username: String(row.username || `@${email.split('@')[0] || 'user'}`),
      fullName: String(row.full_name || authUser?.name || 'Jumarta Member'),
      email,
      phone: String(row.phone || ''),
      avatar: String(
        row.avatar ||
          `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(row.full_name || email || 'J')}&backgroundColor=F05206`
      ),
      memberSince: String(
        row.member_since ||
          new Date(row.created_at || Date.now()).toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          })
      ),
      walletBalance: Number(row.wallet_balance ?? 0),
      role,
      emailVerified: Boolean(authUser?.emailVerification ?? false),
    },
    addresses: Array.isArray(row.addresses)
      ? (row.addresses as Address[])
      : safeJsonParse<Address[]>(row.addresses, []),
    followedVendorIds: Array.isArray(row.followed_vendor_ids) ? row.followed_vendor_ids : [],
    recentlyViewedIds: Array.isArray(row.recently_viewed_ids) ? row.recently_viewed_ids : [],
    wishlist: Array.isArray(row.wishlist) ? row.wishlist : [],
  };
}

export async function fetchUserDocument(
  userId: string,
  authUser?: AuthUser | null
): Promise<UserDocPayload | null> {
  const { data, error } = await supabase
    .from(TABLES.users)
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return mapUserDoc(data, authUser);
}

export async function fetchAllUsers(): Promise<UserDocPayload[]> {
  const { data, error } = await supabase
    .from(TABLES.users)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error || !data) return [];
  return data.map((row) => mapUserDoc(row));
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
  const payload: Record<string, unknown> = { id: userId };
  if (patch.username !== undefined) payload.username = patch.username;
  if (patch.fullName !== undefined) payload.full_name = patch.fullName;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.phone !== undefined) payload.phone = patch.phone;
  if (patch.avatar !== undefined) payload.avatar = patch.avatar;
  if (patch.memberSince !== undefined) payload.member_since = patch.memberSince;
  if (patch.walletBalance !== undefined) payload.wallet_balance = Number(patch.walletBalance.toFixed(2));
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.addresses !== undefined) payload.addresses = patch.addresses;
  if (patch.followedVendorIds !== undefined) payload.followed_vendor_ids = patch.followedVendorIds;
  if (patch.recentlyViewedIds !== undefined) payload.recently_viewed_ids = patch.recentlyViewedIds;
  if (patch.wishlist !== undefined) payload.wishlist = patch.wishlist;

  const { data, error } = await supabase
    .from(TABLES.users)
    .upsert(payload, { onConflict: 'id' })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ---------------- VENDORS ----------------
export function mapVendorDoc(row: Row): Vendor {
  return {
    id: String(row.id),
    name: String(row.name || 'Vendor'),
    handle: String(row.handle || `@${String(row.name || 'vendor').toLowerCase().replace(/\s+/g, '')}`),
    avatar: getMediaUrl(String(row.avatar || '')),
    rating: Number(row.rating ?? 4.8),
    reviewCount: Number(row.review_count ?? 0),
    followers: Number(row.followers ?? 0),
    verified: Boolean(row.verified ?? true),
    category: String(row.category || 'General'),
    responseTime: String(row.response_time || 'Usually replies in 15 min'),
    location: String(row.location || 'Citywide'),
    bio: String(row.bio || ''),
  };
}

export async function fetchVendors(): Promise<Vendor[] | null> {
  const { data, error } = await supabase
    .from(TABLES.vendors)
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return null;
  return (data || []).map(mapVendorDoc);
}

export async function saveVendorDoc(vendor: Omit<Vendor, 'id'> & { id?: string }): Promise<Vendor> {
  const payload: Record<string, unknown> = {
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
  if (vendor.id) payload.id = vendor.id;

  const { data, error } = await supabase
    .from(TABLES.vendors)
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  return mapVendorDoc(data);
}

export async function deleteVendorDoc(id: string) {
  const { error } = await supabase.from(TABLES.vendors).delete().eq('id', id);
  if (error) throw error;
}

// ---------------- LISTINGS (Goods & Services) ----------------
export function mapListingDoc(row: Row): CatalogItem {
  const rawType = String(row.type || 'good').toLowerCase();
  const type = rawType === 'service' ? 'service' : 'physical';
  const rawImages = Array.isArray(row.images)
    ? row.images.map((img: string) => getMediaUrl(img))
    : safeJsonParse<string[]>(row.images, []).map((img) => getMediaUrl(img));
  const primaryImage = rawImages[0] || '';
  const promoTag = String(row.promo_tag || '');

  return {
    id: String(row.id),
    title: String(row.title || 'Untitled Listing'),
    shortTitle: String(row.short_title || row.title || 'Listing'),
    type,
    category: String(row.category || (type === 'service' ? 'Services' : 'Electronics')),
    vendorId: String(row.vendor_id || ''),
    price: Number(row.price ?? 0),
    originalPrice: row.original_price != null ? Number(row.original_price) : undefined,
    rating: Number(row.rating ?? 4.8),
    reviewCount: Number(row.review_count ?? 0),
    soldCount: Number(row.sold_count ?? 0),
    image: primaryImage,
    gallery: rawImages.length > 0 ? rawImages : [primaryImage],
    description: String(row.description || ''),
    highlights: Array.isArray(row.highlights)
      ? row.highlights
      : ['Verified Jumarta listing', 'Buyer protection included'],
    badge: row.badge
      ? String(row.badge)
      : promoTag === 'flash'
      ? 'FLASH SALE'
      : promoTag === 'top_deal'
      ? 'TOP DEAL'
      : undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    isFlashSale: Boolean(row.is_flash_sale ?? promoTag === 'flash'),
    flashStockLeft: row.flash_stock_left != null ? Number(row.flash_stock_left) : undefined,
    flashStockTotal: row.flash_stock_total != null ? Number(row.flash_stock_total) : undefined,
    isTopDeal: Boolean(row.is_top_deal ?? promoTag === 'top_deal'),
    isFeaturedService: Boolean(row.is_featured_service ?? (type === 'service' && promoTag === 'featured')),
    promoTag: promoTag || undefined,
    deliveryEstimate: row.delivery_estimate ? String(row.delivery_estimate) : undefined,
    stock: row.stock != null ? Number(row.stock) : undefined,
    options: row.options ?? undefined,
    servicePackages: row.service_packages ?? undefined,
    availableTimeSlots: Array.isArray(row.available_time_slots)
      ? row.available_time_slots
      : ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM'],
    masonryAspect: (row.masonry_aspect as CatalogItem['masonryAspect']) || 'square',
  };
}

export async function fetchListings(): Promise<CatalogItem[] | null> {
  const { data, error } = await supabase
    .from(TABLES.listings)
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return null;
  return (data || []).map(mapListingDoc);
}

export async function saveListingDoc(
  item: Partial<CatalogItem> & {
    id?: string;
    title: string;
    price: number;
    type: 'physical' | 'service';
    category: string;
    vendorId: string;
  }
): Promise<CatalogItem> {
  const promoTag =
    item.promoTag ??
    (item.isFlashSale ? 'flash' : item.isTopDeal ? 'top_deal' : item.isFeaturedService ? 'featured' : '');
  const gallery =
    item.gallery && item.gallery.length > 0 ? item.gallery : item.image ? [item.image] : [];

  const payload: Record<string, unknown> = {
    title: item.title,
    short_title: item.shortTitle || item.title.slice(0, 28),
    type: item.type === 'service' ? 'service' : 'good',
    category: item.category,
    vendor_id: item.vendorId,
    price: Number(item.price),
    original_price: item.originalPrice ?? null,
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
  if (item.id) payload.id = item.id;

  const { data, error } = await supabase
    .from(TABLES.listings)
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  return mapListingDoc(data);
}

export async function deleteListingDoc(id: string) {
  const { error } = await supabase.from(TABLES.listings).delete().eq('id', id);
  if (error) throw error;
}

// ---------------- BANNERS ----------------
export interface AllBannersPayload {
  hero: HeroBanner[];
  secondary: SecondaryBanner[];
  story: StoryBanner[];
}

export async function fetchBanners(): Promise<AllBannersPayload | null> {
  const { data, error } = await supabase
    .from(TABLES.banners)
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) return null;

  const hero: HeroBanner[] = [];
  const secondary: SecondaryBanner[] = [];
  const story: StoryBanner[] = [];

  for (const d of (data || []) as Row[]) {
    const kind = String(d.kind || 'hero').toLowerCase();
    if (kind === 'hero') {
      hero.push({
        id: String(d.id),
        title: String(d.title || ''),
        subtitle: String(d.subtitle || ''),
        eyebrow: String(d.eyebrow || d.badge || 'FEATURED'),
        cta: String(d.cta || 'Shop Now'),
        image: getMediaUrl(String(d.image || '')),
        accentGradient: String(
          d.accent_gradient || 'from-neutral-950/85 via-neutral-950/45 to-transparent'
        ),
        targetType: d.target_type === 'item' ? 'item' : 'category',
        targetId: String(d.target_id || 'All'),
      });
    } else if (kind === 'molded') {
      secondary.push({
        id: String(d.id),
        title: String(d.title || ''),
        subtitle: String(d.subtitle || ''),
        badge: String(d.badge || d.eyebrow || 'PROMO'),
        image: getMediaUrl(String(d.image || '')),
        targetType: d.target_type === 'item' ? 'item' : 'category',
        targetId: String(d.target_id || 'All'),
      });
    } else if (kind === 'circular') {
      story.push({
        id: String(d.id),
        label: String(d.title || ''),
        image: getMediaUrl(String(d.image || '')),
        itemId: String(d.target_id || ''),
        isNew: Boolean(d.is_new ?? true),
      });
    }
  }

  return { hero, secondary, story };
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
  const payload: Record<string, unknown> = {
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
  if (input.id) payload.id = input.id;

  const { data, error } = await supabase
    .from(TABLES.banners)
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBannerDoc(id: string) {
  const { error } = await supabase.from(TABLES.banners).delete().eq('id', id);
  if (error) throw error;
}

// ---------------- ORDERS ----------------
export function mapOrderDoc(row: Row): Order {
  return {
    id: String(row.id),
    date: String(
      row.date ||
        new Date(row.created_at || Date.now()).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
    ),
    status: (row.status as Order['status']) || 'Confirmed',
    items: Array.isArray(row.items)
      ? (row.items as Order['items'])
      : safeJsonParse<Order['items']>(row.items, []),
    subtotal: Number(row.subtotal ?? 0),
    deliveryFee: Number(row.delivery_fee ?? 0),
    discount: Number(row.discount ?? 0),
    total: Number(row.total ?? 0),
    addressSummary: String(row.address_summary || ''),
    paymentMethod: String(row.payment_method || ''),
    promoCode: row.promo_code ? String(row.promo_code) : undefined,
    trackingCode: String(row.tracking_code || `JMT-TRK-${String(row.id).slice(0, 6).toUpperCase()}`),
  };
}

export async function fetchOrders(userId?: string): Promise<Order[] | null> {
  let query = supabase
    .from(TABLES.orders)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query;
  if (error) return null;
  return (data || []).map(mapOrderDoc);
}

export async function createOrderDoc(order: Order, userId: string): Promise<Order> {
  const { data, error } = await supabase
    .from(TABLES.orders)
    .insert({
      id: order.id,
      user_id: userId,
      date: order.date,
      status: order.status,
      items: order.items,
      subtotal: order.subtotal,
      delivery_fee: order.deliveryFee,
      discount: order.discount,
      total: order.total,
      address_summary: order.addressSummary,
      payment_method: order.paymentMethod,
      promo_code: order.promoCode || '',
      tracking_code: order.trackingCode,
    })
    .select()
    .single();
  if (error) throw error;
  return mapOrderDoc(data);
}

export async function updateOrderStatusDoc(orderId: string, status: Order['status']) {
  const { error } = await supabase
    .from(TABLES.orders)
    .update({ status })
    .eq('id', orderId);
  if (error) throw error;
}

// ---------------- SERVICE BOOKINGS (Escrow) ----------------
export function mapServiceBookingDoc(row: Row): ServiceBooking {
  return {
    id: String(row.id),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || 'Customer'),
    listingId: String(row.listing_id || ''),
    listingTitle: String(row.listing_title || 'Service Booking'),
    listingImage: getMediaUrl(String(row.listing_image || '')),
    vendorId: String(row.vendor_id || ''),
    vendorName: String(row.vendor_name || 'Verified Pro'),
    packageId: row.package_id ? String(row.package_id) : undefined,
    packageName: row.package_name ? String(row.package_name) : undefined,
    scheduledDate: String(row.scheduled_date || ''),
    timeSlot: String(row.time_slot || ''),
    instructions: row.instructions ? String(row.instructions) : undefined,
    escrowAmount: Number(row.escrow_amount ?? 0),
    status: (row.status as EscrowStatus) || 'in_escrow',
    disputeReason: row.dispute_reason ? String(row.dispute_reason) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export async function fetchServiceBookings(userId?: string): Promise<ServiceBooking[] | null> {
  let query = supabase
    .from(TABLES.serviceBookings)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query;
  if (error) return null;
  return (data || []).map(mapServiceBookingDoc);
}

export async function createServiceBookingDoc(
  booking: Omit<ServiceBooking, 'id' | 'createdAt'>
): Promise<ServiceBooking> {
  const { data, error } = await supabase
    .from(TABLES.serviceBookings)
    .insert({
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
    })
    .select()
    .single();
  if (error) throw error;
  return mapServiceBookingDoc(data);
}

export async function updateServiceBookingStatusDoc(
  bookingId: string,
  status: EscrowStatus,
  disputeReason?: string
): Promise<ServiceBooking> {
  const payload: Record<string, unknown> = { status };
  if (disputeReason !== undefined) payload.dispute_reason = disputeReason;
  const { data, error } = await supabase
    .from(TABLES.serviceBookings)
    .update(payload)
    .eq('id', bookingId)
    .select()
    .single();
  if (error) throw error;
  return mapServiceBookingDoc(data);
}

// ---------------- WALLET TOP-UPS ----------------
export function mapTopUpDoc(row: Row): WalletTopUp {
  return {
    id: String(row.id),
    userId: String(row.user_id || ''),
    userEmail: String(row.user_email || ''),
    userName: String(row.user_name || 'Customer'),
    amount: Number(row.amount ?? 0),
    method: String(row.method || 'Bank Transfer'),
    reference: String(row.reference || ''),
    status: (row.status as WalletTopUp['status']) || 'pending',
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export async function fetchWalletTopUps(userId?: string): Promise<WalletTopUp[] | null> {
  let query = supabase
    .from(TABLES.walletTopups)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query;
  if (error) return null;
  return (data || []).map(mapTopUpDoc);
}

export async function createWalletTopUpDoc(
  input: Omit<WalletTopUp, 'id' | 'createdAt' | 'status'>
): Promise<WalletTopUp> {
  const { data, error } = await supabase
    .from(TABLES.walletTopups)
    .insert({
      user_id: input.userId,
      user_email: input.userEmail,
      user_name: input.userName,
      amount: Number(input.amount),
      method: input.method,
      reference: input.reference,
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw error;
  return mapTopUpDoc(data);
}

export async function updateWalletTopUpStatusDoc(id: string, status: 'approved' | 'rejected') {
  const { error } = await supabase
    .from(TABLES.walletTopups)
    .update({ status })
    .eq('id', id);
  if (error) throw error;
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

export function mapMessageDoc(row: Row): StoredMessageRecord {
  return {
    id: String(row.id),
    threadId: String(row.thread_id || ''),
    channel: row.channel === 'support' ? 'support' : 'vendor_dm',
    userId: String(row.user_id || ''),
    userName: String(row.user_name || 'Customer'),
    vendorId: row.vendor_id ? String(row.vendor_id) : undefined,
    vendorName: row.vendor_name ? String(row.vendor_name) : undefined,
    senderRole: (row.sender_role as ChatMessage['sender']) || 'user',
    text: String(row.text || ''),
    timestamp: String(
      row.timestamp ||
        new Date(row.created_at || Date.now()).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
    ),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export async function fetchMessages(params?: {
  userId?: string;
  threadId?: string;
}): Promise<StoredMessageRecord[] | null> {
  let query = supabase
    .from(TABLES.messages)
    .select('*')
    .order('created_at', { ascending: true })
    .limit(200);
  if (params?.userId) query = query.eq('user_id', params.userId);
  if (params?.threadId) query = query.eq('thread_id', params.threadId);
  const { data, error } = await query;
  if (error) return null;
  return (data || []).map(mapMessageDoc);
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
  const { data, error } = await supabase
    .from(TABLES.messages)
    .insert({
      thread_id: input.threadId,
      channel: input.channel,
      user_id: input.userId,
      user_name: input.userName || 'Customer',
      vendor_id: input.vendorId || '',
      vendor_name: input.vendorName || '',
      sender_role: input.senderRole,
      text: input.text,
      timestamp,
    })
    .select()
    .single();
  if (error) throw error;
  return mapMessageDoc(data);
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
export function mapNotificationDoc(row: Row): NotificationItem {
  return {
    id: String(row.id),
    title: String(row.title || 'Update'),
    message: String(row.message || ''),
    time: String(
      row.time_label ||
        new Date(row.created_at || Date.now()).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
    ),
    type: (row.type as NotificationItem['type']) || 'promo',
    read: Boolean(row.read ?? false),
    targetTab: row.target_tab || undefined,
    targetItemId: row.target_item_id || undefined,
    targetSubView: row.target_sub_view || undefined,
  };
}

export async function fetchNotifications(userId?: string): Promise<NotificationItem[] | null> {
  let query = supabase
    .from(TABLES.notifications)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);
  if (userId) {
    query = query.or(`user_id.eq.${userId},user_id.eq.all`);
  }
  const { data, error } = await query;
  if (error) return null;
  return (data || []).map(mapNotificationDoc);
}

export async function createNotificationDoc(input: {
  userId?: string;
  title: string;
  message: string;
  type: NotificationItem['type'];
  targetTab?: NotificationItem['targetTab'];
  targetItemId?: string;
  targetSubView?: NotificationItem['targetSubView'];
}): Promise<NotificationItem> {
  const { data, error } = await supabase
    .from(TABLES.notifications)
    .insert({
      user_id: input.userId || 'all',
      title: input.title,
      message: input.message,
      type: input.type,
      read: false,
      time_label: 'Just now',
      target_tab: input.targetTab || '',
      target_item_id: input.targetItemId || '',
      target_sub_view: input.targetSubView || '',
    })
    .select()
    .single();
  if (error) throw error;
  return mapNotificationDoc(data);
}

export async function markNotificationReadDoc(id: string) {
  try {
    await supabase.from(TABLES.notifications).update({ read: true }).eq('id', id);
  } catch {
    // ignore local seed items
  }
}

// ---------------- REVIEWS ----------------
export function mapReviewDoc(row: Row): Review {
  return {
    id: String(row.id),
    itemId: String(row.item_id || ''),
    author: String(row.author || 'Customer'),
    rating: Number(row.rating ?? 5),
    date: String(
      row.date ||
        new Date(row.created_at || Date.now()).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
    ),
    comment: String(row.comment || ''),
    verifiedPurchase: Boolean(row.verified_purchase ?? true),
  };
}

export async function fetchReviews(): Promise<Review[] | null> {
  const { data, error } = await supabase
    .from(TABLES.reviews)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return null;
  return (data || []).map(mapReviewDoc);
}

export async function createReviewDoc(
  review: Omit<Review, 'id'> & { userId?: string }
): Promise<Review> {
  const { data, error } = await supabase
    .from(TABLES.reviews)
    .insert({
      item_id: review.itemId,
      user_id: review.userId || null,
      author: review.author,
      rating: review.rating,
      date: review.date,
      comment: review.comment,
      verified_purchase: review.verifiedPurchase,
    })
    .select()
    .single();
  if (error) throw error;
  return mapReviewDoc(data);
}

// ---------------- REALTIME SUBSCRIPTION HELPER ----------------
export function subscribeToTable(
  table: string,
  callback: (eventType: 'INSERT' | 'UPDATE' | 'DELETE', payload: Row) => void
): () => void {
  const channel = supabase
    .channel(`realtime-${table}-${Math.random().toString(36).slice(2, 7)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      (change) => {
        const record = (change.eventType === 'DELETE' ? change.old : change.new) as Row;
        callback(change.eventType, record || {});
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
