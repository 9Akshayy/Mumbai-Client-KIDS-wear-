import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AccountShell } from "@/components/account/AccountShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/account/orders");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { items: true, shipments: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AccountShell title="Order History">
      {orders.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-center space-y-3">
          <p className="font-serif text-2xl">No orders found</p>
          <Link
            href="/shop"
            className="inline-flex h-11 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium items-center"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="p-5 rounded-2xl border border-[var(--ll-beige)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ll-beige)]/60">
                <div>
                  <p className="font-semibold text-base">{order.orderNumber}</p>
                  <p className="text-xs text-[#6B635B]">
                    Placed on{" "}
                    {order.createdAt.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs font-semibold">
                    {ORDER_STATUS_LABELS[order.status] || order.status}
                  </span>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="px-4 py-2 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
                  >
                    View Details
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between text-sm">
                <span className="text-[#5E5750]">
                  {order.items.map((i) => `${i.productName} (${i.quantity})`).join(", ")}
                </span>
                <span className="font-semibold">{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
