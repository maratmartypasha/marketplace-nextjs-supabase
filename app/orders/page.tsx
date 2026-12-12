"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/lib/useAuth";
import { formatRupiah, formatTanggal, STATUS_ORDER_LABEL } from "@/lib/utils";
import type { OrderItem, OrderRow } from "@/lib/types";

export default function BuyerOrdersPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<(OrderRow & { order_item: OrderItem[] })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !profile) router.push("/login");
  }, [authLoading, profile, router]);

  useEffect(() => {
    async function load() {
      if (!profile) return;
      setLoading(true);
      const { data } = await supabase
        .from("order")
        .select("*, order_item ( *, produk:product_id ( nama_product, gambar_product ) )")
        .eq("pembeli_id", profile.id_user)
        .order("tgl_order", { ascending: false });
      setOrders((data as any) ?? []);
      setLoading(false);
    }
    load();
  }, [profile]);

  if (loading) return <p className="text-center py-20 text-gray-500">Memuat pesanan...</p>;

  return (
    <>
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Pesanan Saya</h1>

        {orders.length === 0 ? (
          <p className="text-gray-500">Anda belum pernah membuat pesanan.</p>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const status = STATUS_ORDER_LABEL[order.status_order];
              return (
                <div key={order.id_order} className="card p-5">
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <p className="font-semibold">#{order.id_order.slice(0, 8).toUpperCase()}</p>
                      <p className="text-xs text-gray-500">{formatTanggal(order.tgl_order)}</p>
                    </div>
                    <span className={`text-xs px-3 py-1 rounded-full font-medium ${status.className}`}>
                      {status.label}
                    </span>
                  </div>
                  <div className="divide-y">
                    {order.order_item?.map((item) => (
                      <div key={item.id_order_item} className="flex items-center gap-3 py-2 text-sm">
                        <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden shrink-0">
                          {item.produk?.gambar_product && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.produk.gambar_product} alt="" className="w-full h-full object-cover" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p>{item.produk?.nama_product}</p>
                          <p className="text-gray-500">{item.jumlah} x {formatRupiah(item.harga_satuan)}</p>
                        </div>
                        <p className="font-medium">{formatRupiah(item.subtotal)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center border-t pt-3 mt-2">
                    <p className="text-sm text-gray-500">Total Pesanan</p>
                    <p className="font-bold text-brand-600">{formatRupiah(order.total_harga)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}
