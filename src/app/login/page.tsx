"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAll } = useStore();
  const redirect = searchParams.get("redirect") || "/account";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Sign in failed");
        setLoading(false);
        return;
      }
      await refreshAll();
      if (json.user?.userType === "ADMIN" && !searchParams.get("redirect")) {
        router.push("/admin");
      } else {
        router.push(redirect);
      }
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--ll-ivory)] flex flex-col justify-center items-center px-4 py-12">
      <Link href="/" className="mb-8 inline-flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/avixo-logo.png" alt="AVIXO" className="h-12 w-auto object-contain" />
      </Link>

      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-[var(--ll-beige)] shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-serif text-3xl font-semibold">Welcome Back</h1>
          <p className="text-xs text-[#6B635B]">
            Sign in to view your orders, saved addresses & wishlist
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm focus:outline-none focus:border-[var(--ll-charcoal)]"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-xs font-medium">Password</label>
              <Link href="/forgot-password" className="text-xs text-[#6B635B] underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm focus:outline-none focus:border-[var(--ll-charcoal)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium hover:bg-black transition disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-[#6B635B]">
          New to AVIXO?{" "}
          <Link href="/register" className="text-[var(--ll-charcoal)] font-semibold underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--ll-ivory)]" />}>
      <LoginForm />
    </Suspense>
  );
}
