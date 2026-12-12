export default function Footer() {
  return (
    <footer className="bg-gray-100 border-t border-gray-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
        <div>
          <h3 className="font-bold text-brand-600 mb-2">🛍️ MaratMart</h3>
          <p className="text-gray-600">
            Platform belanja online terpercaya untuk kebutuhan sehari-hari dengan harga terbaik.
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Tautan Berguna</h4>
          <ul className="space-y-1 text-gray-600">
            <li>About</li>
            <li>Contact</li>
            <li>Terms</li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-2">Bantuan</h4>
          <ul className="space-y-1 text-gray-600">
            <li>Pusat Bantuan</li>
            <li>Cara Pembelian</li>
            <li>Pengiriman</li>
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-gray-500 py-4 border-t border-gray-200">
        © 2026 MaratMart. All rights reserved.
      </div>
    </footer>
  );
}
