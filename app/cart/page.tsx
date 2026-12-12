"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatRupiah } from "@/lib/utils";
import type { CartRow } from "@/lib/types";

export default function CartPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<CartRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !profile) router.push("/login");
  }, [authLoading, profile, router]);

  async function loadCart() {
    if (!profile) return;
    setLoading(true);
    const { data } = await supabase
      .from("keranjang")
      .select("*, produk:product_id ( * )")
      .eq("pembeli_id", profile.id_user)
      .order("created_at", { ascending: false });
    const rows = (data as unknown as CartRow[]) ?? [];
    setItems(rows);
    setSelected(new Set(rows.map((r) => r.id_cart)));
    setLoading(false);
  }

  useEffect(() => {
    if (profile) loadCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  async function updateQty(cartId: string, jumlah: number) {
    if (jumlah < 1) return;
    await supabase.from("keranjang").update({ jumlah }).eq("id_cart", cartId);
    setItems((prev) => prev.map((it) => (it.id_cart === cartId ? { ...it, jumlah } : it)));
  }

  async function removeItem(cartId: string) {
    await supabase.from("keranjang").delete().eq("id_cart", cartId);
    setItems((prev) => prev.filter((it) => it.id_cart !== cartId));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(cartId);
      return next;
    });
  }

  function toggleSelect(cartId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(cartId) ? next.delete(cartId) : next.add(cartId);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelected((prev) => (prev.size === items.length ? new Set() : new Set(items.map((i) => i.id_cart))));
  }

  const selectedItems = items.filter((i) => selected.has(i.id_cart));
  const totalHarga = selectedItems.reduce((sum, i) => sum + (i.produk?.harga ?? 0) * i.jumlah, 0);

  // Kelompokkan item terpilih berdasarkan toko (penjual) untuk tampilan
  const groupedByToko = selectedItems.reduce<Record<string, CartRow[]>>((acc, item) => {
    const key = item.produk?.penjual_id ?? "unknown";
    acc[key] = acc[key] ? [...acc[key], item] : [item];
    return acc;
  }, {});

  function goToCheckout() {
    if (selectedItems.length === 0) return;
    sessionStorage.setItem("checkout_cart_ids", JSON.stringify(Array.from(selected)));
    router.push("/checkout");
  }

  if (loading) return <p className="text-center py-20 text-gray-500">Memuat keranjang...</p>;

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Keranjang Belanja</h1>

        {items.length === 0 ? (
          <p className="text-gray-500">Keranjang Anda masih kosong. <a className="text-brand-600" href="/">Belanja sekarang</a></p>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="card p-4 flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={selected.size === items.length}
                    onChange={toggleSelectAll}
                    className="w-4 h-4"
                  />
                  Pilih Semua ({items.length})
                </label>
              </div>

              {Object.entries(groupedByToko).length === 0 &&
                items.map((item) => (
                  <CartItemRow
                    key={item.id_cart}
                    item={item}
                    checked={selected.has(item.id_cart)}
                    onToggle={() => toggleSelect(item.id_cart)}
                    onQty={(q) => updateQty(item.id_cart, q)}
                    onRemove={() => removeItem(item.id_cart)}
                  />
                ))}

              {items.map((item) => (
                <CartItemRow
                  key={item.id_cart}
                  item={item}
                  checked={selected.has(item.id_cart)}
                  onToggle={() => toggleSelect(item.id_cart)}
                  onQty={(q) => updateQty(item.id_cart, q)}
                  onRemove={() => removeItem(item.id_cart)}
                />
              ))}
            </div>

            <div className="card p-5 h-fit sticky top-6">
              <h2 className="font-bold text-lg mb-4">Ringkasan Belanja</h2>
              <div className="flex justify-between text-sm mb-2">
                <span>Total Harga ({selectedItems.length} Barang)</span>
                <span>{formatRupiah(totalHarga)}</span>
              </div>
              <hr className="my-3" />
              <div className="flex justify-between font-bold text-lg mb-4">
                <span>Total Tagihan</span>
                <span className="text-brand-600">{formatRupiah(totalHarga)}</span>
              </div>
              <button onClick={goToCheckout} disabled={selectedItems.length === 0} className="btn-primary w-full">
                Beli ({selectedItems.length})
              </button>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}

function CartItemRow({
  item,
  checked,
  onToggle,
  onQty,
  onRemove,
}: {
  item: CartRow;
  checked: boolean;
  onToggle: () => void;
  onQty: (q: number) => void;
  onRemove: () => void;
}) {
  const produk = item.produk;
  return (
    <div className="card p-4 flex items-center gap-4">
      <input type="checkbox" checked={checked} onChange={onToggle} className="w-4 h-4" />
      <div className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden shrink-0">
        {produk?.gambar_product && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={produk.gambar_product} alt={produk.nama_product} className="w-full h-full object-cover" />
        )}
      </div>
      <div className="flex-1">
        <p className="font-medium">{produk?.nama_product}</p>
        <p className="text-brand-600 font-bold mt-1">{formatRupiah(produk?.harga ?? 0)}</p>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => onQty(item.jumlah - 1)} className="w-8 h-8 border rounded">−</button>
        <span className="w-6 text-center">{item.jumlah}</span>
        <button onClick={() => onQty(item.jumlah + 1)} className="w-8 h-8 border rounded">+</button>
      </div>
      <button onClick={onRemove} className="text-gray-400 hover:text-red-500 text-lg">🗑</button>
    </div>
  );
}
