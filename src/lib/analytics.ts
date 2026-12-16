export type AnalyticsEventName =
  | "add_to_cart"
  | "begin_checkout"
  | "purchase"
  | "add_to_wishlist"
  | "view_item";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackConversionEvent(
  event: AnalyticsEventName,
  payload: {
    currency?: string;
    value?: number;
    items?: Array<{
      item_id: string;
      item_name: string;
      price: number;
      quantity?: number;
    }>;
    transaction_id?: string;
  }
) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", event, {
        currency: payload.currency || "INR",
        value: payload.value,
        transaction_id: payload.transaction_id,
        items: payload.items,
      });
    }
    if (typeof window.fbq === "function") {
      const fbMap: Record<AnalyticsEventName, string> = {
        add_to_cart: "AddToCart",
        begin_checkout: "InitiateCheckout",
        purchase: "Purchase",
        add_to_wishlist: "AddToWishlist",
        view_item: "ViewContent",
      };
      window.fbq("track", fbMap[event], {
        currency: payload.currency || "INR",
        value: payload.value,
      });
    }
  } catch {
    // Ignore third-party tracker blockers
  }
}
