export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function getDiscountPercent(regular: number, sale?: number | null): number {
  if (!sale || sale >= regular || regular <= 0) return 0;
  return Math.round(((regular - sale) / regular) * 100);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export const AGE_GROUPS = [
  "0-6 Months",
  "6-12 Months",
  "12-24 Months",
  "2-4 Years",
  "5-8 Years",
  "9-12 Years",
  "13-16 Years",
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  PAYMENT_PENDING: "Payment Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURN_REQUESTED: "Return Requested",
  RETURNED: "Returned",
  REFUNDED: "Refunded",
};
