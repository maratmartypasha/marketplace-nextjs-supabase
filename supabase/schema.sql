-- =====================================================================
-- MARKETPLACE SEDERHANA - DATABASE SCHEMA (Supabase / PostgreSQL)
-- =====================================================================
-- Cara pakai:
-- 1. Buka project Supabase Anda -> menu "SQL Editor" -> "New query"
-- 2. Copy-paste SELURUH isi file ini
-- 3. Klik "Run"
-- Urutan di file ini sudah benar (extension -> enum -> tabel -> index ->
-- trigger -> RLS -> policy), jangan dipotong-potong menjalankannya.
-- =====================================================================

-- 0. Extension untuk generate UUID
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. ENUM TYPES (sesuai batasan nilai pada soal)
-- ---------------------------------------------------------------------
create type role_enum          as enum ('pembeli', 'penjual');
create type status_user_enum   as enum ('aktif', 'tidak_aktif');
create type status_product_enum as enum ('tersedia', 'habis');
create type status_order_enum  as enum (
  'menunggu_bayar',
  'menunggu_konfirmasi',
  'diproses',
  'dikirim',
  'selesai',
  'dibatalkan'
);

-- ---------------------------------------------------------------------
-- 2. TABEL users
-- ---------------------------------------------------------------------
-- Catatan penting soal keamanan:
-- Supabase Auth (auth.users) SUDAH menyimpan & meng-hash password secara
-- aman. Kita tidak boleh menyimpan password mentah di tabel sendiri.
-- Karena itu tabel `users` di bawah ini berperan sebagai TABEL PROFIL
-- yang terhubung 1-ke-1 dengan auth.users lewat kolom id_user
-- (id_user = auth.users.id). Kolom "password" pada soal terpenuhi lewat
-- mekanisme Supabase Auth, bukan disimpan di tabel ini.
create table public.users (
  id_user      uuid primary key references auth.users(id) on delete cascade,
  nama_user    varchar(150)  not null,
  email        varchar(150)  not null unique,
  role         role_enum     not null default 'pembeli',
  tgl_daftar   timestamptz   not null default now(),
  foto_profil  text,
  status_user  status_user_enum not null default 'aktif'
);

comment on table public.users is 'Profil pengguna (pembeli/penjual), password dikelola oleh Supabase Auth';

-- ---------------------------------------------------------------------
-- 3. TABEL produk
-- ---------------------------------------------------------------------
create table public.produk (
  id_product      uuid primary key default gen_random_uuid(),
  penjual_id      uuid not null references public.users(id_user) on delete cascade,
  nama_product    varchar(200) not null,
  deskripsi       text,
  harga           numeric(14,2) not null check (harga >= 0),
  stok            integer not null default 0 check (stok >= 0),
  kategori        varchar(100),
  gambar_product  text,
  status_product  status_product_enum not null default 'tersedia',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_produk_penjual on public.produk(penjual_id);
create index idx_produk_kategori on public.produk(kategori);
create index idx_produk_status on public.produk(status_product);

-- ---------------------------------------------------------------------
-- 4. TABEL alamat (pendukung: alamat pengiriman pembeli)
-- ---------------------------------------------------------------------
create table public.alamat (
  id_alamat     uuid primary key default gen_random_uuid(),
  pembeli_id    uuid not null references public.users(id_user) on delete cascade,
  nama_penerima varchar(150) not null,
  no_telepon    varchar(30) not null,
  alamat_lengkap text not null,
  is_utama      boolean not null default false,
  created_at    timestamptz not null default now()
);

create index idx_alamat_pembeli on public.alamat(pembeli_id);

-- ---------------------------------------------------------------------
-- 5. TABEL order
-- ---------------------------------------------------------------------
create table public."order" (
  id_order            uuid primary key default gen_random_uuid(),
  pembeli_id          uuid not null references public.users(id_user) on delete cascade,
  tgl_order           timestamptz not null default now(),
  total_harga         numeric(14,2) not null default 0,
  status_order        status_order_enum not null default 'menunggu_bayar',
  alamat_pengiriman   text not null,
  bukti_bayar         text,
  updated_at          timestamptz not null default now()
);

create index idx_order_pembeli on public."order"(pembeli_id);
create index idx_order_status on public."order"(status_order);

-- ---------------------------------------------------------------------
-- 6. TABEL order_item (detail produk per order, relasi many-to-many
--    antara order & produk)
-- ---------------------------------------------------------------------
create table public.order_item (
  id_order_item  uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public."order"(id_order) on delete cascade,
  product_id     uuid not null references public.produk(id_product),
  penjual_id     uuid not null references public.users(id_user),
  jumlah         integer not null check (jumlah > 0),
  harga_satuan   numeric(14,2) not null,
  subtotal       numeric(14,2) not null,
  status_item    status_order_enum not null default 'menunggu_bayar'
);

create index idx_orderitem_order on public.order_item(order_id);
create index idx_orderitem_produk on public.order_item(product_id);
create index idx_orderitem_penjual on public.order_item(penjual_id);

-- ---------------------------------------------------------------------
-- 7. TABEL keranjang (cart, pendukung agar cart tersimpan permanen)
-- ---------------------------------------------------------------------
create table public.keranjang (
  id_cart     uuid primary key default gen_random_uuid(),
  pembeli_id  uuid not null references public.users(id_user) on delete cascade,
  product_id  uuid not null references public.produk(id_product) on delete cascade,
  jumlah      integer not null default 1 check (jumlah > 0),
  created_at  timestamptz not null default now(),
  unique (pembeli_id, product_id)
);

-- ---------------------------------------------------------------------
-- 8. TRIGGER: auto-update kolom updated_at
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_produk_updated_at
before update on public.produk
for each row execute function public.set_updated_at();

create trigger trg_order_updated_at
before update on public."order"
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 9. TRIGGER: buat baris public.users otomatis saat ada sign up baru
--    di Supabase Auth (baca role & nama dari metadata saat signUp)
-- ---------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger as $$
begin
  insert into public.users (id_user, nama_user, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nama_user', split_part(new.email, '@', 1)),
    new.email,
    coalesce((new.raw_user_meta_data->>'role')::role_enum, 'pembeli')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

-- =====================================================================
-- 10. ROW LEVEL SECURITY (RLS)
-- =====================================================================
alter table public.users        enable row level security;
alter table public.produk       enable row level security;
alter table public.alamat       enable row level security;
alter table public."order"      enable row level security;
alter table public.order_item   enable row level security;
alter table public.keranjang    enable row level security;

-- USERS: semua orang boleh lihat profil dasar (nama toko dsb), tapi
-- hanya pemilik yang boleh update profilnya sendiri.
create policy "users_select_all" on public.users
  for select using (true);

create policy "users_update_own" on public.users
  for update using (auth.uid() = id_user);

-- PRODUK: semua orang (termasuk yang belum login) boleh lihat produk.
-- Hanya penjual pemilik yang boleh insert/update/delete produknya.
create policy "produk_select_all" on public.produk
  for select using (true);

create policy "produk_insert_owner" on public.produk
  for insert with check (auth.uid() = penjual_id);

create policy "produk_update_owner" on public.produk
  for update using (auth.uid() = penjual_id);

create policy "produk_delete_owner" on public.produk
  for delete using (auth.uid() = penjual_id);

-- ALAMAT: hanya pemilik alamat yang boleh lihat/ubah/hapus miliknya.
create policy "alamat_all_owner" on public.alamat
  for all using (auth.uid() = pembeli_id) with check (auth.uid() = pembeli_id);

-- ORDER: pembeli boleh lihat/insert order miliknya. Penjual yang salah
-- satu produknya ada di order tersebut juga boleh melihat (lewat join
-- ke order_item), dan boleh update status order.
create policy "order_select_buyer" on public."order"
  for select using (
    auth.uid() = pembeli_id
    or exists (
      select 1 from public.order_item oi
      where oi.order_id = "order".id_order and oi.penjual_id = auth.uid()
    )
  );

create policy "order_insert_buyer" on public."order"
  for insert with check (auth.uid() = pembeli_id);

create policy "order_update_buyer_or_seller" on public."order"
  for update using (
    auth.uid() = pembeli_id
    or exists (
      select 1 from public.order_item oi
      where oi.order_id = "order".id_order and oi.penjual_id = auth.uid()
    )
  );

-- ORDER_ITEM: bisa dilihat oleh pembeli terkait maupun penjual terkait.
create policy "orderitem_select" on public.order_item
  for select using (
    auth.uid() = penjual_id
    or exists (
      select 1 from public."order" o
      where o.id_order = order_item.order_id and o.pembeli_id = auth.uid()
    )
  );

create policy "orderitem_insert_buyer" on public.order_item
  for insert with check (
    exists (
      select 1 from public."order" o
      where o.id_order = order_item.order_id and o.pembeli_id = auth.uid()
    )
  );

create policy "orderitem_update_seller" on public.order_item
  for update using (auth.uid() = penjual_id);

-- KERANJANG: hanya pemilik keranjang yang boleh CRUD isi keranjangnya.
create policy "keranjang_all_owner" on public.keranjang
  for all using (auth.uid() = pembeli_id) with check (auth.uid() = pembeli_id);

-- =====================================================================
-- 11. STORAGE BUCKETS (gambar produk, foto profil, bukti pembayaran)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('produk-images', 'produk-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('bukti-bayar', 'bukti-bayar', false)
on conflict (id) do nothing;

-- Siapa saja boleh melihat gambar produk (bucket publik)
create policy "produk_images_public_read" on storage.objects
  for select using (bucket_id = 'produk-images');

-- Hanya user login yang boleh upload gambar produk
create policy "produk_images_auth_insert" on storage.objects
  for insert with check (bucket_id = 'produk-images' and auth.role() = 'authenticated');

-- Bukti bayar: hanya pemilik file (folder = user id) yang boleh upload & baca
create policy "bukti_bayar_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'bukti-bayar' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "bukti_bayar_owner_read" on storage.objects
  for select using (
    bucket_id = 'bukti-bayar' and auth.uid()::text = (storage.foldername(name))[1]
  );

-- =====================================================================
-- SELESAI. Lanjut ke supabase/seed.sql (opsional) untuk data contoh.
-- =====================================================================
