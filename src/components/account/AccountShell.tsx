"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Package, MapPin, User, Heart, LogOut, LayoutDashboard } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";

export function AccountShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, refreshAll } = useStore();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshAll();
    router.push("/");
  };

  const links = [
    { href: "/account", label: "Overview", icon: LayoutDashboard },
    { href: "/account/orders", label: "My Orders", icon: Package },
    { href: "/account/addresses", label: "Saved Addresses", icon: MapPin },
    { href: "/account/profile", label: "Profile", icon: User },
    { href: "/wishlist", label: "Wishlist", icon: Heart },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader
        brandName="AVIXO"
        announcementText="Welcome back to your family boutique"
        categories={[]}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 md:pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-8 border-b border-[var(--ll-beige)]">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#7A6A5C]">
              Customer Account
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
              {title}
            </h1>
          </div>
          {user && (
            <p className="text-xs text-[#6B635B]">
              Signed in as <strong>{user.email}</strong>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="lg:col-span-3">
            <nav className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-2">
              {links.map((l) => {
                const active = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={`shrink-0 flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium transition ${
                      active
                        ? "bg-[var(--ll-charcoal)] text-white"
                        : "bg-[var(--ll-ivory)] text-[var(--ll-charcoal)] hover:bg-[var(--ll-beige)]"
                    }`}
                  >
                    <l.icon className="w-4 h-4" />
                    <span>{l.label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="shrink-0 flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </nav>
          </aside>

          <div className="lg:col-span-9">{children}</div>
        </div>
      </main>
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
