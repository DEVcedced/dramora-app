"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export default function AuthControl() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.assign("/");
  }

  if (!ready) return <span className="profile-button" aria-label="Loading account">…</span>;
  if (!user) return <Link className="profile-button" href="/auth" aria-label="Sign in">D</Link>;

  return (
    <div className="account-control">
      <button className="profile-button" aria-label="Account menu" title={user.email ?? "Account"} onClick={() => void signOut()}>
        <UserRound size={16} />
      </button>
      <button className="account-signout" onClick={() => void signOut()}><LogOut size={14} /> Sign out</button>
    </div>
  );
}
