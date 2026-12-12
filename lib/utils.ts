// lib/utils.ts
// Kumpulan fungsi bantu kecil yang dipakai di banyak halaman.

/** Format angka jadi "Rp 1.499.000" */
export function formatRupiah(value: number): string {
  return "Rp " + Math.round(value).toLocaleString("id-ID");
}

/** Format tanggal ISO jadi "15 Mei 2024, 14:30" */
export function formatTanggal(iso: string): string {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) +
    ", " +
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
  );
}

/** Label + warna badge untuk status_order, dipakai di halaman order pembeli/penjual */
export const STATUS_ORDER_LABEL: Record<string, { label: string; className: string }> = {
  menunggu_bayar: { label: "Menunggu Bayar", className: "bg-gray-100 text-gray-700" },
  menunggu_konfirmasi: { label: "Menunggu Konfirmasi", className: "bg-amber-100 text-amber-700" },
  diproses: { label: "Perlu Dikirim", className: "bg-orange-100 text-orange-700" },
  dikirim: { label: "Dikirim", className: "bg-cyan-100 text-cyan-700" },
  selesai: { label: "Selesai", className: "bg-emerald-100 text-emerald-700" },
  dibatalkan: { label: "Dibatalkan", className: "bg-red-100 text-red-700" },
};
