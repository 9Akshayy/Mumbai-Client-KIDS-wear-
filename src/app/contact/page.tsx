"use client";

import React, { useState } from "react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, subject, message }),
    });
    const json = await res.json();
    if (!res.ok) {
      setStatus("error");
      setFeedback(json.error || "Unable to send message");
    } else {
      setStatus("sent");
      setFeedback(json.message);
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader
        brandName="AVIXO"
        announcementText="Mumbai Studio & Concierge"
        categories={[]}
      />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 pb-24 md:pb-12 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <p className="text-xs uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
            Concierge
          </p>
          <h1 className="font-serif text-4xl font-semibold">Get in Touch</h1>
          <p className="text-sm text-[#5E5750] leading-relaxed">
            Questions about sizing, custom festive gifting, or an active order? Our
            Mumbai studio team responds within 24 business hours.
          </p>
          <div className="p-5 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-sm space-y-2">
            <p><strong>Flagship Studio:</strong> 14 Linking Road, Bandra West, Mumbai 400050</p>
            <p><strong>Email:</strong> care@avixo.in</p>
            <p><strong>Phone:</strong> +91 22 4890 1234 (Mon–Sat, 10 AM – 7 PM IST)</p>
          </div>
        </div>

        <div className="md:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] space-y-4"
          >
            {feedback && (
              <div
                className={`p-3.5 rounded-xl text-xs ${
                  status === "sent"
                    ? "bg-[var(--ll-sage)]/25 text-[var(--ll-charcoal)]"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {feedback}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="tel"
                placeholder="Phone (Optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                required
                placeholder="Subject *"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
              />
            </div>
            <textarea
              required
              rows={4}
              placeholder="How can we help?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="h-12 px-8 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
            >
              {status === "sending" ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      </main>
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
