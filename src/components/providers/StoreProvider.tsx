"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { trackConversionEvent } from "@/lib/analytics";

export interface CartItemView {
  id: string;
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  sizeName: string;
  colourName: string;
  colourHex: string;
  imageUrl: string | null;
  quantity: number;
  regularPrice: number;
  effectiveUnitPrice: number;
  lineTotal: number;
  availableQty: number;
}

export interface CartPricingView {
  subtotal: number;
  productDiscount: number;
  couponCode: string | null;
  couponDiscount: number;
  couponError: string | null;
  shippingCharge: number;
  codFee: number;
  taxAmount: number;
  totalAmount: number;
  freeShippingThreshold: number;
  amountToFreeShipping: number;
}

export interface StoreUserView {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  userType: "CUSTOMER" | "ADMIN";
  roleSlug: string | null;
  roleName: string | null;
}

export interface QuickViewProduct {
  id: string;
  name: string;
  slug: string;
  regularPrice: number;
  salePrice: number | null;
  fabric: string;
  ageGroup: string;
  images: Array<{ url: string; altText?: string | null }>;
  variants: Array<{
    id: string;
    sku: string;
    priceOverride: number | null;
    salePriceOverride: number | null;
    size: { id: string; name: string; code: string };
    colour: { id: string; name: string; hexCode: string };
    inventory: { stockQty: number; reservedQty: number } | null;
  }>;
}

interface StoreContextValue {
  user: StoreUserView | null;
  cartItems: CartItemView[];
  cartPricing: CartPricingView | null;
  cartCount: number;
  wishlistIds: string[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  quickViewProduct: QuickViewProduct | null;
  setQuickViewProduct: (p: QuickViewProduct | null) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  refreshAll: () => Promise<void>;
  addToCart: (params: {
    productId: string;
    variantId: string;
    quantity?: number;
    openDrawer?: boolean;
    productName?: string;
    price?: number;
  }) => Promise<boolean>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  toggleWishlist: (productId: string, variantId?: string | null) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StoreUserView | null>(null);
  const [cartItems, setCartItems] = useState<CartItemView[]>([]);
  const [cartPricing, setCartPricing] = useState<CartPricingView | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    useState<QuickViewProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [meRes, cartRes, wishRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/cart", { cache: "no-store" }),
        fetch("/api/wishlist", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const meJson = await meRes.json();
        setUser(meJson.user ?? null);
      }
      if (cartRes.ok) {
        const cartJson = await cartRes.json();
        setCartItems(cartJson.items || []);
        setCartPricing(cartJson.pricing || null);
      }
      if (wishRes.ok) {
        const wishJson = await wishRes.json();
        setWishlistIds(
          (wishJson.items || []).map((w: { productId: string }) => w.productId)
        );
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshAll]);

  const addToCart = useCallback(
    async (params: {
      productId: string;
      variantId: string;
      quantity?: number;
      openDrawer?: boolean;
      productName?: string;
      price?: number;
    }) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: params.productId,
          variantId: params.variantId,
          quantity: params.quantity ?? 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not add item to bag");
        return false;
      }
      setCartItems(json.items || []);
      setCartPricing(json.pricing || null);
      if (params.openDrawer !== false) {
        setIsCartOpen(true);
      } else {
        showToast("Added to your shopping bag");
      }
      trackConversionEvent("add_to_cart", {
        value: params.price ?? 0,
        items: [
          {
            item_id: params.variantId,
            item_name: params.productName || "Kidswear Item",
            price: params.price ?? 0,
            quantity: params.quantity ?? 1,
          },
        ],
      });
      return true;
    },
    [showToast]
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Unable to update quantity");
        return;
      }
      setCartItems(json.items || []);
      setCartPricing(json.pricing || null);
    },
    [showToast]
  );

  const removeCartItem = useCallback(async (itemId: string) => {
    const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const json = await res.json();
      setCartItems(json.items || []);
      setCartPricing(json.pricing || null);
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string, variantId?: string | null) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId }),
      });
      if (res.ok) {
        const json = await res.json();
        setWishlistIds((prev) =>
          json.saved
            ? Array.from(new Set([...prev, productId]))
            : prev.filter((id) => id !== productId)
        );
        showToast(
          json.saved ? "Saved to your wishlist" : "Removed from wishlist"
        );
        if (json.saved) {
          trackConversionEvent("add_to_wishlist", {
            items: [{ item_id: productId, item_name: "Wishlist Item", price: 0 }],
          });
        }
      }
    },
    [showToast]
  );

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        user,
        cartItems,
        cartPricing,
        cartCount,
        wishlistIds,
        isCartOpen,
        setIsCartOpen,
        quickViewProduct,
        setQuickViewProduct,
        toast,
        showToast,
        refreshAll,
        addToCart,
        updateCartQuantity,
        removeCartItem,
        toggleWishlist,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[80] bg-[#292929] text-white text-xs sm:text-sm px-5 py-3 rounded-full shadow-lg border border-white/10 max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
