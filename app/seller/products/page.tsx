"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SellerSidebar from "@/components/SellerSidebar";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatRupiah } from "@/lib/utils";
import type { Produk } from "@/lib/types";

const PAGE_SIZE = 10;

export default function SellerProductsPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [produkList, setProdukList] = useState<Produk[]>([]);
  const [search, setSearch] = useState("");
  const [kategori, setKategori] = useState("Semua Kategori");
  const [status, setStatus] = useState("Semua");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!profile || profile.role !== "penjual")) router.push("/login");
  }, [authLoading, profile, router]);

  async function loadProduk() {
    if (!profile) return;
    setLoading(true);
    let query = supabase
      .from("produk")
      .select("*", { count: "exact" })
      .eq("penjual_id", profile.id_user)
      .order("created_at", { ascending: false })
      .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

    if (search) query = query.ilike("nama_product", `%${search}%`);
    if (kategori !== "Semua Kategori") query = query.eq("kategori", kategori);
    if (status !== "Semua") query = query.eq("status_product", status);

    const { data, count } = await query;
    setProdukList((data as Produk[]) ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }

  useEffect(() => {
    loadProduk();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, page, search, kategori, status]);

  async function hapusProduk(id: string) {
    if (!confirm("Hapus produk ini?")) return;
    await supabase.from("produk").delete().eq("id_product", id);
    loadProduk();
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex min-h-screen">
      <SellerSidebar />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold">Produk Saya</h1>
            <p className="text-gray-500 text-sm">Kelola daftar produk, stok, dan harga toko Anda.</p>
          </div>
          <Link href="/seller/products/new" className="btn-primary">+ Tambah Produk</Link>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <input
            placeholder="Cari nama produk..."
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            className="input-base flex-1"
          />
          <select value={kategori} onChange={(e) => { setPage(1); setKategori(e.target.value); }} className="input-base sm:w-48">
            <option>Semua Kategori</option>
            <option>Elektronik</option>
            <option>Fashion</option>
            <option>Hobi</option>
            <option>Rumah Tangga</option>
            <option>Makanan</option>
            <option>Kesehatan</option>
            <option>Ibu & Anak</option>
            <option>Lainnya</option>
          </select>
          <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="input-base sm:w-48">
            <option value="Semua">Status: Semua</option>
            <option value="tersedia">Tersedia</option>
            <option value="habis">Habis</option>
          </select>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="p-3">Info Produk</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Harga</th>
                <th className="p-3">Stok</th>
                <th className="p-3">Status</th>
                <th className="p-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center text-gray-500">Memuat...</td></tr>
              ) : produkList.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-gray-500">Belum ada produk.</td></tr>
              ) : (
                produkList.map((p) => (
                  <tr key={p.id_product} className="border-t">
                    <td className="p-3 flex items-center gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden shrink-0">
                        {p.gambar_product && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.gambar_product} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <span className="font-medium">{p.nama_product}</span>
                    </td>
                    <td className="p-3">{p.kategori}</td>
                    <td className="p-3 text-brand-600 font-medium">{formatRupiah(p.harga)}</td>
                    <td className={`p-3 ${p.stok === 0 ? "text-red-500" : ""}`}>{p.stok}</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${p.status_product === "tersedia" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                        {p.status_product === "tersedia" ? "Aktif" : "Stok Habis"}
                      </span>
                    </td>
                    <td className="p-3 space-x-2 whitespace-nowrap">
                      <Link href={`/seller/products/new?id=${p.id_product}`} className="text-brand-600">Edit</Link>
                      <button onClick={() => hapusProduk(p.id_product)} className="text-red-500">Hapus</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between p-3 border-t text-sm text-gray-500">
            <span>Menampilkan {produkList.length ? (page - 1) * PAGE_SIZE + 1 : 0}-{(page - 1) * PAGE_SIZE + produkList.length} dari {total} produk</span>
            <div className="flex gap-1">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="w-8 h-8 border rounded disabled:opacity-40">‹</button>
              <span className="w-8 h-8 flex items-center justify-center bg-brand-500 text-white rounded">{page}</span>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="w-8 h-8 border rounded disabled:opacity-40">›</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
