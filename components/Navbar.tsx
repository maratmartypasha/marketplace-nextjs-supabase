"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { supabase } from "@/lib/supabase/client";

export default function Navbar() {
  const { profile, signOut } = useAuth();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    async function loadCartCount() {
      if (!profile) {
        setCartCount(0);
        return;
      }
      const { count } = await supabase
        .from("keranjang")
        .select("id_cart", { count: "exact", head: true })
        .eq("pembeli_id", profile.id_user);
      setCartCount(count ?? 0);
    }
    loadCartCount();
  }, [profile]);

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-6">
        <Link href="/" className="text-xl font-bold text-brand-600 whitespace-nowrap">
          🛍️ MaratMart
        </Link>

        <form action="/" className="flex-1 hidden sm:block">
          <input
            name="q"
            placeholder="Cari produk..."
            className="input-base bg-brand-50"
          />
        </form>

        <nav className="flex items-center gap-5 text-sm font-medium ml-auto">
          {profile?.role === "penjual" ? (
            <>
              <Link href="/seller/products" className="hover:text-brand-600">Produk</Link>
              <Link href="/seller/orders" className="hover:text-brand-600">Pesanan</Link>
            </>
          ) : (
            <>
              <Link href="/" className="hover:text-brand-600">Beranda</Link>
              {profile && <Link href="/orders" className="hover:text-brand-600">Pesanan Saya</Link>}
            </>
          )}

          {profile?.role !== "penjual" && (
            <Link href="/cart" className="relative hover:text-brand-600">
              🛒 {cartCount > 0 && (
                <span className="absolute -top-2 -right-3 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {profile ? (
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs font-bold">
                {profile.nama_user?.[0]?.toUpperCase() ?? "U"}
              </span>
              <span>{profile.nama_user}</span>
              <button onClick={signOut} className="text-gray-500 hover:text-red-500">Logout</button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="hover:text-brand-600">Login</Link>
              <Link href="/register" className="btn-primary !py-2">Register</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
