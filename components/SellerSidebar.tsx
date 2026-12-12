"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/useAuth";

const menu = [
  { href: "/seller/products", label: "📦 Produk Saya" },
  { href: "/seller/orders", label: "🧾 Order Masuk" },
];

export default function SellerSidebar() {
  const pathname = usePathname();
  const { signOut } = useAuth();

  return (
    <aside className="w-64 shrink-0 bg-gray-50 border-r border-gray-200 min-h-screen p-5 hidden md:flex md:flex-col justify-between">
      <div>
        <h2 className="text-lg font-bold">Seller Panel</h2>
        <p className="text-xs text-gray-500 mb-6">Kelola Toko Anda</p>
        <nav className="space-y-1">
          {menu.map((m) => {
            const active = pathname?.startsWith(m.href);
            return (
              <Link
                key={m.href}
                href={m.href}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                  active ? "bg-brand-100 text-brand-700" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {m.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <button
        onClick={signOut}
        className="text-sm text-gray-500 hover:text-red-500 text-left px-3 py-2"
      >
        ↩ Logout
      </button>
    </aside>
  );
}
