"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Check, Lock, ShieldCheck, Truck, CreditCard, Banknote, Trash2, Minus, Plus } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";
import { trackConversionEvent } from "@/lib/analytics";
import { BrandLogo } from "@/components/layout/BrandLogo";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

interface SavedAddress {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  houseNumber: string;
  street: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    user,
    cartItems,
    cartPricing,
    refreshAll,
    showToast,
    updateCartQuantity,
    removeCartItem,
  } = useStore();

  const [step, setStep] = useState(1);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  // Step 1: Customer info
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // Step 2: Delivery address
  const [houseNumber, setHouseNumber] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [billingSame, setBillingSame] = useState(true);
  const [bFullName, setBFullName] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bHouse, setBHouse] = useState("");
  const [bStreet, setBStreet] = useState("");
  const [bCity, setBCity] = useState("");
  const [bState, setBState] = useState("");
  const [bPincode, setBPincode] = useState("");

  // Step 3 & 4: Shipping & Payment
  const [shippingMethod, setShippingMethod] = useState<"STANDARD" | "EXPRESS">(
    "STANDARD"
  );
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "COD">("COD");
  const [couponCode, setCouponCode] = useState("");
  const [previewPricing, setPreviewPricing] = useState(cartPricing);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (user) {
      const t = setTimeout(() => {
        setCustomerName((prev) => prev || user.name);
        setEmail((prev) => prev || user.email);
        setPhone((prev) => prev || user.phone || "");
      }, 0);
      fetch("/api/account/addresses")
        .then((r) => (r.ok ? r.json() : { addresses: [] }))
        .then((d) => setSavedAddresses(d.addresses || []))
        .catch(() => {});
      return () => clearTimeout(t);
    }
  }, [user]);

  const cartSignature = cartItems.map((i) => `${i.id}:${i.quantity}`).join("|");

  useEffect(() => {
    const t = setTimeout(() => {
      if (cartPricing?.couponCode) setCouponCode(cartPricing.couponCode);
    }, 0);
    fetch(
      `/api/cart?paymentMethod=${paymentMethod}&shippingMethod=${shippingMethod}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.pricing) setPreviewPricing(d.pricing);
      })
      .catch(() => {});
    return () => clearTimeout(t);
  }, [paymentMethod, shippingMethod, cartPricing?.couponCode, cartSignature]);

  useEffect(() => {
    if (cartItems.length > 0 && cartPricing) {
      trackConversionEvent("begin_checkout", { value: cartPricing.totalAmount });
    }
  }, [cartItems.length, cartPricing]);

  const fillSavedAddress = (addr: SavedAddress) => {
    setCustomerName(addr.fullName);
    setPhone(addr.phone);
    setHouseNumber(addr.houseNumber);
    setStreet(addr.street);
    setLandmark(addr.landmark || "");
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setErrorMsg("");

    try {
      const payload = {
        customerName,
        email,
        phone,
        shippingAddress: {
          label: "Shipping",
          fullName: customerName,
          phone,
          houseNumber,
          street,
          landmark: landmark || null,
          city,
          state: stateName,
          pincode,
        },
        billingSameAsShipping: billingSame,
        ...(billingSame
          ? {}
          : {
              billingAddress: {
                label: "Billing",
                fullName: bFullName || customerName,
                phone: bPhone || phone,
                houseNumber: bHouse,
                street: bStreet,
                city: bCity,
                state: bState,
                pincode: bPincode,
              },
            }),
        shippingMethod,
        paymentMethod,
        deliveryInstructions,
        couponCode: couponCode || null,
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json.error || "Unable to place order. Please review details.");
        setSubmitting(false);
        return;
      }

      if (paymentMethod === "COD") {
        trackConversionEvent("purchase", {
          transaction_id: json.order.orderNumber,
          value: json.order.totalAmount,
        });
        await refreshAll();
        router.push(
          user
            ? `/account/orders/${json.order.id}?placed=1`
            : `/track-order?orderNumber=${encodeURIComponent(
                json.order.orderNumber
              )}&placed=1`
        );
        return;
      }

      // Razorpay Checkout Flow
      if (!window.Razorpay || !json.razorpay?.orderId) {
        setErrorMsg("Razorpay checkout SDK could not be initialized.");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: json.razorpay.keyId,
        amount: json.razorpay.amount,
        currency: json.razorpay.currency,
        name: json.razorpay.name,
        description: json.razorpay.description,
        order_id: json.razorpay.orderId,
        prefill: json.razorpay.prefill,
        theme: { color: "#292929" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: json.order.id,
              ...response,
            }),
          });
          if (verifyRes.ok) {
            trackConversionEvent("purchase", {
              transaction_id: json.order.orderNumber,
              value: json.order.totalAmount,
            });
            await refreshAll();
            router.push(
              user
                ? `/account/orders/${json.order.id}?placed=1`
                : `/track-order?orderNumber=${encodeURIComponent(
                    json.order.orderNumber
                  )}&placed=1`
            );
          } else {
            const vErr = await verifyRes.json();
            setErrorMsg(vErr.error || "Payment verification failed.");
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await fetch("/api/payments/failed", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: json.order.id,
                reason: "Checkout closed by user before payment completion",
              }),
            });
            showToast("Payment cancelled; reserved stock has been released.");
            setSubmitting(false);
          },
        },
      });

      rzp.on("payment.failed", async () => {
        await fetch("/api/payments/failed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: json.order.id,
            reason: "Razorpay payment failed",
          }),
        });
        setErrorMsg("Payment failed. Please retry or choose Cash on Delivery.");
        setSubmitting(false);
      });

      rzp.open();
    } catch {
      setErrorMsg("Network error during checkout.");
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: "Contact" },
    { num: 2, label: "Address" },
    { num: 3, label: "Shipping" },
    { num: 4, label: "Payment" },
    { num: 5, label: "Review" },
  ];

  const pricing = previewPricing || cartPricing;

  return (
    <div className="min-h-screen bg-[var(--ll-ivory)]/50 pb-16">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="lazyOnload"
      />

      <header className="bg-white border-b border-[var(--ll-beige)] px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-1.5 text-xs text-[#5E5750]">
          <Lock className="w-3.5 h-3.5 text-[#4B6341]" />
          <span>256-bit Secure Checkout</span>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stepper */}
        <div className="flex items-center justify-between max-w-2xl mx-auto mb-8 overflow-x-auto no-scrollbar gap-2">
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => s.num < step && setStep(s.num)}
              className="flex items-center gap-2 shrink-0"
            >
              <span
                className={`w-7 h-7 rounded-full text-xs font-semibold flex items-center justify-center ${
                  step > s.num
                    ? "bg-[var(--ll-sage)] text-white"
                    : step === s.num
                    ? "bg-[var(--ll-charcoal)] text-white"
                    : "bg-[var(--ll-beige)] text-[#6B635B]"
                }`}
              >
                {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
              </span>
              <span
                className={`text-xs font-medium ${
                  step === s.num ? "text-[var(--ll-charcoal)]" : "text-[#8E8377]"
                }`}
              >
                {s.label}
              </span>
            </button>
          ))}
        </div>

        {cartItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[var(--ll-beige)] space-y-4">
            <p className="font-serif text-2xl">Your bag is empty</p>
            <Link
              href="/shop"
              className="inline-flex h-11 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium items-center"
            >
              Return to Shop
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Checkout Form Steps */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-[var(--ll-beige)] space-y-6">
              {errorMsg && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
                  {errorMsg}
                </div>
              )}

              {/* STEP 1 */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl font-semibold">
                      1. Customer Information
                    </h2>
                    {!user && (
                      <Link href="/login?redirect=/checkout" className="text-xs underline">
                        Have an account? Sign in
                      </Link>
                    )}
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Parent / Recipient Full Name"
                        className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Email *</label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          Indian Mobile Number *
                        </label>
                        <input
                          type="tel"
                          inputMode="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="9876543210"
                          className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!customerName.trim() || !email.includes("@") || phone.trim().length < 10}
                    onClick={() => setStep(2)}
                    className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium disabled:opacity-40"
                  >
                    Continue to Delivery Address
                  </button>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold">
                    2. Delivery Address
                  </h2>

                  {savedAddresses.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[#6B635B]">
                        Quick-fill from saved addresses:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {savedAddresses.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => fillSavedAddress(a)}
                            className="px-3.5 py-2 rounded-xl border border-[var(--ll-beige)] bg-[var(--ll-ivory)] text-xs text-left hover:border-[var(--ll-charcoal)]"
                          >
                            <strong>{a.label || "Saved"}</strong>: {a.houseNumber}, {a.city} ({a.pincode})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        House / Flat / Building *
                      </label>
                      <input
                        type="text"
                        value={houseNumber}
                        onChange={(e) => setHouseNumber(e.target.value)}
                        placeholder="Flat 402, Sea Breeze"
                        className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">
                        PIN Code (6-digit) *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                        placeholder="400050"
                        className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Street & Locality *
                    </label>
                    <input
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      placeholder="14th Road, Bandra West"
                      className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">Landmark</label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Near Park"
                        className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">City *</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mumbai"
                        className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">State *</label>
                      <input
                        type="text"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="Maharashtra"
                        className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs font-medium pt-2">
                    <input
                      type="checkbox"
                      checked={billingSame}
                      onChange={(e) => setBillingSame(e.target.checked)}
                      className="w-4 h-4 accent-[var(--ll-charcoal)]"
                    />
                    <span>Billing address is the same as shipping address</span>
                  </label>

                  {!billingSame && (
                    <div className="p-4 rounded-2xl bg-[var(--ll-ivory)] space-y-3 border border-[var(--ll-beige)]">
                      <p className="text-xs font-semibold">Billing Address</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="Billing Full Name"
                          value={bFullName}
                          onChange={(e) => setBFullName(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                        <input
                          type="tel"
                          placeholder="Billing Phone"
                          value={bPhone}
                          onChange={(e) => setBPhone(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="House / Building"
                          value={bHouse}
                          onChange={(e) => setBHouse(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Street"
                          value={bStreet}
                          onChange={(e) => setBStreet(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="City"
                          value={bCity}
                          onChange={(e) => setBCity(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                        <input
                          type="text"
                          placeholder="State"
                          value={bState}
                          onChange={(e) => setBState(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                        <input
                          type="text"
                          maxLength={6}
                          placeholder="PIN Code"
                          value={bPincode}
                          onChange={(e) => setBPincode(e.target.value)}
                          className="h-11 px-3 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="h-12 px-6 rounded-full border border-[var(--ll-beige)] text-xs font-medium"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={
                        !houseNumber.trim() ||
                        !street.trim() ||
                        !city.trim() ||
                        !stateName.trim() ||
                        pincode.length !== 6
                      }
                      onClick={() => setStep(3)}
                      className="flex-1 h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium disabled:opacity-40"
                    >
                      Continue to Shipping
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold">
                    3. Shipping Method
                  </h2>

                  <div className="space-y-3">
                    <label
                      className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer ${
                        shippingMethod === "STANDARD"
                          ? "border-[var(--ll-charcoal)] bg-[var(--ll-ivory)]"
                          : "border-[var(--ll-beige)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          checked={shippingMethod === "STANDARD"}
                          onChange={() => setShippingMethod("STANDARD")}
                          className="accent-[var(--ll-charcoal)]"
                        />
                        <div>
                          <p className="text-sm font-semibold">
                            Standard Insured Delivery
                          </p>
                          <p className="text-xs text-[#6B635B]">
                            3–5 business days across India
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold">
                        {(pricing?.subtotal ?? 0) >= (pricing?.freeShippingThreshold ?? 1999)
                          ? "FREE"
                          : "₹99"}
                      </span>
                    </label>

                    <label
                      className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer ${
                        shippingMethod === "EXPRESS"
                          ? "border-[var(--ll-charcoal)] bg-[var(--ll-ivory)]"
                          : "border-[var(--ll-beige)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          checked={shippingMethod === "EXPRESS"}
                          onChange={() => setShippingMethod("EXPRESS")}
                          className="accent-[var(--ll-charcoal)]"
                        />
                        <div>
                          <p className="text-sm font-semibold flex items-center gap-1.5">
                            <Truck className="w-4 h-4 text-[#6D7B64]" />
                            Express Air Dispatch
                          </p>
                          <p className="text-xs text-[#6B635B]">
                            Priority 1–2 business days in metro cities
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold">+₹149</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Delivery Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      value={deliveryInstructions}
                      onChange={(e) => setDeliveryInstructions(e.target.value)}
                      placeholder="Call upon arrival / Leave with security desk"
                      className="w-full h-12 px-4 rounded-xl border border-[var(--ll-beige)] text-sm"
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="h-12 px-6 rounded-full border border-[var(--ll-beige)] text-xs font-medium"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="flex-1 h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
                    >
                      Continue to Payment
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4 */}
              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold">
                    4. Payment Method
                  </h2>

                  <div className="space-y-3">
                    <label
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer ${
                        paymentMethod === "RAZORPAY"
                          ? "border-[var(--ll-charcoal)] bg-[var(--ll-ivory)]"
                          : "border-[var(--ll-beige)]"
                      }`}
                    >
                      <input
                        type="radio"
                        checked={paymentMethod === "RAZORPAY"}
                        onChange={() => setPaymentMethod("RAZORPAY")}
                        className="mt-1 accent-[var(--ll-charcoal)]"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4" />
                          <span className="text-sm font-semibold">
                            Razorpay Secure (UPI, Cards, NetBanking, Wallets)
                          </span>
                        </div>
                        <p className="text-xs text-[#6B635B] mt-1">
                          Instant server-verified payment via GPay, PhonePe, Paytm,
                          Visa, Mastercard, RuPay, or NetBanking.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start justify-between gap-3 p-4 rounded-2xl border cursor-pointer ${
                        paymentMethod === "COD"
                          ? "border-[var(--ll-charcoal)] bg-[var(--ll-ivory)]"
                          : "border-[var(--ll-beige)]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          checked={paymentMethod === "COD"}
                          onChange={() => setPaymentMethod("COD")}
                          className="mt-1 accent-[var(--ll-charcoal)]"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <Banknote className="w-4 h-4 text-[#6D7B64]" />
                            <span className="text-sm font-semibold">
                              Cash on Delivery (COD)
                            </span>
                          </div>
                          <p className="text-xs text-[#6B635B] mt-1">
                            Pay by cash or UPI at your doorstep upon delivery.
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold">
                        {pricing?.codFee ? `+${formatINR(pricing.codFee)}` : "+₹49"}
                      </span>
                    </label>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="h-12 px-6 rounded-full border border-[var(--ll-beige)] text-xs font-medium"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="flex-1 h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
                    >
                      Review Order
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 5 */}
              {step === 5 && (
                <div className="space-y-5">
                  <h2 className="font-serif text-2xl font-semibold">
                    5. Review & Confirm Order
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-2xl bg-[var(--ll-ivory)] space-y-1">
                      <p className="font-semibold uppercase tracking-wider text-[#7A6A5C]">
                        Deliver To
                      </p>
                      <p className="font-medium text-sm">{customerName}</p>
                      <p>
                        {houseNumber}, {street}
                        {landmark ? `, ${landmark}` : ""}
                      </p>
                      <p>
                        {city}, {stateName} — {pincode}
                      </p>
                      <p>{phone}</p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[var(--ll-ivory)] space-y-1">
                      <p className="font-semibold uppercase tracking-wider text-[#7A6A5C]">
                        Shipping & Payment
                      </p>
                      <p>
                        <strong>Method:</strong>{" "}
                        {shippingMethod === "EXPRESS"
                          ? "Express Air Dispatch"
                          : "Standard Delivery"}
                      </p>
                      <p>
                        <strong>Payment:</strong>{" "}
                        {paymentMethod === "RAZORPAY"
                          ? "Razorpay Online (UPI / Card)"
                          : "Cash on Delivery"}
                      </p>
                      <p>
                        <strong>Email:</strong> {email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#4B6341]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Final totals are securely calculated and verified on our server.
                    </span>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="h-12 px-6 rounded-full border border-[var(--ll-beige)] text-xs font-medium"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handlePlaceOrder}
                      className="flex-1 h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium hover:bg-black disabled:opacity-50"
                    >
                      {submitting
                        ? "Processing..."
                        : paymentMethod === "RAZORPAY"
                        ? `Pay ${formatINR(pricing?.totalAmount ?? 0)} with Razorpay`
                        : `Confirm COD Order (${formatINR(pricing?.totalAmount ?? 0)})`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Summary Sidebar */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl p-6 border border-[var(--ll-beige)] space-y-4">
                <h3 className="font-serif text-xl font-semibold">
                  Order Bag ({cartItems.reduce((s, i) => s + i.quantity, 0)})
                </h3>

                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 text-xs pb-3 border-b border-[var(--ll-beige)]/60 last:border-b-0 last:pb-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl || "/images/prod-baby-romper.jpg"}
                        alt={item.productName}
                        className="w-14 h-16 rounded-lg object-cover bg-[var(--ll-ivory)] shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="font-medium truncate text-[var(--ll-charcoal)]">
                          {item.productName}
                        </p>
                        <p className="text-[#6B635B]">
                          {item.colourName} • {item.sizeName}
                        </p>
                        <div className="flex items-center gap-2 pt-0.5">
                          <div className="inline-flex items-center border border-[var(--ll-beige)] rounded-full bg-[var(--ll-ivory)]/50">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.id, item.quantity - 1)
                              }
                              aria-label={`Decrease quantity of ${item.productName}`}
                              className="w-6 h-6 flex items-center justify-center hover:bg-white rounded-full transition"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 font-medium">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.id, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.availableQty}
                              aria-label={`Increase quantity of ${item.productName}`}
                              className="w-6 h-6 flex items-center justify-center hover:bg-white rounded-full disabled:opacity-40 transition"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCartItem(item.id)}
                            aria-label={`Remove ${item.productName} from order bag`}
                            className="inline-flex items-center gap-1 text-[11px] text-[#9B3B2E] hover:text-red-700 font-medium px-1.5 py-0.5 rounded hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                      <span className="font-semibold shrink-0">
                        {formatINR(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {pricing && (
                  <div className="border-t border-[var(--ll-beige)] pt-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#5E5750]">Merchandise Subtotal</span>
                      <span>{formatINR(pricing.subtotal)}</span>
                    </div>
                    {pricing.couponDiscount > 0 && (
                      <div className="flex justify-between text-[#4B6341]">
                        <span>Coupon ({pricing.couponCode})</span>
                        <span>-{formatINR(pricing.couponDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#5E5750]">Shipping</span>
                      <span>
                        {pricing.shippingCharge === 0
                          ? "FREE"
                          : formatINR(pricing.shippingCharge)}
                      </span>
                    </div>
                    {pricing.codFee > 0 && (
                      <div className="flex justify-between">
                        <span className="text-[#5E5750]">COD Handling Fee</span>
                        <span>{formatINR(pricing.codFee)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs text-[#6B635B]">
                      <span>GST Included</span>
                      <span>{formatINR(pricing.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold border-t border-[var(--ll-beige)] pt-3">
                      <span>Total Payable</span>
                      <span>{formatINR(pricing.totalAmount)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
