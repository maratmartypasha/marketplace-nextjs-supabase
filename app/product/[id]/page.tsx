"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatRupiah } from "@/lib/utils";
import type { Produk } from "@/lib/types";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useAuth();
  const [produk, setProduk] = useState<Produk | null>(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProduk() {
      setLoading(true);
      const { data } = await supabase
        .from("produk")
        .select("*, users:penjual_id ( id_user, nama_user )")
        .eq("id_product", params.id)
        .single();
      setProduk(data as unknown as Produk);
      setLoading(false);
    }
    if (params.id) loadProduk();
  }, [params.id]);

  async function addToCart(goToCart = false) {
    if (!profile) {
      router.push("/login");
      return;
    }
    if (!produk) return;

    // upsert: kalau produk sudah ada di keranjang, jumlahnya ditambah
    const { data: existing } = await supabase
      .from("keranjang")
      .select("id_cart, jumlah")
      .eq("pembeli_id", profile.id_user)
      .eq("product_id", produk.id_product)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("keranjang")
        .update({ jumlah: existing.jumlah + qty })
        .eq("id_cart", existing.id_cart);
    } else {
      await supabase.from("keranjang").insert({
        pembeli_id: profile.id_user,
        product_id: produk.id_product,
        jumlah: qty,
      });
    }

    if (goToCart) {
      router.push("/cart");
    } else {
      setMessage("Produk ditambahkan ke keranjang.");
      setTimeout(() => setMessage(""), 2500);
    }
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <p className="text-center py-20 text-gray-500">Memuat produk...</p>
      </>
    );
  }

  if (!produk) {
    return (
      <>
        <Navbar />
        <p className="text-center py-20 text-gray-500">Produk tidak ditemukan.</p>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-sm text-gray-500 mb-4">
          {produk.kategori ?? "Produk"} &gt; {produk.nama_product}
        </p>

        <div className="card p-6 grid md:grid-cols-2 gap-8">
          <div>
            <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
              {produk.gambar_product ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={produk.gambar_product} alt={produk.nama_product} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">Tidak ada gambar</div>
              )}
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold">{produk.nama_product}</h1>
            <span
              className={`inline-block mt-2 text-xs px-2 py-1 rounded ${
                produk.status_product === "tersedia" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
              }`}
            >
              {produk.status_product === "tersedia" ? "✓ Tersedia" : "Stok Habis"}
            </span>

            <p className="text-3xl font-bold text-brand-600 mt-4">{formatRupiah(produk.harga)}</p>

            <div className="my-5">
              <p className="text-sm font-medium mb-2">Jumlah</p>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 border rounded-lg"
                >
                  −
                </button>
                <span className="w-8 text-center">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(produk.stok, q + 1))}
                  className="w-9 h-9 border rounded-lg"
                >
                  +
                </button>
                <span className="text-sm text-gray-500 ml-2">Stok: {produk.stok}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => addToCart(false)}
                disabled={produk.status_product === "habis"}
                className="btn-outline flex-1"
              >
                🛒 Tambah ke Keranjang
              </button>
              <button
                onClick={() => addToCart(true)}
                disabled={produk.status_product === "habis"}
                className="btn-primary flex-1"
              >
                Beli Sekarang
              </button>
            </div>
            {message && <p className="text-sm text-emerald-600 mt-3">{message}</p>}

            <div className="flex items-center justify-between border rounded-lg p-4 mt-6">
              <div>
                <p className="font-medium">{produk.users?.nama_user ?? "Toko"}</p>
                <p className="text-xs text-gray-500">Penjual</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6 mt-6">
          <h2 className="text-lg font-bold border-b pb-2 mb-4">Deskripsi Produk</h2>
          <p className="text-gray-700 whitespace-pre-line">{produk.deskripsi || "Tidak ada deskripsi."}</p>
        </div>
      </div>
      <Footer />
    </>
  );
}
