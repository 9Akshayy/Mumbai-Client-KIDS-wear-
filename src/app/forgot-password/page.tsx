"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) setError(json.error || "Request failed");
    else setMessage(json.message);
  };

  const handlePerformReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) setError(json.error || "Reset failed");
    else setMessage(json.message);
  };

  return (
    <div className="min-h-screen bg-[var(--ll-ivory)] flex flex-col justify-center items-center px-4 py-12">
      <Link href="/" className="mb-8 inline-flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/avixo-logo.png" alt="AVIXO" className="h-12 w-auto object-contain" />
      </Link>

      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-[var(--ll-beige)] space-y-6">
        <h1 className="font-serif text-3xl font-semibold text-center">
          {token ? "Set New Password" : "Reset Password"}
        </h1>

        {message && (
          <div className="p-3.5 rounded-xl bg-[var(--ll-sage)]/20 text-xs text-[var(--ll-charcoal)]">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        )}

        {token ? (
          <form onSubmit={handlePerformReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">New Password</label>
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
              className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}

        <p className="text-center text-xs">
          <Link href="/login" className="underline text-[#6B635B]">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--ll-ivory)]" />}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
