"use client";

import React, { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(json.error || "Unable to subscribe right now.");
      } else {
        setStatus("done");
        setMessage(json.message);
        setEmail("");
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  };

  return (
    <section className="py-16 sm:py-24 bg-[var(--ll-ivory)] border-t border-[var(--ll-beige)]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A5C] font-semibold">
          The Journal & Private Previews
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold">
          Join Our Little World
        </h2>
        <p className="text-sm sm:text-base text-[#5E5750] leading-relaxed">
          Receive early access to seasonal capsules, organic fabric stories, and
          gentle reminders for family celebrations.
        </p>

        {status === "done" ? (
          <div className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[var(--ll-sage)]/25 text-[var(--ll-charcoal)] text-sm font-medium">
            <Check className="w-4 h-4 text-[#4B6341]" />
            <span>{message}</span>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto pt-2"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 h-12 px-5 rounded-full bg-white border border-[var(--ll-beige)] text-sm focus:outline-none focus:border-[var(--ll-charcoal)]"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="h-12 px-7 rounded-full bg-[var(--ll-charcoal)] text-white text-xs sm:text-sm font-medium tracking-wide inline-flex items-center justify-center gap-2 hover:bg-black transition disabled:opacity-60"
            >
              <span>{status === "loading" ? "Joining..." : "Subscribe"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
        {status === "error" && (
          <p className="text-xs text-red-600">{message}</p>
        )}
      </div>
    </section>
  );
}
