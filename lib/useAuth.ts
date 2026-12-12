"use client";

// lib/useAuth.ts
//
// Custom hook untuk mengetahui siapa yang sedang login (session Supabase
// Auth) sekaligus mengambil baris profilnya dari tabel public.users.
// Dipakai oleh Navbar, halaman seller, halaman checkout, dsb.

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import type { UserProfile } from "@/lib/types";

export function useAuth() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(userId: string) {
    const { data } = await supabase
      .from("users")
      .select("*")
      .eq("id_user", userId)
      .single();
    setProfile(data as UserProfile | null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        await loadProfile(session.user.id); // ⬅️ ditunggu sebelum loading selesai
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await loadProfile(session.user.id); // ⬅️ ditunggu juga di sini
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
  }

  return { profile, loading, signOut };
}