"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import type { RoleEnum } from "@/lib/types";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<RoleEnum>("pembeli");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    setLoading(true);
    // Metadata (nama_user & role) dibaca oleh trigger `handle_new_auth_user`
    // di database, yang otomatis membuat baris di tabel public.users.
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { nama_user: nama, role },
      },
    });

    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    router.push("/login?registered=1");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-50 px-4 py-10">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-center">MaratMart</h1>
        <p className="text-center text-gray-500 mt-1 mb-6">Buat akun untuk mulai berbelanja atau berjualan.</p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setRole("pembeli")}
            className={`border rounded-xl p-4 flex flex-col items-center gap-2 text-sm font-medium ${
              role === "pembeli" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-gray-200 text-gray-600"
            }`}
          >
            <span className="text-xl">🛍️</span>
            Daftar sebagai Pembeli
          </button>
          <button
            type="button"
            onClick={() => setRole("penjual")}
            className={`border rounded-xl p-4 flex flex-col items-center gap-2 text-sm font-medium ${
              role === "penjual" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-gray-200 text-gray-600"
            }`}
          >
            <span className="text-xl">🏪</span>
            Daftar sebagai Penjual
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Nama Lengkap</label>
            <input
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Masukkan nama lengkap Anda"
              className="input-base"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alamat@email.com"
              className="input-base"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Password</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className="input-base"
            />
            <p className="text-xs text-gray-500 mt-1">Minimal 8 karakter</p>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Konfirmasi Password</label>
            <input
              required
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Ulangi password"
              className="input-base"
            />
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Memproses..." : "Daftar"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-5">
          Sudah punya akun?{" "}
          <Link href="/login" className="text-brand-600 font-medium">Masuk di sini</Link>
        </p>
      </div>
    </div>
  );
}
