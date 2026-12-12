// lib/types.ts
//
// Definisi tipe TypeScript yang merepresentasikan struktur tabel di
// Supabase (harus selalu sinkron dengan supabase/schema.sql).
// Ini membantu autocomplete & mencegah salah ketik nama kolom.

export type RoleEnum = "pembeli" | "penjual";
export type StatusUserEnum = "aktif" | "tidak_aktif";
export type StatusProductEnum = "tersedia" | "habis";
export type StatusOrderEnum =
  | "menunggu_bayar"
  | "menunggu_konfirmasi"
  | "diproses"
  | "dikirim"
  | "selesai"
  | "dibatalkan";

export interface UserProfile {
  id_user: string;
  nama_user: string;
  email: string;
  role: RoleEnum;
  tgl_daftar: string;
  foto_profil: string | null;
  status_user: StatusUserEnum;
}

export interface Produk {
  id_product: string;
  penjual_id: string;
  nama_product: string;
  deskripsi: string | null;
  harga: number;
  stok: number;
  kategori: string | null;
  gambar_product: string | null;
  status_product: StatusProductEnum;
  created_at: string;
  updated_at: string;
  // relasi opsional yang di-join saat query
  users?: Pick<UserProfile, "id_user" | "nama_user">;
}

export interface Alamat {
  id_alamat: string;
  pembeli_id: string;
  nama_penerima: string;
  no_telepon: string;
  alamat_lengkap: string;
  is_utama: boolean;
  created_at: string;
}

export interface OrderRow {
  id_order: string;
  pembeli_id: string;
  tgl_order: string;
  total_harga: number;
  status_order: StatusOrderEnum;
  alamat_pengiriman: string;
  bukti_bayar: string | null;
  updated_at: string;
}

export interface OrderItem {
  id_order_item: string;
  order_id: string;
  product_id: string;
  penjual_id: string;
  jumlah: number;
  harga_satuan: number;
  subtotal: number;
  status_item: StatusOrderEnum;
  produk?: Produk;
}

export interface CartRow {
  id_cart: string;
  pembeli_id: string;
  product_id: string;
  jumlah: number;
  created_at: string;
  produk?: Produk;
}

// Tipe generik "Database" minimal, dipakai oleh createClient<Database>
// supaya query supabase-js punya sedikit type-safety. Boleh diperluas
// dengan `supabase gen types typescript` (lihat README).
export interface Database {
  public: {
    Tables: {
      users: { Row: UserProfile; Insert: Partial<UserProfile>; Update: Partial<UserProfile> };
      produk: { Row: Produk; Insert: Partial<Produk>; Update: Partial<Produk> };
      alamat: { Row: Alamat; Insert: Partial<Alamat>; Update: Partial<Alamat> };
      order: { Row: OrderRow; Insert: Partial<OrderRow>; Update: Partial<OrderRow> };
      order_item: { Row: OrderItem; Insert: Partial<OrderItem>; Update: Partial<OrderItem> };
      keranjang: { Row: CartRow; Insert: Partial<CartRow>; Update: Partial<CartRow> };
    };
  };
}
