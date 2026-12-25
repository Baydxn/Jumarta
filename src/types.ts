export type ItemType = 'physical' | 'service';

export type EscrowStatus = 'in_escrow' | 'delivered' | 'completed' | 'disputed' | 'refunded';

export type UserRole = 'customer' | 'admin';

export type TabId = 'home' | 'categories' | 'cart' | 'wishlist' | 'account';

export type AccountSubView =
  | 'overview'
  | 'orders'
  | 'inbox'
  | 'reviews'
  | 'recent'
  | 'sellers'
  | 'addresses'
  | 'management'
  | 'notifications'
  | 'privacy'
  | 'close';

export interface Vendor {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  rating: number;
  reviewCount: number;
  followers: number;
  verified: boolean;
  category: string;
  responseTime: string;
  location: string;
  bio: string;
}

export interface ProductOption {
  label: string;
  values: string[];
}

export interface ServicePackage {
  id: string;
  name: string;
  price: number;
  duration: string;
  description: string;
}

export interface CatalogItem {
  id: string;
  title: string;
  shortTitle: string;
  type: ItemType;
  category: string;
  vendorId: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  image: string;
  gallery: string[];
  description: string;
  highlights: string[];
  badge?: string;
  tags: string[];
  isFlashSale?: boolean;
  flashStockLeft?: number;
  flashStockTotal?: number;
  isTopDeal?: boolean;
  isFeaturedService?: boolean;
  promoTag?: string;
  deliveryEstimate?: string;
  stock?: number;
  options?: ProductOption[];
  servicePackages?: ServicePackage[];
  availableTimeSlots?: string[];
  masonryAspect: 'tall' | 'square' | 'wide' | 'portrait';
}

export interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  cta: string;
  image: string;
  accentGradient: string;
  targetType: 'item' | 'category';
  targetId: string;
}

export interface SecondaryBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  targetType: 'item' | 'category';
  targetId: string;
}

export interface StoryBanner {
  id: string;
  label: string;
  image: string;
  itemId: string;
  isNew?: boolean;
}

export interface CartItem {
  key: string; // unique key combining itemId + selected options/package
  itemId: string;
  quantity: number;
  selectedOptions?: Record<string, string>;
  serviceBooking?: {
    packageId: string;
    packageName: string;
    price: number;
    date: string;
    timeSlot: string;
    notes?: string;
  };
  unitPrice: number;
}

export interface OrderItem {
  itemId: string;
  title: string;
  image: string;
  type: ItemType;
  vendorId: string;
  quantity: number;
  unitPrice: number;
  meta?: string;
}

export interface Order {
  id: string;
  date: string;
  status: 'Placed' | 'Confirmed' | 'In Progress' | 'Delivered';
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  addressSummary: string;
  paymentMethod: string;
  promoCode?: string;
  trackingCode: string;
}

export interface Review {
  id: string;
  itemId: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  verifiedPurchase: boolean;
}

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  isDefault: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'vendor' | 'system' | 'support';
  text: string;
  timestamp: string;
}

export interface MessageThread {
  id: string;
  title: string;
  subtitle: string;
  vendorId?: string;
  avatar: string;
  unread: number;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'order' | 'promo' | 'message' | 'service';
  read: boolean;
  targetTab?: TabId;
  targetItemId?: string;
  targetSubView?: AccountSubView;
}

export interface UserProfile {
  id?: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  avatar: string;
  memberSince: string;
  walletBalance: number;
  role?: UserRole;
  emailVerified?: boolean;
}

export interface ServiceBooking {
  id: string;
  userId: string;
  userName?: string;
  listingId: string;
  listingTitle: string;
  listingImage: string;
  vendorId: string;
  vendorName?: string;
  packageId?: string;
  packageName?: string;
  scheduledDate: string;
  timeSlot: string;
  instructions?: string;
  escrowAmount: number;
  status: EscrowStatus;
  disputeReason?: string;
  createdAt: string;
}

export interface WalletTopUp {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  amount: number;
  method: string;
  reference: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface NotificationSettings {
  orderUpdates: boolean;
  flashSales: boolean;
  vendorMessages: boolean;
  priceDrops: boolean;
  emailDigest: boolean;
  smsAlerts: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  variant?: 'default' | 'success' | 'info';
}
