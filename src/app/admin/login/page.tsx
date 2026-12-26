"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";

interface HealthStatus {
  hasDatabaseUrl: boolean;
  hasJwtSecret: boolean;
  dbConnected: boolean;
  schemaReady: boolean;
  adminCount: number;
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.hasDatabaseUrl === "boolean") {
          setHealth(d);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
        setError(json.error || "Invalid credentials");
        setLoading(false);
        return;
      }
      if (json.user?.userType !== "ADMIN") {
        setError("This account does not have administrator privileges.");
        setLoading(false);
        return;
      }
      router.push(redirect);
    } catch {
      setError("Network error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1F1E1C] flex flex-col justify-center items-center px-4 py-12 text-white">
      <div className="w-full max-w-md bg-white text-[var(--ll-charcoal)] rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex items-center justify-center px-5 py-2.5 rounded-2xl bg-[#FAF6EE] border border-[var(--ll-beige)]">
            <BrandLogo size="md" />
          </div>
          <h1 className="font-serif text-2xl font-semibold flex items-center justify-center gap-2">
            <Shield className="w-5 h-5" />
            <span>Admin Console</span>
          </h1>
          <p className="text-xs text-[#6B635B]">
            Authorized store staff only.
          </p>
        </div>

        {health && (!health.hasDatabaseUrl || !health.hasJwtSecret || !health.dbConnected) && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
            <p className="font-semibold">Hosting Environment Setup Required</p>
            <p>
              Missing or disconnected configuration:{" "}
              {[
                !health.hasDatabaseUrl && "DATABASE_URL",
                !health.hasJwtSecret && "AUTH_JWT_SECRET",
                health.hasDatabaseUrl && !health.dbConnected && "Database unreachable",
              ]
                .filter(Boolean)
                .join(", ")}
              . Add these in your Render service Environment tab and redeploy.
            </p>
          </div>
        )}

        {health && health.dbConnected && health.schemaReady && health.adminCount === 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            No admin user exists in the connected database yet. Set{" "}
            <code className="bg-white px-1 rounded">INITIAL_ADMIN_EMAIL</code> and{" "}
            <code className="bg-white px-1 rounded">INITIAL_ADMIN_PASSWORD</code> in
            your hosting Environment variables and redeploy.
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium hover:bg-black transition"
          >
            {loading ? "Authenticating..." : "Sign In to Admin"}
          </button>
        </form>

        <p className="text-center text-xs">
          <Link href="/" className="text-[#6B635B] underline">
            Return to Storefront
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#1F1E1C]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
