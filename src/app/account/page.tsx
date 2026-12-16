import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AccountShell } from "@/components/account/AccountShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/account");

  const [orders, addressCount] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      take: 3,
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
    prisma.address.count({ where: { userId: user.id } }),
  ]);

  return (
    <AccountShell title={`Hello, ${user.name}`}>
      <div className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)]">
            <p className="text-xs text-[#7A6A5C] uppercase tracking-wider">Recent Orders</p>
            <p className="font-serif text-3xl font-semibold mt-1">{orders.length}</p>
            <Link href="/account/orders" className="text-xs underline mt-2 inline-block">
              View order history
            </Link>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)]">
            <p className="text-xs text-[#7A6A5C] uppercase tracking-wider">Saved Addresses</p>
            <p className="font-serif text-3xl font-semibold mt-1">{addressCount}</p>
            <Link href="/account/addresses" className="text-xs underline mt-2 inline-block">
              Manage addresses
            </Link>
          </div>
          <div className="p-5 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)]">
            <p className="text-xs text-[#7A6A5C] uppercase tracking-wider">Account Status</p>
            <p className="font-serif text-2xl font-semibold mt-1">
              {user.emailVerified ? "Verified" : "Active"}
            </p>
            <Link href="/account/profile" className="text-xs underline mt-2 inline-block">
              Edit profile
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold">Latest Orders</h2>
          {orders.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[var(--ll-beige)] text-center space-y-3">
              <p className="text-sm text-[#6B635B]">You haven’t placed any orders yet.</p>
              <Link
                href="/shop"
                className="inline-flex h-10 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium items-center"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            orders.map((o) => (
              <Link
                key={o.id}
                href={`/account/orders/${o.id}`}
                className="block p-5 rounded-2xl border border-[var(--ll-beige)] hover:border-[var(--ll-charcoal)] transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{o.orderNumber}</p>
                    <p className="text-xs text-[#6B635B]">
                      {o.createdAt.toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      • {o.items.length} item(s)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatINR(o.totalAmount)}</p>
                    <span className="text-xs text-[#4B6341] font-medium">
                      {ORDER_STATUS_LABELS[o.status] || o.status}
                    </span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </AccountShell>
  );
}
