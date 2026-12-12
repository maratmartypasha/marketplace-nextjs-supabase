import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MarketPlace Sederhana",
  description: "Platform belanja online sederhana - tugas praktik Junior Web Programmer",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-brand-50 text-gray-800 min-h-screen">{children}</body>
    </html>
  );
}
