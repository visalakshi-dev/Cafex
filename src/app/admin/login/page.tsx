"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Coffee, Loader2, Lock } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase environment variables are missing. Add them to .env.local first."
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Unable to sign in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-oat-cream px-4 py-12 text-espresso">
      <div className="w-full max-w-md rounded-3xl border border-warm-border bg-surface p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso text-brass">
            <Coffee className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brass-dark">
              Barista &amp; Owner Portal
            </p>
            <h1 className="font-editorial text-3xl text-espresso">
              Kala &amp; Crema KDS
            </h1>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-ink">
              Staff Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="barista@kalaandcrema.in"
              className="mt-1.5 w-full rounded-xl border border-warm-border bg-oat-cream/50 px-4 py-2.5 text-sm text-espresso"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-ink">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-warm-border bg-oat-cream/50 px-4 py-2.5 text-sm text-espresso"
            />
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 text-xs font-medium text-terracotta">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3 text-sm font-semibold text-oat-cream transition-all hover:bg-brass-dark disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4 text-brass" />
            )}
            <span>{loading ? "Signing In…" : "Enter Espresso Bar KDS"}</span>
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="text-xs font-medium text-muted-ink hover:text-espresso"
          >
            ← Return to Customer 3D Showcase
          </Link>
        </div>
      </div>
    </main>
  );
}
