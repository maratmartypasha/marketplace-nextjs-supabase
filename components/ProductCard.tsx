import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import type { Produk } from "@/lib/types";

export default function ProductCard({ produk }: { produk: Produk }) {
  return (
    <Link
      href={`/product/${produk.id_product}`}
      className="card overflow-hidden hover:shadow-md transition-shadow block"
    >
      <div className="aspect-square bg-gray-100 relative">
        {produk.gambar_product ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={produk.gambar_product}
            alt={produk.nama_product}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
            Tidak ada gambar
          </div>
        )}
        {produk.status_product === "habis" && (
          <span className="absolute top-2 left-2 bg-gray-800/80 text-white text-[11px] px-2 py-0.5 rounded">
            Stok Habis
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">{produk.nama_product}</p>
        <p className="text-brand-600 font-bold mt-1">{formatRupiah(produk.harga)}</p>
        <p className="text-xs text-gray-500 mt-1">🏬 {produk.users?.nama_user ?? "Toko"}</p>
      </div>
    </Link>
  );
}
