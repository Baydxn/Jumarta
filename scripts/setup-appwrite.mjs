/**
 * One-shot Appwrite Database & Storage Setup Script for Jumarta
 *
 * Appwrite uses a NoSQL Document Database (not SQL), so this script creates
 * all required collections, attributes, indexes, and the storage bucket via the
 * official Appwrite Server API.
 *
 * Usage (PowerShell):
 *   $env:APPWRITE_API_KEY="YOUR_SERVER_API_KEY"
 *   node scripts/setup-appwrite.mjs
 *
 * Required API Key Scopes in Appwrite Console:
 *   databases.read, databases.write, collections.read, collections.write,
 *   attributes.read, attributes.write, indexes.read, indexes.write,
 *   buckets.read, buckets.write
 */

const ENDPOINT = process.env.VITE_APPWRITE_ENDPOINT || 'https://fra.cloud.appwrite.io/v1';
const PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID || '6b2d5f5c002cd60d0d38';
const DATABASE_ID = process.env.VITE_APPWRITE_DATABASE_ID || 'jumarta_db';
const BUCKET_ID = process.env.VITE_APPWRITE_BUCKET_ID || 'jumarta_media';
const API_KEY = process.env.APPWRITE_API_KEY;

if (!API_KEY) {
  console.error('❌ Missing APPWRITE_API_KEY.');
  console.error('Set it first in PowerShell:');
  console.error('  $env:APPWRITE_API_KEY="your_api_key_here"');
  console.error('  node scripts/setup-appwrite.mjs');
  process.exit(1);
}

const headers = {
  'Content-Type': 'application/json',
  'X-Appwrite-Project': PROJECT_ID,
  'X-Appwrite-Key': API_KEY,
};

async function api(path, method = 'GET', body) {
  const res = await fetch(`${ENDPOINT}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text };
  }
  return { ok: res.ok, status: res.status, data: json };
}

const PUBLIC_READ_USER_WRITE = [
  'read("any")',
  'create("users")',
  'update("users")',
  'delete("users")',
];

const USERS_RW = [
  'read("users")',
  'create("users")',
  'update("users")',
  'delete("users")',
];

const SCHEMA = [
  {
    id: 'users',
    name: 'Users',
    permissions: USERS_RW,
    attributes: [
      { type: 'string', key: 'username', size: 100 },
      { type: 'string', key: 'full_name', size: 150 },
      { type: 'string', key: 'email', size: 255 },
      { type: 'string', key: 'phone', size: 50 },
      { type: 'string', key: 'avatar', size: 1000 },
      { type: 'string', key: 'member_since', size: 60 },
      { type: 'float', key: 'wallet_balance', default: 0 },
      { type: 'string', key: 'role', size: 30, default: 'customer' },
      { type: 'string', key: 'addresses', size: 10000 },
      { type: 'string', key: 'followed_vendor_ids', size: 100, array: true },
      { type: 'string', key: 'recently_viewed_ids', size: 100, array: true },
      { type: 'string', key: 'wishlist', size: 100, array: true },
    ],
    indexes: [
      { key: 'idx_users_email', type: 'key', attributes: ['email'] },
    ],
  },
  {
    id: 'vendors',
    name: 'Vendors',
    permissions: PUBLIC_READ_USER_WRITE,
    attributes: [
      { type: 'string', key: 'name', size: 150 },
      { type: 'string', key: 'handle', size: 100 },
      { type: 'string', key: 'avatar', size: 1000 },
      { type: 'float', key: 'rating', default: 4.8 },
      { type: 'integer', key: 'review_count', default: 0 },
      { type: 'integer', key: 'followers', default: 0 },
      { type: 'boolean', key: 'verified', default: true },
      { type: 'string', key: 'category', size: 100 },
      { type: 'string', key: 'response_time', size: 100 },
      { type: 'string', key: 'location', size: 150 },
      { type: 'string', key: 'bio', size: 2000 },
    ],
    indexes: [],
  },
  {
    id: 'listings',
    name: 'Listings',
    permissions: PUBLIC_READ_USER_WRITE,
    attributes: [
      { type: 'string', key: 'title', size: 255 },
      { type: 'string', key: 'short_title', size: 100 },
      { type: 'string', key: 'type', size: 20 }, // "good" | "service"
      { type: 'string', key: 'category', size: 100 },
      { type: 'string', key: 'vendor_id', size: 100 },
      { type: 'float', key: 'price', default: 0 },
      { type: 'float', key: 'original_price' },
      { type: 'float', key: 'rating', default: 4.8 },
      { type: 'integer', key: 'review_count', default: 0 },
      { type: 'integer', key: 'sold_count', default: 0 },
      { type: 'string', key: 'images', size: 1000, array: true },
      { type: 'string', key: 'description', size: 5000 },
      { type: 'string', key: 'highlights', size: 300, array: true },
      { type: 'string', key: 'badge', size: 60 },
      { type: 'string', key: 'tags', size: 60, array: true },
      { type: 'string', key: 'promo_tag', size: 40 },
      { type: 'boolean', key: 'is_flash_sale', default: false },
      { type: 'boolean', key: 'is_top_deal', default: false },
      { type: 'boolean', key: 'is_featured_service', default: false },
      { type: 'integer', key: 'stock', default: 25 },
      { type: 'string', key: 'available_time_slots', size: 40, array: true },
      { type: 'string', key: 'masonry_aspect', size: 20, default: 'square' },
    ],
    indexes: [
      { key: 'idx_listings_type', type: 'key', attributes: ['type'] },
      { key: 'idx_listings_category', type: 'key', attributes: ['category'] },
      { key: 'idx_listings_vendor', type: 'key', attributes: ['vendor_id'] },
    ],
  },
  {
    id: 'orders',
    name: 'Orders',
    permissions: USERS_RW,
    attributes: [
      { type: 'string', key: 'user_id', size: 100 },
      { type: 'string', key: 'date', size: 60 },
      { type: 'string', key: 'status', size: 40, default: 'Confirmed' },
      { type: 'string', key: 'items', size: 15000 },
      { type: 'float', key: 'subtotal', default: 0 },
      { type: 'float', key: 'delivery_fee', default: 0 },
      { type: 'float', key: 'discount', default: 0 },
      { type: 'float', key: 'total', default: 0 },
      { type: 'string', key: 'address_summary', size: 500 },
      { type: 'string', key: 'payment_method', size: 100 },
      { type: 'string', key: 'promo_code', size: 50 },
      { type: 'string', key: 'tracking_code', size: 80 },
    ],
    indexes: [
      { key: 'idx_orders_user', type: 'key', attributes: ['user_id'] },
    ],
  },
  {
    id: 'service_bookings',
    name: 'Service Bookings',
    permissions: USERS_RW,
    attributes: [
      { type: 'string', key: 'user_id', size: 100 },
      { type: 'string', key: 'user_name', size: 150 },
      { type: 'string', key: 'listing_id', size: 100 },
      { type: 'string', key: 'listing_title', size: 255 },
      { type: 'string', key: 'listing_image', size: 1000 },
      { type: 'string', key: 'vendor_id', size: 100 },
      { type: 'string', key: 'vendor_name', size: 150 },
      { type: 'string', key: 'package_id', size: 100 },
      { type: 'string', key: 'package_name', size: 150 },
      { type: 'string', key: 'scheduled_date', size: 40 },
      { type: 'string', key: 'time_slot', size: 40 },
      { type: 'string', key: 'instructions', size: 2000 },
      { type: 'float', key: 'escrow_amount', default: 0 },
      { type: 'string', key: 'status', size: 30, default: 'in_escrow' },
      { type: 'string', key: 'dispute_reason', size: 2000 },
    ],
    indexes: [
      { key: 'idx_bookings_user', type: 'key', attributes: ['user_id'] },
      { key: 'idx_bookings_status', type: 'key', attributes: ['status'] },
    ],
  },
  {
    id: 'wallet_topups',
    name: 'Wallet Top-Ups',
    permissions: USERS_RW,
    attributes: [
      { type: 'string', key: 'user_id', size: 100 },
      { type: 'string', key: 'user_email', size: 255 },
      { type: 'string', key: 'user_name', size: 150 },
      { type: 'float', key: 'amount', default: 0 },
      { type: 'string', key: 'method', size: 100 },
      { type: 'string', key: 'reference', size: 150 },
      { type: 'string', key: 'status', size: 30, default: 'pending' },
    ],
    indexes: [
      { key: 'idx_topups_user', type: 'key', attributes: ['user_id'] },
      { key: 'idx_topups_status', type: 'key', attributes: ['status'] },
    ],
  },
  {
    id: 'messages',
    name: 'Messages',
    permissions: USERS_RW,
    attributes: [
      { type: 'string', key: 'thread_id', size: 150 },
      { type: 'string', key: 'channel', size: 30 }, // "vendor_dm" | "support"
      { type: 'string', key: 'user_id', size: 100 },
      { type: 'string', key: 'user_name', size: 150 },
      { type: 'string', key: 'vendor_id', size: 100 },
      { type: 'string', key: 'vendor_name', size: 150 },
      { type: 'string', key: 'sender_role', size: 30 }, // "user" | "vendor" | "support" | "system"
      { type: 'string', key: 'text', size: 4000 },
      { type: 'string', key: 'timestamp', size: 40 },
    ],
    indexes: [
      { key: 'idx_messages_thread', type: 'key', attributes: ['thread_id'] },
      { key: 'idx_messages_user', type: 'key', attributes: ['user_id'] },
    ],
  },
  {
    id: 'banners',
    name: 'Banners',
    permissions: PUBLIC_READ_USER_WRITE,
    attributes: [
      { type: 'string', key: 'kind', size: 30 }, // "hero" | "molded" | "circular"
      { type: 'string', key: 'title', size: 200 },
      { type: 'string', key: 'subtitle', size: 500 },
      { type: 'string', key: 'badge', size: 80 },
      { type: 'string', key: 'eyebrow', size: 80 },
      { type: 'string', key: 'cta', size: 60 },
      { type: 'string', key: 'image', size: 1000 },
      { type: 'string', key: 'target_type', size: 20, default: 'category' },
      { type: 'string', key: 'target_id', size: 150 },
      { type: 'integer', key: 'sort_order', default: 0 },
      { type: 'boolean', key: 'is_new', default: true },
    ],
    indexes: [
      { key: 'idx_banners_sort', type: 'key', attributes: ['sort_order'] },
    ],
  },
  {
    id: 'notifications',
    name: 'Notifications',
    permissions: PUBLIC_READ_USER_WRITE,
    attributes: [
      { type: 'string', key: 'user_id', size: 100, default: 'all' },
      { type: 'string', key: 'title', size: 200 },
      { type: 'string', key: 'message', size: 1000 },
      { type: 'string', key: 'type', size: 30, default: 'promo' },
      { type: 'boolean', key: 'read', default: false },
      { type: 'string', key: 'time_label', size: 60 },
      { type: 'string', key: 'target_tab', size: 40 },
      { type: 'string', key: 'target_item_id', size: 100 },
      { type: 'string', key: 'target_sub_view', size: 40 },
    ],
    indexes: [
      { key: 'idx_notifications_user', type: 'key', attributes: ['user_id'] },
    ],
  },
  {
    id: 'reviews',
    name: 'Reviews',
    permissions: PUBLIC_READ_USER_WRITE,
    attributes: [
      { type: 'string', key: 'item_id', size: 100 },
      { type: 'string', key: 'user_id', size: 100 },
      { type: 'string', key: 'author', size: 150 },
      { type: 'integer', key: 'rating', default: 5 },
      { type: 'string', key: 'date', size: 60 },
      { type: 'string', key: 'comment', size: 2000 },
      { type: 'boolean', key: 'verified_purchase', default: true },
    ],
    indexes: [
      { key: 'idx_reviews_item', type: 'key', attributes: ['item_id'] },
    ],
  },
];

async function ensureDatabase() {
  const check = await api(`/databases/${DATABASE_ID}`);
  if (check.ok) {
    console.log(`✅ Database "${DATABASE_ID}" already exists.`);
    return;
  }
  const create = await api('/databases', 'POST', {
    databaseId: DATABASE_ID,
    name: 'Jumarta DB',
  });
  if (!create.ok) throw new Error(`Failed to create database: ${JSON.stringify(create.data)}`);
  console.log(`✅ Created database "${DATABASE_ID}".`);
}

async function ensureBucket() {
  const check = await api(`/storage/buckets/${BUCKET_ID}`);
  if (check.ok) {
    console.log(`✅ Storage bucket "${BUCKET_ID}" already exists.`);
    return;
  }
  const create = await api('/storage/buckets', 'POST', {
    bucketId: BUCKET_ID,
    name: 'Jumarta Media',
    permissions: ['read("any")', 'create("users")', 'update("users")', 'delete("users")'],
    fileSecurity: false,
    maximumFileSize: 10485760,
    allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'],
  });
  if (!create.ok) {
    console.warn(`⚠️ Bucket "${BUCKET_ID}" check/create skipped: ${create.data?.message || create.status}`);
    return;
  }
  console.log(`✅ Created storage bucket "${BUCKET_ID}".`);
}

async function createAttribute(colId, attr) {
  const base = `/databases/${DATABASE_ID}/collections/${colId}/attributes`;
  let res;
  if (attr.type === 'string') {
    res = await api(`${base}/string`, 'POST', {
      key: attr.key,
      size: attr.size || 255,
      required: false,
      default: attr.array ? null : (attr.default ?? null),
      array: Boolean(attr.array),
    });
  } else if (attr.type === 'float') {
    res = await api(`${base}/float`, 'POST', {
      key: attr.key,
      required: false,
      default: attr.default ?? null,
      array: Boolean(attr.array),
    });
  } else if (attr.type === 'integer') {
    res = await api(`${base}/integer`, 'POST', {
      key: attr.key,
      required: false,
      default: attr.default ?? null,
      array: Boolean(attr.array),
    });
  } else if (attr.type === 'boolean') {
    res = await api(`${base}/boolean`, 'POST', {
      key: attr.key,
      required: false,
      default: attr.default ?? null,
      array: Boolean(attr.array),
    });
  }
  if (res.ok || res.status === 409) return;
  console.warn(`   ⚠️ Attribute "${colId}.${attr.key}" warning: ${res.data?.message || res.status}`);
}

async function main() {
  console.log(`🚀 Setting up Appwrite project "${PROJECT_ID}" at ${ENDPOINT}...\n`);
  await ensureDatabase();
  await ensureBucket();

  for (const col of SCHEMA) {
    const check = await api(`/databases/${DATABASE_ID}/collections/${col.id}`);
    if (!check.ok) {
      const create = await api(`/databases/${DATABASE_ID}/collections`, 'POST', {
        collectionId: col.id,
        name: col.name,
        permissions: col.permissions,
        documentSecurity: false,
      });
      if (!create.ok) {
        console.error(`❌ Failed to create collection "${col.id}":`, create.data?.message || create.status);
        continue;
      }
      console.log(`📦 Created collection "${col.id}"`);
    } else {
      console.log(`📦 Collection "${col.id}" already exists (ensuring attributes)...`);
    }

    for (const attr of col.attributes) {
      await createAttribute(col.id, attr);
    }

    // Small pause so Appwrite finishes indexing new attributes before adding indexes
    if (col.indexes.length > 0) {
      await new Promise((r) => setTimeout(r, 1500));
      for (const idx of col.indexes) {
        const res = await api(`/databases/${DATABASE_ID}/collections/${col.id}/indexes`, 'POST', {
          key: idx.key,
          type: idx.type,
          attributes: idx.attributes,
        });
        if (!res.ok && res.status !== 409) {
          console.warn(`   ⚠️ Index "${col.id}.${idx.key}" skipped (attributes may still be processing).`);
        }
      }
    }
  }

  console.log('\n🎉 Done! Refresh your Appwrite Console to see all 10 collections and attributes.');
  console.log('ℹ️ Tip: Double-check bucket permissions allow "Any" Read and "Users" Create/Update/Delete.');
}

main().catch((err) => {
  console.error('❌ Setup failed:', err.message);
  process.exit(1);
});
