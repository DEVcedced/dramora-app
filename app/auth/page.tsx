"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "callback") {
      setError("The sign-in link could not be verified or has expired. Request a new link.");
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback${window.location.search.includes("next=") ? `?next=${encodeURIComponent(new URLSearchParams(window.location.search).get("next") ?? "/")}` : ""}` },
      });
      if (authError) throw authError;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send sign-in link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-back"><ArrowLeft size={16} /> Back to DRAMORA</Link>
      <section className="auth-card">
        <div className="auth-brand-mark"><Sparkles size={20} /></div>
        <p className="section-kicker">YOUR STORY STARTS HERE</p>
        <h1>{sent ? "Check your inbox" : "Welcome to DRAMORA"}</h1>
        <p className="auth-description">
          {sent
            ? `We sent a secure sign-in link to ${email}. Open it on this device to continue.`
            : "Sign in with your email to sync your watchlist and continue watching across devices."}
        </p>
        {!sent ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="auth-email">Email address</label>
            <div className="auth-input-wrap"><Mail size={17} /><input id="auth-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="primary-button auth-submit" type="submit" disabled={loading}>{loading ? "Sending link…" : "Continue with email"}</button>
          </form>
        ) : (
          <button className="secondary-button auth-submit" onClick={() => { setSent(false); setError(""); }}>Use a different email</button>
        )}
        <p className="auth-footnote">Passwordless sign-in. DRAMORA never stores your email password.</p>
      </section>
    </main>
  );
}
