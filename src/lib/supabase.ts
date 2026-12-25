import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://msqbqskeplrhitkeyjjg.supabase.co';

export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_9QFjWkTI47TJvRnObOZBLA_GdeRWGpr';

export const STORAGE_BUCKET =
  import.meta.env.VITE_SUPABASE_BUCKET || 'jumarta-media';

export const ADMIN_EMAILS: string[] = (
  import.meta.env.VITE_ADMIN_EMAILS || 'admin@jumarta.com'
)
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean);

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const TABLES = {
  users: 'users',
  vendors: 'vendors',
  listings: 'listings',
  orders: 'orders',
  serviceBookings: 'service_bookings',
  walletTopups: 'wallet_topups',
  messages: 'messages',
  banners: 'banners',
  notifications: 'notifications',
  reviews: 'reviews',
} as const;

export function getMediaUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return '';
  if (
    pathOrUrl.startsWith('http://') ||
    pathOrUrl.startsWith('https://') ||
    pathOrUrl.startsWith('/')
  ) {
    return pathOrUrl;
  }
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(pathOrUrl);
  return data.publicUrl;
}

export async function uploadMediaFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'jpg';
  const filePath = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, { upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}
