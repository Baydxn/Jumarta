import { Account, Client, Databases, ID, Query, Storage } from 'appwrite';

export const APPWRITE_ENDPOINT =
  import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1';

export const APPWRITE_PROJECT_ID =
  import.meta.env.VITE_APPWRITE_PROJECT_ID || '6b2d5f5c002cd60d0d38';

export const DATABASE_ID =
  import.meta.env.VITE_APPWRITE_DATABASE_ID || 'jumarta_db';

export const BUCKET_ID =
  import.meta.env.VITE_APPWRITE_BUCKET_ID || 'jumarta_media';

export const ADMIN_EMAILS: string[] = (
  import.meta.env.VITE_ADMIN_EMAILS || 'admin@jumarta.com'
)
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean);

export const COLLECTIONS = {
  users: 'users',
  vendors: 'vendors',
  listings: 'listings',
  orders: 'orders',
  serviceBookings: 'service_bookings',
  messages: 'messages',
  banners: 'banners',
  notifications: 'notifications',
  reviews: 'reviews',
  walletTopups: 'wallet_topups',
} as const;

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);

export { ID, Query };

export function getMediaUrl(fileId: string): string {
  if (!fileId) return '';
  if (fileId.startsWith('http://') || fileId.startsWith('https://') || fileId.startsWith('/')) {
    return fileId;
  }
  return `${APPWRITE_ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;
}

export async function uploadMediaFile(file: File): Promise<string> {
  const uploaded = await storage.createFile(BUCKET_ID, ID.unique(), file);
  return getMediaUrl(uploaded.$id);
}
