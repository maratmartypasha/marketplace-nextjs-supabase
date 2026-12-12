// lib/supabase/client.ts
//
// Satu-satunya tempat kita membuat koneksi ke Supabase.
// Semua file page/component lain tinggal `import { supabase } from "@/lib/supabase/client"`.
//
// NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY diambil dari
// file .env.local (lihat .env.local.example / README.md).

import { createClient } from "@supabase/supabase-js";

// Catatan: kita sengaja TIDAK memasang generic <Database> yang ketat di
// createClient supaya query supabase-js (termasuk hasil .select() dengan
// join/alias) tetap fleksibel. Tipe tabel manual tetap tersedia di
// lib/types.ts untuk dipakai sebagai anotasi di komponen (lihat contoh
// pemakaian `as unknown as Produk[]` di berbagai halaman).

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // Pesan error yang jelas kalau lupa mengisi .env.local
  console.warn(
    "[Supabase] NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum diatur. " +
      "Copy .env.local.example menjadi .env.local lalu isi dengan kredensial project Supabase Anda."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
