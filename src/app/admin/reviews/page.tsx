"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface ReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  status: string;
  user: { name: string; email: string };
  product: { name: string; slug: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/reviews", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setReviews(json.reviews || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const updateStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  };

  return (
    <AdminShell title="Review Moderation">
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-[var(--ll-beige)] text-center text-sm text-[#6B635B]">
            No customer reviews submitted yet.
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)] flex flex-col sm:flex-row justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#7A6A5C]">
                  {r.product.name} • {r.rating}/5 Stars{" "}
                  {r.isVerifiedPurchase ? "• Verified Purchase" : ""}
                </p>
                {r.title && <p className="font-semibold text-sm">{r.title}</p>}
                <p className="text-sm text-[#4B453F]">{r.comment}</p>
                <p className="text-xs text-[#6B635B]">
                  By {r.user.name} ({r.user.email})
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1 rounded-full bg-[var(--ll-ivory)] text-xs font-medium">
                  {r.status}
                </span>
                <button
                  type="button"
                  onClick={() => updateStatus(r.id, "APPROVED")}
                  className="h-9 px-4 rounded-full bg-emerald-700 text-white text-xs font-medium"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => updateStatus(r.id, "REJECTED")}
                  className="h-9 px-4 rounded-full border border-red-200 text-red-600 text-xs font-medium"
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </AdminShell>
  );
}
