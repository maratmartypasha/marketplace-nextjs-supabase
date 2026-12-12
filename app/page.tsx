"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { supabase } from "@/lib/supabase/client";
import type { Produk } from "@/lib/types";

const KATEGORI = [
  { label: "Elektronik", icon: "💻" },
  { label: "Fashion", icon: "👕" },
  { label: "Hobi", icon: "🎮" },
  { label: "Rumah Tangga", icon: "🛋️" },
  { label: "Makanan", icon: "🍔" },
  { label: "Kesehatan", icon: "➕" },
  { label: "Ibu & Anak", icon: "🧸" },
  { label: "Lainnya", icon: "🔲" },
];

export default function LandingPage() {
  return (
    <Suspense fallback={<p className="text-center py-20 text-gray-500">Memuat...</p>}>
      <LandingPageContent />
    </Suspense>
  );
}

function LandingPageContent() {
  const [produkList, setProdukList] = useState<Produk[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeKategori = searchParams.get("kategori");
  const q = searchParams.get("q");

  useEffect(() => {
    async function loadProduk() {
      setLoading(true);
      let query = supabase
        .from("produk")
        .select("*, users:penjual_id ( id_user, nama_user )")
        .order("created_at", { ascending: false })
        .limit(24);

      if (activeKategori) query = query.eq("kategori", activeKategori);
      if (q) query = query.ilike("nama_product", `%${q}%`);

      const { data, error } = await query;
      if (!error && data) setProdukList(data as unknown as Produk[]);
      setLoading(false);
    }
    loadProduk();
  }, [activeKategori, q]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(search ? `/?q=${encodeURIComponent(search)}` : "/");
  }

  return (
    <>
      <Navbar />

      <section className="bg-brand-50 py-16 text-center px-4">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3">
          Belanja Mudah di MaratMart
        </h1>
        <p className="text-gray-600 max-w-xl mx-auto mb-8">
          Temukan ribuan produk kebutuhan harian Anda dengan harga terbaik dari seller terpercaya.
        </p>
        <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Mau belanja apa hari ini?"
            className="input-base bg-white"
          />
          <button type="submit" className="btn-primary whitespace-nowrap">Cari</button>
        </form>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-10">
        <h2 className="text-xl font-bold mb-4">Kategori Pilihan</h2>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
          {KATEGORI.map((k) => (
            <button
              key={k.label}
              onClick={() => router.push(`/?kategori=${encodeURIComponent(k.label)}`)}
              className={`card flex flex-col items-center justify-center py-4 text-xs font-medium gap-2 ${
                activeKategori === k.label ? "border-brand-500 bg-brand-50" : ""
              }`}
            >
              <span className="text-xl">{k.icon}</span>
              {k.label}
            </button>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">
            {activeKategori ? `Kategori: ${activeKategori}` : q ? `Hasil untuk "${q}"` : "Produk Terbaru"}
          </h2>
          {(activeKategori || q) && (
            <button onClick={() => router.push("/")} className="text-sm text-brand-600">
              Reset filter
            </button>
          )}
        </div>

        {loading ? (
          <p className="text-gray-500">Memuat produk...</p>
        ) : produkList.length === 0 ? (
          <p className="text-gray-500">Belum ada produk untuk ditampilkan.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {produkList.map((p) => (
              <ProductCard key={p.id_product} produk={p} />
            ))}
          </div>
        )}
      </section>

      <Footer />
    </>
  );
}
