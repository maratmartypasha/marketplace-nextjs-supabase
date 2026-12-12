"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SellerSidebar from "@/components/SellerSidebar";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatRupiah, formatTanggal, STATUS_ORDER_LABEL } from "@/lib/utils";
import type { OrderItem, StatusOrderEnum } from "@/lib/types";

const TABS: { key: StatusOrderEnum | "semua"; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "menunggu_bayar", label: "Menunggu Bayar" },
  { key: "menunggu_konfirmasi", label: "Perlu Dikonfirmasi" },
  { key: "diproses", label: "Perlu Dikirim" },
  { key: "dikirim", label: "Dikirim" },
  { key: "selesai", label: "Selesai" },
];

export default function SellerOrdersPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<(OrderItem & { order: { id_order: string; tgl_order: string; alamat_pengiriman: string }; users_pembeli?: { nama_user: string } })[]>([]);
  const [activeTab, setActiveTab] = useState<StatusOrderEnum | "semua">("semua");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!profile || profile.role !== "penjual")) router.push("/login");
  }, [authLoading, profile, router]);

  async function loadOrders() {
    if (!profile) return;
    setLoading(true);
    let query = supabase
      .from("order_item")
      .select("*, produk:product_id ( nama_product, gambar_product ), order:order_id ( id_order, tgl_order, alamat_pengiriman, pembeli_id )")
      .eq("penjual_id", profile.id_user)
      .order("id_order_item", { ascending: false });

    if (activeTab !== "semua") query = query.eq("status_item", activeTab);

    const { data } = await query;
    setItems((data as any) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, activeTab]);

  async function updateStatus(item: any, newStatus: StatusOrderEnum) {
    await supabase.from("order_item").update({ status_item: newStatus }).eq("id_order_item", item.id_order_item);
    await supabase.from("order").update({ status_order: newStatus }).eq("id_order", item.order.id_order);
    loadOrders();
  }

  const filtered = search
    ? items.filter(
        (i) =>
          i.order?.id_order?.toLowerCase().includes(search.toLowerCase()) ||
          i.produk?.nama_product?.toLowerCase().includes(search.toLowerCase())
      )
    : items;

  return (
    <div className="flex min-h-screen">
      <SellerSidebar />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold">Order Masuk</h1>
            <p className="text-gray-500 text-sm">Kelola dan proses pesanan dari pembeli Anda.</p>
          </div>
          <input
            placeholder="Cari ID Order atau Produk..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-base w-72"
          />
        </div>

        <div className="flex gap-4 border-b mb-4 overflow-x-auto text-sm">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-2 whitespace-nowrap border-b-2 ${
                activeTab === tab.key ? "border-brand-500 text-brand-600 font-medium" : "border-transparent text-gray-500"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="p-3">ID Order</th>
                <th className="p-3">Produk</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">Memuat...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">Tidak ada order.</td></tr>
              ) : (
                filtered.map((item: any) => {
                  const status = STATUS_ORDER_LABEL[item.status_item];
                  return (
                    <tr key={item.id_order_item} className="border-t align-top">
                      <td className="p-3">
                        <p className="font-medium">{item.order?.id_order?.slice(0, 8).toUpperCase()}</p>
                        <p className="text-xs text-gray-500">{item.order?.tgl_order && formatTanggal(item.order.tgl_order)}</p>
                      </td>
                      <td className="p-3 flex items-center gap-2">
                        <div className="w-10 h-10 bg-gray-100 rounded overflow-hidden shrink-0">
                          {item.produk?.gambar_product && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.produk.gambar_product} alt="" className="w-full h-full object-cover" />
                          )}
                        </div>
                        <div>
                          <p>{item.produk?.nama_product}</p>
                          <p className="text-xs text-gray-500">{item.jumlah} x {formatRupiah(item.harga_satuan)}</p>
                        </div>
                      </td>
                      <td className="p-3 font-medium">{formatRupiah(item.subtotal)}</td>
                      <td className="p-3">
                        <span className={`text-xs px-2 py-1 rounded-full ${status.className}`}>{status.label}</span>
                      </td>
                      <td className="p-3 space-x-2 whitespace-nowrap">
                        {item.status_item === "menunggu_konfirmasi" && (
                          <button onClick={() => updateStatus(item, "diproses")} className="btn-primary !px-3 !py-1.5">Konfirmasi</button>
                        )}
                        {item.status_item === "diproses" && (
                          <button onClick={() => updateStatus(item, "dikirim")} className="btn-primary !px-3 !py-1.5">Kirim</button>
                        )}
                        {item.status_item === "dikirim" && (
                          <button onClick={() => updateStatus(item, "selesai")} className="btn-outline !px-3 !py-1.5">Tandai Selesai</button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
