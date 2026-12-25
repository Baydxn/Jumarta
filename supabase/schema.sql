-- =====================================================================
-- JUMARTA SUPABASE SCHEMA (PostgreSQL)
-- Paste this entire file into Supabase Dashboard → SQL Editor → Run
-- Safe to re-run (uses IF NOT EXISTS).
-- =====================================================================

-- 1. USERS (Profiles, Addresses, Wallet, Follows)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text default '@member',
  full_name text default 'Jumarta Member',
  email text not null,
  phone text default '',
  avatar text default '',
  member_since text default '',
  wallet_balance numeric(12,2) not null default 0,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  addresses jsonb not null default '[]'::jsonb,
  followed_vendor_ids text[] not null default '{}',
  recently_viewed_ids text[] not null default '{}',
  wishlist text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Auto-create a profile row when a user signs up in Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, username, member_since, avatar, wallet_balance, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'username', '@' || split_part(new.email, '@', 1)),
    to_char(now(), 'FMMonth YYYY'),
    'https://api.dicebear.com/9.x/initials/svg?seed=' || encode(convert_to(coalesce(new.raw_user_meta_data->>'full_name', new.email), 'UTF8'), 'escape') || '&backgroundColor=F05206',
    0,
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. VENDORS
create table if not exists public.vendors (
  id text primary key default ('v-' || gen_random_uuid()::text),
  name text not null,
  handle text default '',
  avatar text default '',
  rating numeric(3,2) not null default 4.8,
  review_count integer not null default 0,
  followers integer not null default 0,
  verified boolean not null default true,
  category text default 'General',
  response_time text default 'Usually replies in 15 min',
  location text default 'Citywide',
  bio text default '',
  created_at timestamptz not null default now()
);

-- 3. LISTINGS (Shared Goods & Services)
create table if not exists public.listings (
  id text primary key default ('item-' || gen_random_uuid()::text),
  title text not null,
  short_title text default '',
  type text not null default 'good' check (type in ('good', 'service')),
  category text not null default 'Electronics',
  vendor_id text default '',
  price numeric(12,2) not null default 0,
  original_price numeric(12,2),
  rating numeric(3,2) not null default 4.8,
  review_count integer not null default 0,
  sold_count integer not null default 0,
  images text[] not null default '{}',
  description text default '',
  highlights text[] not null default '{"Verified Jumarta listing","Buyer protection included"}',
  badge text default '',
  tags text[] not null default '{}',
  promo_tag text default '',
  is_flash_sale boolean not null default false,
  flash_stock_left integer,
  flash_stock_total integer,
  is_top_deal boolean not null default false,
  is_featured_service boolean not null default false,
  delivery_estimate text,
  stock integer default 25,
  options jsonb,
  service_packages jsonb,
  available_time_slots text[] not null default '{"09:00 AM","11:00 AM","02:00 PM","04:30 PM"}',
  masonry_aspect text not null default 'square',
  created_at timestamptz not null default now()
);
create index if not exists idx_listings_type on public.listings(type);
create index if not exists idx_listings_category on public.listings(category);
create index if not exists idx_listings_vendor on public.listings(vendor_id);

-- 4. ORDERS (Physical Goods)
create table if not exists public.orders (
  id text primary key default ('JMT-' || floor(10000 + random() * 89999)::text),
  user_id uuid references auth.users(id) on delete set null,
  date text default '',
  status text not null default 'Confirmed' check (status in ('Placed', 'Confirmed', 'In Progress', 'Delivered')),
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  address_summary text default '',
  payment_method text default '',
  promo_code text default '',
  tracking_code text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_orders_user on public.orders(user_id);

-- 5. SERVICE BOOKINGS (Escrow)
create table if not exists public.service_bookings (
  id text primary key default ('bk-' || gen_random_uuid()::text),
  user_id uuid references auth.users(id) on delete set null,
  user_name text default 'Customer',
  listing_id text not null,
  listing_title text not null,
  listing_image text default '',
  vendor_id text default '',
  vendor_name text default 'Verified Pro',
  package_id text default '',
  package_name text default 'Standard Service',
  scheduled_date text not null,
  time_slot text not null,
  instructions text default '',
  escrow_amount numeric(12,2) not null default 0,
  status text not null default 'in_escrow' check (status in ('in_escrow', 'delivered', 'completed', 'disputed', 'refunded')),
  dispute_reason text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_bookings_user on public.service_bookings(user_id);
create index if not exists idx_bookings_status on public.service_bookings(status);

-- 6. WALLET TOP-UPS (Admin approval queue)
create table if not exists public.wallet_topups (
  id text primary key default ('tu-' || gen_random_uuid()::text),
  user_id uuid references auth.users(id) on delete cascade,
  user_email text default '',
  user_name text default 'Customer',
  amount numeric(12,2) not null default 0,
  method text default 'Bank Transfer',
  reference text default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index if not exists idx_topups_user on public.wallet_topups(user_id);
create index if not exists idx_topups_status on public.wallet_topups(status);

-- 7. MESSAGES (Realtime 1-on-1 Vendor DMs + Support Chat)
create table if not exists public.messages (
  id text primary key default ('m-' || gen_random_uuid()::text),
  thread_id text not null,
  channel text not null default 'vendor_dm' check (channel in ('vendor_dm', 'support')),
  user_id uuid references auth.users(id) on delete set null,
  user_name text default 'Customer',
  vendor_id text default '',
  vendor_name text default '',
  sender_role text not null default 'user' check (sender_role in ('user', 'vendor', 'support', 'system')),
  text text not null,
  timestamp text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_messages_thread on public.messages(thread_id);
create index if not exists idx_messages_user on public.messages(user_id);

-- 8. BANNERS (Hero, Molded, Circular)
create table if not exists public.banners (
  id text primary key default ('bn-' || gen_random_uuid()::text),
  kind text not null default 'hero' check (kind in ('hero', 'molded', 'circular')),
  title text not null,
  subtitle text default '',
  badge text default '',
  eyebrow text default 'FEATURED',
  cta text default 'Explore',
  image text not null,
  accent_gradient text default 'from-neutral-950/85 via-neutral-950/45 to-transparent',
  target_type text not null default 'category' check (target_type in ('category', 'item')),
  target_id text default 'All',
  sort_order integer not null default 0,
  is_new boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_banners_sort on public.banners(sort_order);

-- 9. NOTIFICATIONS (Bell Icon Real-Time Alerts)
create table if not exists public.notifications (
  id text primary key default ('n-' || gen_random_uuid()::text),
  user_id text not null default 'all', -- 'all' for broadcast or auth user UUID
  title text not null,
  message text not null,
  type text not null default 'promo' check (type in ('order', 'promo', 'message', 'service')),
  read boolean not null default false,
  time_label text default 'Just now',
  target_tab text default '',
  target_item_id text default '',
  target_sub_view text default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_notifications_user on public.notifications(user_id);

-- 10. REVIEWS
create table if not exists public.reviews (
  id text primary key default ('rev-' || gen_random_uuid()::text),
  item_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  author text not null,
  rating integer not null check (rating between 1 and 5),
  date text default '',
  comment text not null,
  verified_purchase boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_reviews_item on public.reviews(item_id);

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
alter table public.users enable row level security;
alter table public.vendors enable row level security;
alter table public.listings enable row level security;
alter table public.orders enable row level security;
alter table public.service_bookings enable row level security;
alter table public.wallet_topups enable row level security;
alter table public.messages enable row level security;
alter table public.banners enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;

-- Helper: check if signed-in user is admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Public catalog read; authenticated/admin write
drop policy if exists "Public read vendors" on public.vendors;
create policy "Public read vendors" on public.vendors for select using (true);
drop policy if exists "Auth manage vendors" on public.vendors;
create policy "Auth manage vendors" on public.vendors for all to authenticated using (true) with check (true);

drop policy if exists "Public read listings" on public.listings;
create policy "Public read listings" on public.listings for select using (true);
drop policy if exists "Auth manage listings" on public.listings;
create policy "Auth manage listings" on public.listings for all to authenticated using (true) with check (true);

drop policy if exists "Public read banners" on public.banners;
create policy "Public read banners" on public.banners for select using (true);
drop policy if exists "Auth manage banners" on public.banners;
create policy "Auth manage banners" on public.banners for all to authenticated using (true) with check (true);

drop policy if exists "Public read reviews" on public.reviews;
create policy "Public read reviews" on public.reviews for select using (true);
drop policy if exists "Auth insert reviews" on public.reviews;
create policy "Auth insert reviews" on public.reviews for insert to authenticated with check (true);

drop policy if exists "Public read broadcast notifications" on public.notifications;
create policy "Public read broadcast notifications" on public.notifications for select using (user_id = 'all' or user_id = auth.uid()::text or public.is_admin());
drop policy if exists "Auth manage notifications" on public.notifications;
create policy "Auth manage notifications" on public.notifications for all to authenticated using (true) with check (true);

-- Users, Orders, Bookings, Top-ups, Messages
drop policy if exists "Users read own or admin" on public.users;
create policy "Users read own or admin" on public.users for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "Users upsert own or admin" on public.users;
create policy "Users upsert own or admin" on public.users for insert to authenticated with check (id = auth.uid() or public.is_admin());
drop policy if exists "Users update own or admin" on public.users;
create policy "Users update own or admin" on public.users for update to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "Orders own or admin" on public.orders;
create policy "Orders own or admin" on public.orders for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "Bookings own or admin" on public.service_bookings;
create policy "Bookings own or admin" on public.service_bookings for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "Topups own or admin" on public.wallet_topups;
create policy "Topups own or admin" on public.wallet_topups for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "Messages own or admin" on public.messages;
create policy "Messages own or admin" on public.messages for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- =====================================================================
-- REALTIME PUBLICATION
-- =====================================================================
do $$
begin
  alter publication supabase_realtime add table public.listings;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.banners;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.service_bookings;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.wallet_topups;
exception when duplicate_object then null; end $$;

-- =====================================================================
-- STORAGE BUCKET (jumarta-media)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('jumarta-media', 'jumarta-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read jumarta media" on storage.objects;
create policy "Public read jumarta media"
  on storage.objects for select
  using (bucket_id = 'jumarta-media');

drop policy if exists "Auth upload jumarta media" on storage.objects;
create policy "Auth upload jumarta media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'jumarta-media');

drop policy if exists "Auth update jumarta media" on storage.objects;
create policy "Auth update jumarta media"
  on storage.objects for update to authenticated
  using (bucket_id = 'jumarta-media');

drop policy if exists "Auth delete jumarta media" on storage.objects;
create policy "Auth delete jumarta media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'jumarta-media');
