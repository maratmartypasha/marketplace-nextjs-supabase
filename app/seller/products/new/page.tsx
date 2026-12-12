"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import SellerSidebar from "@/components/SellerSidebar";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";

const KATEGORI_OPTIONS = ["Elektronik", "Fashion", "Hobi", "Rumah Tangga", "Makanan", "Kesehatan", "Ibu & Anak", "Lainnya"];

export default function ProductFormPage() {
  return (
    <Suspense fallback={<p className="text-center py-20 text-gray-500">Memuat...</p>}>
      <ProductFormContent />
    </Suspense>
  );
}

function ProductFormContent() {
  const { profile } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [form, setForm] = useState({
    nama_product: "",
    deskripsi: "",
    harga: "",
    stok: "",
    kategori: KATEGORI_OPTIONS[0],
    status_product: "tersedia" as "tersedia" | "habis",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadExisting() {
      if (!editId) return;
      const { data } = await supabase.from("produk").select("*").eq("id_product", editId).single();
      if (data) {
        setForm({
          nama_product: data.nama_product,
          deskripsi: data.deskripsi ?? "",
          harga: String(data.harga),
          stok: String(data.stok),
          kategori: data.kategori ?? KATEGORI_OPTIONS[0],
          status_product: data.status_product,
        });
        setExistingImageUrl(data.gambar_product);
      }
    }
    loadExisting();
  }, [editId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setError("");

    if (!form.nama_product || !form.harga) {
      setError("Nama produk dan harga wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      let gambarUrl = existingImageUrl;
      if (imageFile) {
        const path = `${profile.id_user}/${Date.now()}-${imageFile.name}`;
        const { error: uploadError } = await supabase.storage.from("produk-images").upload(path, imageFile);
        if (uploadError) throw uploadError;
        const { data: publicUrl } = supabase.storage.from("produk-images").getPublicUrl(path);
        gambarUrl = publicUrl.publicUrl;
      }

      const payload = {
        penjual_id: profile.id_user,
        nama_product: form.nama_product,
        deskripsi: form.deskripsi,
        harga: Number(form.harga),
        stok: Number(form.stok || 0),
        kategori: form.kategori,
        status_product: Number(form.stok || 0) === 0 ? "habis" : form.status_product,
        gambar_product: gambarUrl,
      };

      if (editId) {
        const { error: updateError } = await supabase.from("produk").update(payload).eq("id_product", editId);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from("produk").insert(payload);
        if (insertError) throw insertError;
      }

      router.push("/seller/products");
    } catch (err: any) {
      setError(err.message ?? "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      <SellerSidebar />
      <main className="flex-1 p-6 md:p-8 max-w-2xl">
        <h1 className="text-2xl font-bold mb-1">{editId ? "Edit Produk" : "Tambah Produk"}</h1>
        <p className="text-gray-500 text-sm mb-6">Lengkapi informasi produk yang akan dijual.</p>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Nama Produk</label>
            <input
              className="input-base"
              value={form.nama_product}
              onChange={(e) => setForm({ ...form, nama_product: e.target.value })}
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Deskripsi</label>
            <textarea
              className="input-base"
              rows={4}
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Harga (Rp)</label>
              <input
                type="number"
                className="input-base"
                value={form.harga}
                onChange={(e) => setForm({ ...form, harga: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Stok</label>
              <input
                type="number"
                className="input-base"
                value={form.stok}
                onChange={(e) => setForm({ ...form, stok: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Kategori</label>
            <select
              className="input-base"
              value={form.kategori}
              onChange={(e) => setForm({ ...form, kategori: e.target.value })}
            >
              {KATEGORI_OPTIONS.map((k) => <option key={k}>{k}</option>)}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Gambar Produk</label>
            {existingImageUrl && !imageFile && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={existingImageUrl} alt="" className="w-24 h-24 object-cover rounded-lg mb-2" />
            )}
            <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Menyimpan..." : "Simpan Produk"}
            </button>
            <button type="button" onClick={() => router.push("/seller/products")} className="btn-outline">
              Batal
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
