"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAll } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Registration failed");
        setLoading(false);
        return;
      }
      await refreshAll();
      router.push("/account");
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
          <h1 className="font-serif text-3xl font-semibold">Create Account</h1>
          <p className="text-xs text-[#6B635B]">
            Join our family boutique for seamless checkouts & order tracking
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">
              Mobile Number (India, optional)
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Password *</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, 1 uppercase, 1 number"
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium hover:bg-black transition disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs text-[#6B635B]">
          Already have an account?{" "}
          <Link href="/login" className="text-[var(--ll-charcoal)] font-semibold underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
