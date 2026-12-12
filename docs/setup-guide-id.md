# MaratMart: Panduan Setup dan Cara Kerja Kode (Bahasa Indonesia)

Aplikasi web marketplace sederhana (Next.js + TypeScript + Supabase) sesuai
rancangan pada tugas praktik demonstrasi Junior Web Programmer: pembeli bisa
mendaftar, login, melihat katalog, menambah ke keranjang, checkout, dan
melihat status pesanan; penjual bisa mengelola produk dan memproses order
masuk.

---

## 1. Struktur Folder

```
maratmart-marketplace-nextjs-supabase/
├── app/                          # Setiap folder = 1 halaman (Next.js App Router)
│   ├── page.tsx                  # Landing Page ("/")
│   ├── layout.tsx                # Layout utama (head, font, background)
│   ├── globals.css               # Style global + kelas Tailwind kustom
│   ├── login/page.tsx            # Halaman Login
│   ├── register/page.tsx         # Formulir Pendaftaran (pembeli/penjual)
│   ├── product/[id]/page.tsx     # Halaman Detail Produk
│   ├── cart/page.tsx             # Halaman Keranjang
│   ├── checkout/page.tsx         # Halaman Order/Checkout
│   ├── orders/page.tsx           # "Pesanan Saya" (riwayat order pembeli)
│   └── seller/
│       ├── products/page.tsx     # Manajemen Produk (Seller)
│       ├── products/new/page.tsx # Form Tambah/Edit Produk
│       └── orders/page.tsx       # Manajemen Order (Seller)
│
├── components/                   # Komponen yang dipakai berulang
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── ProductCard.tsx
│   └── SellerSidebar.tsx
│
├── lib/
│   ├── supabase/client.ts        # Koneksi ke Supabase (SATU-SATUNYA tempat)
│   ├── types.ts                  # Tipe TypeScript sesuai skema database
│   ├── utils.ts                  # formatRupiah, formatTanggal, label status
│   └── useAuth.ts                # Hook untuk mengetahui user yang login
│
├── supabase/
│   ├── schema.sql                # ⭐ Jalankan ini di Supabase SQL Editor
│   └── seed.sql                  # Contoh data (opsional)
│
├── .env.local.example            # Contoh isi environment variable
├── package.json
└── README.md                     # File ini
```

**Prinsip "per halaman dipisah"**: setiap route punya file `page.tsx` sendiri
di dalam `app/`, sehingga tiap halaman mockup (Landing, Login, Register,
Detail Produk, Keranjang, Checkout, Manajemen Produk, Manajemen Order) = 1
file yang berdiri sendiri, gampang dicari dan diedit.

---

## 2. Setup Database Supabase

### Langkah 1 — Buat Project Supabase
1. Buka https://supabase.com → **Sign in** / **Sign up**.
2. Klik **New Project**, isi nama project (mis. `marketplace-sederhana`),
   pilih region terdekat (mis. Singapore), buat password database, klik
   **Create new project**. Tunggu ± 1-2 menit sampai project siap.

### Langkah 2 — Jalankan Schema SQL
1. Di dashboard project, buka menu **SQL Editor** (ikon `</>`) di sidebar
   kiri → **New query**.
2. Buka file `supabase/schema.sql` di project ini, **copy semua isinya**,
   paste ke SQL Editor.
3. Klik **Run** (atau `Ctrl+Enter`). Tunggu sampai muncul "Success. No rows
   returned".
4. Ini akan otomatis membuat:
   - Semua **enum** (role, status_user, status_product, status_order)
   - Tabel `users`, `produk`, `alamat`, `order`, `order_item`, `keranjang`
   - **Trigger** yang otomatis mengisi tabel `users` setiap ada pendaftaran baru
   - **Row Level Security (RLS)** supaya user hanya bisa mengubah datanya sendiri
   - **Storage bucket** `produk-images` (publik) dan `bukti-bayar` (privat)

> Catatan penting soal kolom `password` pada tabel `users`: Supabase Auth
> (`auth.users`) sudah menangani penyimpanan password secara ter-hash dan
> aman. Kita **tidak** menyimpan ulang password di tabel `users` milik kita
> demi keamanan — ini praktik standar, bukan kolom yang hilang.

### Langkah 3 — Ambil Kredensial API
1. Di sidebar, buka **Project Settings** (ikon gerigi) → **API**.
2. Copy nilai **Project URL** dan **anon public key**.

### Langkah 4 — Hubungkan ke Aplikasi
1. Di root folder project, copy `.env.local.example` menjadi `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```
2. Buka `.env.local`, isi dengan nilai dari Langkah 3:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=isi-anon-key-anda
   ```
3. Simpan file. Selesai — semua kode di `lib/supabase/client.ts` otomatis
   membaca dua variabel ini.

### (Opsional) Data Contoh
Lihat `supabase/seed.sql` untuk contoh insert produk. Anda perlu daftar
akun penjual dulu lewat halaman `/register`, lalu ambil `id_user`-nya di
**Table Editor → users** untuk dipakai di seed data.

---

## 3. Menjalankan Aplikasi di Komputer

Pastikan **Node.js versi 18 atau lebih baru** sudah terpasang.

```bash
# 1. Masuk ke folder project
cd maratmart-marketplace-nextjs-supabase

# 2. Install semua dependency
npm install

# 3. Jalankan development server
npm run dev
```

Buka `http://localhost:3000` di browser. Setiap perubahan kode akan
otomatis ter-refresh (hot reload).

Untuk build versi produksi:
```bash
npm run build
npm run start
```

---

## 4. Alur Kerja Aplikasi (Cara Kode Bekerja)

### a. Autentikasi (Login/Register)
- `app/register/page.tsx` memanggil `supabase.auth.signUp()` dengan
  `options.data` berisi `nama_user` dan `role` ("pembeli"/"penjual").
- Trigger database `handle_new_auth_user` (di `schema.sql`) otomatis
  membaca metadata ini dan membuat baris baru di tabel `public.users`.
- `app/login/page.tsx` memanggil `supabase.auth.signInWithPassword()`,
  lalu mengecek `role` user untuk mengarahkan ke `/` (pembeli) atau
  `/seller/products` (penjual).
- `lib/useAuth.ts` adalah hook yang dipakai di banyak halaman untuk tahu
  "siapa yang sedang login", dengan mendengarkan
  `supabase.auth.onAuthStateChange`.

### b. Katalog & Detail Produk
- `app/page.tsx` mengambil data dari tabel `produk` (join ke `users` untuk
  nama toko), dengan filter kategori/pencarian lewat query string URL
  (`?kategori=...` atau `?q=...`).
- `app/product/[id]/page.tsx` mengambil satu produk berdasarkan `id_product`
  dari URL dinamis (`[id]`), lalu tombol "Tambah ke Keranjang" melakukan
  `insert`/`update` ke tabel `keranjang`.

### c. Keranjang & Checkout
- `app/cart/page.tsx` menampilkan isi tabel `keranjang` milik user yang
  login (RLS otomatis membatasi hanya baris miliknya).
- Saat klik "Beli", ID item terpilih disimpan sementara di
  `sessionStorage` lalu diarahkan ke `/checkout`.
- `app/checkout/page.tsx`:
  1. Membaca alamat dari tabel `alamat` (atau membuat baru).
  2. Meng-upload file bukti bayar ke Storage bucket `bukti-bayar`.
  3. Insert 1 baris ke tabel `order`, lalu insert banyak baris ke
     `order_item` (satu per produk), sesuai jumlah barang di keranjang.
  4. Menghapus item yang sudah checkout dari tabel `keranjang`.

### d. Manajemen Produk & Order (Penjual)
- `app/seller/products/page.tsx` menampilkan produk milik penjual yang
  login, dengan pencarian, filter kategori/status, dan pagination
  (`.range()` di supabase-js).
- `app/seller/products/new/page.tsx` dipakai untuk **tambah** (tanpa query
  `?id=`) maupun **edit** (`?id=UUID`) produk, termasuk upload gambar ke
  bucket `produk-images`.
- `app/seller/orders/page.tsx` menampilkan `order_item` milik penjual
  (bukan seluruh `order`, karena satu order bisa berisi produk dari
  beberapa toko), dengan tab status dan tombol aksi
  (Konfirmasi → Kirim → Tandai Selesai) yang meng-update
  `status_item` dan `status_order`.

---

## 5. Keamanan (Row Level Security)

Semua tabel mengaktifkan RLS. Aturan utamanya:
- Siapa pun (termasuk yang belum login) boleh **membaca** tabel `produk`
  dan `users` (supaya katalog & landing page bisa tampil publik).
- Hanya pemilik baris (`auth.uid()`) yang boleh **insert/update/delete**
  data `produk`, `alamat`, `keranjang` miliknya sendiri.
- Tabel `order` dan `order_item` bisa dibaca oleh pembeli pemilik order
  **atau** penjual yang produknya ada di order tersebut.

Aturan lengkap ada di bagian bawah `supabase/schema.sql` (bagian
`ROW LEVEL SECURITY`).

---

## 6. Menghasilkan Ulang Tipe TypeScript dari Database (Opsional)

Jika struktur tabel berubah, Anda bisa generate ulang tipe otomatis
dengan Supabase CLI (lebih presisi daripada `lib/types.ts` manual):

```bash
npm install -g supabase
supabase login
supabase gen types typescript --project-id <project-id-anda> > lib/database.types.ts
```

`<project-id-anda>` bisa dilihat di URL dashboard project
(`https://supabase.com/dashboard/project/<project-id>`).

---

## 7. Troubleshooting

| Masalah | Penyebab & Solusi |
|---|---|
| Halaman blank / error "Supabase URL is required" | `.env.local` belum dibuat/diisi. Cek langkah 2.4. Restart `npm run dev` setelah mengubah `.env.local`. |
| Setelah register, tabel `users` kosong | Trigger `on_auth_user_created` belum ter-install. Jalankan ulang `schema.sql`. |
| Upload gambar/bukti bayar gagal | Pastikan bucket `produk-images` & `bukti-bayar` sudah otomatis dibuat (bagian akhir `schema.sql`). Cek di menu **Storage**. |
| Data tidak muncul padahal sudah insert lewat SQL Editor | RLS memblokir baris yang `penjual_id`/`pembeli_id`-nya tidak sama dengan `auth.uid()` user yang login. Insert data lewat aplikasi (form), bukan langsung SQL, kecuali Anda tahu `id_user` yang tepat. |
| Email verifikasi tidak masuk saat register | Secara default Supabase mewajibkan verifikasi email. Bisa dimatikan sementara di **Authentication → Providers → Email → Confirm email = OFF** untuk keperluan testing/demo. |

---

Selamat mengerjakan! 🚀
