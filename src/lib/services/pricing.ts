import { prisma } from "@/lib/prisma";

export interface PricedCartItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  sizeName: string;
  colourName: string;
  colourHex: string;
  imageUrl: string | null;
  categoryId: string;
  subcategoryId: string | null;
  quantity: number;
  costPrice: number;
  regularPrice: number;
  effectiveUnitPrice: number;
  lineTotal: number;
  taxRate: number;
  availableQty: number;
}

export interface OrderPricingSummary {
  items: PricedCartItem[];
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

export async function getStorePricingConfig() {
  const settings = await prisma.storeSettings.findUnique({
    where: { id: "default" },
  });
  return {
    shippingCharge: settings?.shippingCharge ?? 99,
    freeShippingThreshold: settings?.freeShippingThreshold ?? 1999,
    codEnabled: settings?.codEnabled ?? true,
    codFee: settings?.codFee ?? 49,
    defaultTaxRate: settings?.defaultTaxRate ?? 12,
  };
}

export async function validateCouponForItems(params: {
  code: string;
  items: PricedCartItem[];
  userId?: string | null;
  email?: string | null;
}): Promise<{ valid: boolean; discount: number; error?: string; couponId?: string }> {
  const normalizedCode = params.code.trim().toUpperCase();
  if (!normalizedCode) {
    return { valid: false, discount: 0, error: "Coupon code is empty" };
  }

  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizedCode },
  });

  if (!coupon || !coupon.isActive) {
    return { valid: false, discount: 0, error: "Invalid or inactive coupon code" };
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { valid: false, discount: 0, error: "This coupon is not active yet" };
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { valid: false, discount: 0, error: "This coupon has expired" };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, error: "Coupon usage limit reached" };
  }

  if (params.userId || params.email) {
    const userUsages = await prisma.couponUsage.count({
      where: {
        couponId: coupon.id,
        OR: [
          ...(params.userId ? [{ userId: params.userId }] : []),
          ...(params.email ? [{ email: params.email.toLowerCase() }] : []),
        ],
      },
    });
    if (userUsages >= coupon.perUserLimit) {
      return {
        valid: false,
        discount: 0,
        error: "You have already used this coupon the maximum number of times",
      };
    }
  }

  // Filter eligible items if category/product restrictions exist
  const hasCategoryFilter = coupon.allowedCategoryIds.length > 0;
  const hasProductFilter = coupon.allowedProductIds.length > 0;

  const eligibleItems = params.items.filter((item) => {
    if (!hasCategoryFilter && !hasProductFilter) return true;
    const matchProduct =
      hasProductFilter && coupon.allowedProductIds.includes(item.productId);
    const matchCategory =
      hasCategoryFilter &&
      (coupon.allowedCategoryIds.includes(item.categoryId) ||
        (item.subcategoryId && coupon.allowedCategoryIds.includes(item.subcategoryId)));
    return Boolean(matchProduct || matchCategory);
  });

  const eligibleSubtotal = eligibleItems.reduce((sum, i) => sum + i.lineTotal, 0);
  if (eligibleSubtotal === 0) {
    return {
      valid: false,
      discount: 0,
      error: "Coupon is not applicable to the items in your bag",
    };
  }

  const fullSubtotal = params.items.reduce((sum, i) => sum + i.lineTotal, 0);
  if (fullSubtotal < coupon.minOrderValue) {
    return {
      valid: false,
      discount: 0,
      error: `Minimum order value of ₹${coupon.minOrderValue.toLocaleString("en-IN")} required`,
    };
  }

  let discount = 0;
  if (coupon.type === "FIXED") {
    discount = Math.min(coupon.value, eligibleSubtotal);
  } else {
    discount = Math.round((eligibleSubtotal * coupon.value) / 100);
    if (coupon.maxDiscount !== null && coupon.maxDiscount > 0) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
    discount = Math.min(discount, eligibleSubtotal);
  }

  return { valid: true, discount, couponId: coupon.id };
}

export async function calculateOrderPricing(params: {
  rawItems: Array<{ variantId: string; quantity: number }>;
  couponCode?: string | null;
  paymentMethod?: "RAZORPAY" | "COD";
  shippingMethod?: "STANDARD" | "EXPRESS";
  userId?: string | null;
  email?: string | null;
}): Promise<OrderPricingSummary> {
  const config = await getStorePricingConfig();
  const variantIds = params.rawItems.map((r) => r.variantId);

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds }, isActive: true },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: "asc" } },
        },
      },
      size: true,
      colour: true,
      inventory: true,
    },
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const items: PricedCartItem[] = [];

  for (const raw of params.rawItems) {
    const v = variantMap.get(raw.variantId);
    if (!v || v.product.status !== "PUBLISHED") continue;

    const regularPrice = v.priceOverride ?? v.product.regularPrice;
    const salePrice = v.salePriceOverride ?? v.product.salePrice;
    const effectiveUnitPrice =
      salePrice && salePrice < regularPrice ? salePrice : regularPrice;
    const availableQty = v.inventory
      ? Math.max(0, v.inventory.stockQty - v.inventory.reservedQty)
      : 0;
    const primaryImage =
      v.imageUrl ||
      v.product.images.find((img) => img.isPrimary)?.url ||
      v.product.images[0]?.url ||
      null;

    items.push({
      variantId: v.id,
      productId: v.productId,
      productName: v.product.name,
      productSlug: v.product.slug,
      sku: v.sku,
      sizeName: v.size.name,
      colourName: v.colour.name,
      colourHex: v.colour.hexCode,
      imageUrl: primaryImage,
      categoryId: v.product.categoryId,
      subcategoryId: v.product.subcategoryId,
      quantity: raw.quantity,
      costPrice: v.product.purchasePrice ?? 0,
      regularPrice,
      effectiveUnitPrice,
      lineTotal: effectiveUnitPrice * raw.quantity,
      taxRate: v.product.taxRate ?? config.defaultTaxRate,
      availableQty,
    });
  }

  const regularSubtotal = items.reduce(
    (sum, item) => sum + item.regularPrice * item.quantity,
    0
  );
  const discountedSubtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const productDiscount = Math.max(0, regularSubtotal - discountedSubtotal);

  let couponCode: string | null = null;
  let couponDiscount = 0;
  let couponError: string | null = null;

  if (params.couponCode && params.couponCode.trim()) {
    const res = await validateCouponForItems({
      code: params.couponCode,
      items,
      userId: params.userId,
      email: params.email,
    });
    if (res.valid) {
      couponCode = params.couponCode.trim().toUpperCase();
      couponDiscount = res.discount;
    } else {
      couponError = res.error || "Invalid coupon";
    }
  }

  const netMerchandise = Math.max(0, discountedSubtotal - couponDiscount);
  const qualifiesFreeShipping = netMerchandise >= config.freeShippingThreshold || netMerchandise === 0;
  const baseShipping = qualifiesFreeShipping ? 0 : config.shippingCharge;
  const expressSurcharge = params.shippingMethod === "EXPRESS" && netMerchandise > 0 ? 149 : 0;
  const shippingCharge = baseShipping + expressSurcharge;

  const codFee = params.paymentMethod === "COD" && netMerchandise > 0 ? config.codFee : 0;

  // Tax-inclusive Indian GST breakdown (MRP in India includes GST; extract tax component cleanly)
  const taxAmount = items.reduce((sum, item) => {
    const shareOfCoupon =
      discountedSubtotal > 0
        ? Math.round((item.lineTotal / discountedSubtotal) * couponDiscount)
        : 0;
    const taxableLine = Math.max(0, item.lineTotal - shareOfCoupon);
    const gstPart = Math.round(taxableLine - taxableLine / (1 + item.taxRate / 100));
    return sum + gstPart;
  }, 0);

  const totalAmount = netMerchandise + shippingCharge + codFee;
  const amountToFreeShipping = Math.max(0, config.freeShippingThreshold - netMerchandise);

  return {
    items,
    subtotal: discountedSubtotal,
    productDiscount,
    couponCode,
    couponDiscount,
    couponError,
    shippingCharge,
    codFee,
    taxAmount,
    totalAmount,
    freeShippingThreshold: config.freeShippingThreshold,
    amountToFreeShipping,
  };
}
