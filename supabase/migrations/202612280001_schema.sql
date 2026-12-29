-- Tables. Money is in EGP, stored as exact decimals.

create table public.owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- Only one owner account is allowed
create unique index owners_single_row on public.owners ((true));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  name_ar text,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  created_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (btrim(title) <> ''),
  author text,
  description text,
  price numeric(10,2) check (price > 0),
  category_id uuid references public.categories(id) on delete restrict,
  cover_image_url text,
  language text,
  stock integer check (stock >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A draft may be incomplete; a published book may not
  constraint published_books_are_complete check (
    not is_published or (
      btrim(coalesce(author, '')) <> '' and price is not null
      and stock is not null and category_id is not null
    )
  )
);
create index books_category_idx on public.books (category_id);
create index books_newest_idx on public.books (created_at desc) where is_published;
create index books_price_idx on public.books (price) where is_published;

-- Homepage best sellers: three numbered places, so a fourth is impossible
create table public.featured_books (
  position smallint primary key check (position between 1 and 3),
  book_id uuid not null unique references public.books(id) on delete cascade
);

create table public.store_settings (
  id boolean primary key default true check (id),
  deposit_percentage numeric(5,2) not null default 50
    check (deposit_percentage > 0 and deposit_percentage <= 100),
  vodafone_cash_number text,
  whatsapp_number text,
  tiktok_url text,
  delivery_policy text,
  payment_policy text,
  return_policy text,
  updated_at timestamptz not null default now()
);

create table public.delivery_zones (
  governorate text primary key check (btrim(governorate) <> ''),
  fee numeric(10,2) not null check (fee >= 0)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique
    default ('TQ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  customer_name text not null check (btrim(customer_name) <> ''),
  customer_phone text not null check (btrim(customer_phone) <> ''),
  governorate text not null check (btrim(governorate) <> ''),
  area text not null check (btrim(area) <> ''),
  full_address text not null check (btrim(full_address) <> ''),
  notes text,
  subtotal numeric(10,2) not null check (subtotal > 0),
  delivery_fee numeric(10,2) not null check (delivery_fee >= 0),
  total_amount numeric(10,2) not null,
  deposit_percentage numeric(5,2) not null
    check (deposit_percentage > 0 and deposit_percentage <= 100),
  deposit_amount numeric(10,2) not null,
  remaining_amount numeric(10,2) not null,
  payment_method text not null check (payment_method in ('card', 'vodafone_cash')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'pending_verification', 'deposit_paid', 'rejected')),
  order_status text not null default 'new'
    check (order_status in ('new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  constraint total_adds_up check (total_amount = subtotal + delivery_fee),
  constraint deposit_adds_up check (
    deposit_amount = round(total_amount * deposit_percentage / 100, 2)
    and remaining_amount = total_amount - deposit_amount
  )
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (order_status, payment_status);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  -- History survives if a book or category is later deleted
  book_id uuid references public.books(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  book_title_snapshot text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price > 0),
  subtotal numeric(10,2) not null,
  constraint line_adds_up check (subtotal = quantity * unit_price)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_book_idx on public.order_items (book_id);
create index order_items_category_idx on public.order_items (category_id);

create table public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  receipt_image_path text not null unique,
  sender_phone text not null check (btrim(sender_phone) <> ''),
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'approved', 'rejected')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index payment_receipts_order_idx on public.payment_receipts (order_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger books_updated before update on public.books
  for each row execute function public.set_updated_at();
create trigger settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();
