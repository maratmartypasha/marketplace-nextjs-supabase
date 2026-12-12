"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatRupiah } from "@/lib/utils";
import type { Alamat, CartRow } from "@/lib/types";

const ONGKIR = 9000;
const BIAYA_LAYANAN = 1000;

export default function CheckoutPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();

  const [items, setItems] = useState<CartRow[]>([]);
  const [alamatList, setAlamatList] = useState<Alamat[]>([]);
  const [selectedAlamat, setSelectedAlamat] = useState<Alamat | null>(null);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({ nama_penerima: "", no_telepon: "", alamat_lengkap: "" });
  const [buktiFile, setBuktiFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && !profile) router.push("/login");
  }, [authLoading, profile, router]);

  useEffect(() => {
    async function load() {
      if (!profile) return;
      setLoading(true);

      const cartIds: string[] = JSON.parse(sessionStorage.getItem("checkout_cart_ids") ?? "[]");
      const { data: cartData } = await supabase
        .from("keranjang")
        .select("*, produk:product_id ( * )")
        .in("id_cart", cartIds.length ? cartIds : ["00000000-0000-0000-0000-000000000000"]);
      setItems((cartData as unknown as CartRow[]) ?? []);

      const { data: alamatData } = await supabase
        .from("alamat")
        .select("*")
        .eq("pembeli_id", profile.id_user)
        .order("is_utama", { ascending: false });
      setAlamatList(alamatData ?? []);
      setSelectedAlamat((alamatData ?? [])[0] ?? null);

      setLoading(false);
    }
    load();
  }, [profile]);

  const subtotal = items.reduce((sum, i) => sum + (i.produk?.harga ?? 0) * i.jumlah, 0);
  const total = subtotal > 0 ? subtotal + ONGKIR + BIAYA_LAYANAN : 0;

  async function saveNewAddress() {
    if (!profile) return;
    if (!newAddress.nama_penerima || !newAddress.no_telepon || !newAddress.alamat_lengkap) {
      setError("Lengkapi semua data alamat.");
      return;
    }
    const { data, error: insertError } = await supabase
      .from("alamat")
      .insert({ pembeli_id: profile.id_user, ...newAddress, is_utama: alamatList.length === 0 })
      .select()
      .single();

    if (insertError) {
      setError(insertError.message);
      return;
    }
    setAlamatList((prev) => [...prev, data as Alamat]);
    setSelectedAlamat(data as Alamat);
    setShowNewAddress(false);
    setNewAddress({ nama_penerima: "", no_telepon: "", alamat_lengkap: "" });
  }

  async function handleBuatPesanan() {
    setError("");
    if (!profile || !selectedAlamat) {
      setError("Pilih alamat pengiriman terlebih dahulu.");
      return;
    }
    if (items.length === 0) {
      setError("Tidak ada produk untuk di-checkout.");
      return;
    }

    setSubmitting(true);
    try {
      let buktiUrl: string | null = null;
      if (buktiFile) {
        const path = `${profile.id_user}/${Date.now()}-${buktiFile.name}`;
        const { error: uploadError } = await supabase.storage.from("bukti-bayar").upload(path, buktiFile);
        if (uploadError) throw uploadError;
        const { data: signed } = await supabase.storage.from("bukti-bayar").createSignedUrl(path, 60 * 60 * 24 * 30);
        buktiUrl = signed?.signedUrl ?? path;
      }

      const alamatText = `${selectedAlamat.nama_penerima} (${selectedAlamat.no_telepon}) - ${selectedAlamat.alamat_lengkap}`;

      const { data: order, error: orderError } = await supabase
        .from("order")
        .insert({
          pembeli_id: profile.id_user,
          total_harga: total,
          status_order: buktiUrl ? "menunggu_konfirmasi" : "menunggu_bayar",
          alamat_pengiriman: alamatText,
          bukti_bayar: buktiUrl,
        })
        .select()
        .single();
      if (orderError) throw orderError;

      const orderItemsPayload = items.map((i) => ({
        order_id: order.id_order,
        product_id: i.produk!.id_product,
        penjual_id: i.produk!.penjual_id,
        jumlah: i.jumlah,
        harga_satuan: i.produk!.harga,
        subtotal: i.produk!.harga * i.jumlah,
        status_item: order.status_order,
      }));
      const { error: itemsError } = await supabase.from("order_item").insert(orderItemsPayload);
      if (itemsError) throw itemsError;

      // Kosongkan item yang sudah di-checkout dari keranjang
      const cartIds = items.map((i) => i.id_cart);
      await supabase.from("keranjang").delete().in("id_cart", cartIds);
      sessionStorage.removeItem("checkout_cart_ids");

      router.push("/orders");
    } catch (err: any) {
      setError(err.message ?? "Gagal membuat pesanan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-center py-20 text-gray-500">Memuat checkout...</p>;

  return (
    <div className="min-h-screen bg-brand-50">
      <header className="bg-white border-b py-4 px-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-brand-600">MaratMart <span className="text-gray-400 font-normal text-base">| Checkout Aman</span></h1>
        <span>🔒</span>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8 grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="font-bold mb-4">📍 Alamat Pengiriman</h2>
            {selectedAlamat ? (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex justify-between">
                  <p className="font-medium">{selectedAlamat.nama_penerima} <span className="ml-2 text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded">Utama</span></p>
                </div>
                <p className="text-sm text-gray-600">{selectedAlamat.no_telepon}</p>
                <p className="text-sm text-gray-600">{selectedAlamat.alamat_lengkap}</p>
              </div>
            ) : (
              <p className="text-sm text-gray-500 mb-3">Anda belum memiliki alamat tersimpan.</p>
            )}

            {alamatList.length > 1 && (
              <select
                className="input-base mt-3"
                value={selectedAlamat?.id_alamat ?? ""}
                onChange={(e) => setSelectedAlamat(alamatList.find((a) => a.id_alamat === e.target.value) ?? null)}
              >
                {alamatList.map((a) => (
                  <option key={a.id_alamat} value={a.id_alamat}>{a.nama_penerima} - {a.alamat_lengkap.slice(0, 30)}...</option>
                ))}
              </select>
            )}

            {!showNewAddress ? (
              <button onClick={() => setShowNewAddress(true)} className="w-full mt-3 border-2 border-dashed rounded-lg py-3 text-sm text-gray-500">
                + Tambah alamat baru
              </button>
            ) : (
              <div className="mt-4 space-y-3 border-t pt-4">
                <input placeholder="Nama penerima" className="input-base" value={newAddress.nama_penerima} onChange={(e) => setNewAddress({ ...newAddress, nama_penerima: e.target.value })} />
                <input placeholder="No. telepon" className="input-base" value={newAddress.no_telepon} onChange={(e) => setNewAddress({ ...newAddress, no_telepon: e.target.value })} />
                <textarea placeholder="Alamat lengkap" className="input-base" rows={3} value={newAddress.alamat_lengkap} onChange={(e) => setNewAddress({ ...newAddress, alamat_lengkap: e.target.value })} />
                <div className="flex gap-2">
                  <button onClick={saveNewAddress} className="btn-primary flex-1">Simpan Alamat</button>
                  <button onClick={() => setShowNewAddress(false)} className="btn-outline flex-1">Batal</button>
                </div>
              </div>
            )}
          </div>

          <div className="card p-6">
            <h2 className="font-bold mb-4">💳 Metode Pembayaran & Bukti</h2>
            <p className="text-sm text-gray-600 mb-2">Transfer ke Rekening Bersama:</p>
            <div className="bg-gray-100 rounded-lg p-3 mb-4 flex items-center justify-between">
              <div>
                <p className="font-bold">BCA - 1234567890</p>
                <p className="text-sm text-gray-500">a.n PT MarketPlace Sederhana</p>
              </div>
            </div>

            <label className="border-2 border-dashed rounded-lg py-8 flex flex-col items-center justify-center text-center cursor-pointer text-gray-500">
              <span className="text-3xl mb-2">☁️</span>
              <span className="font-medium text-gray-700">{buktiFile ? buktiFile.name : "Upload Bukti Bayar"}</span>
              <span className="text-xs mt-1">Drag & drop file atau klik untuk memilih</span>
              <span className="text-xs text-gray-400 mt-1">Format: JPG, PNG, PDF (Max 5MB)</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                className="hidden"
                onChange={(e) => setBuktiFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        <div className="card p-6 h-fit sticky top-6">
          <h2 className="font-bold mb-4">Ringkasan Pesanan</h2>
          <div className="space-y-3 mb-4">
            {items.map((i) => (
              <div key={i.id_cart} className="flex justify-between text-sm">
                <div>
                  <p className="font-medium">{i.produk?.nama_product}</p>
                  <p className="text-gray-500">{i.jumlah} x {formatRupiah(i.produk?.harga ?? 0)}</p>
                </div>
                <p>{formatRupiah((i.produk?.harga ?? 0) * i.jumlah)}</p>
              </div>
            ))}
          </div>
          <hr className="mb-3" />
          <div className="text-sm space-y-1 mb-3">
            <div className="flex justify-between"><span>Subtotal Produk</span><span>{formatRupiah(subtotal)}</span></div>
            <div className="flex justify-between"><span>Biaya Pengiriman</span><span>{formatRupiah(ONGKIR)}</span></div>
            <div className="flex justify-between"><span>Biaya Layanan</span><span>{formatRupiah(BIAYA_LAYANAN)}</span></div>
          </div>
          <hr className="mb-3" />
          <div className="flex justify-between font-bold text-lg mb-4">
            <span>Total Harga</span>
            <span className="text-brand-600">{formatRupiah(total)}</span>
          </div>

          {error && <p className="text-sm text-red-500 mb-3">{error}</p>}

          <button onClick={handleBuatPesanan} disabled={submitting} className="btn-primary w-full">
            {submitting ? "Memproses..." : "✓ Buat Pesanan"}
          </button>
          <p className="text-xs text-gray-500 text-center mt-3">🛡 Pembayaran dijamin aman oleh MaratMart</p>
        </div>
      </div>
    </div>
  );
}
