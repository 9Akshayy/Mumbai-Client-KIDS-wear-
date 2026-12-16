import { z } from "zod";

export const indianPhoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;
export const indianPincodeRegex = /^[1-9][0-9]{5}$/;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email address required").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(indianPhoneRegex, "Enter a valid 10-digit Indian mobile number")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, "Reset token is required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[0-9]/, "Password must include a number"),
});

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional().default("Home"),
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z
    .string()
    .trim()
    .regex(indianPhoneRegex, "Valid 10-digit Indian mobile number required"),
  houseNumber: z.string().trim().min(1, "House / Flat number is required").max(120),
  street: z.string().trim().min(2, "Street / Locality is required").max(200),
  landmark: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: z
    .string()
    .trim()
    .regex(indianPincodeRegex, "Valid 6-digit Indian PIN code required"),
  isDefault: z.boolean().optional().default(false),
});

export const cartAddSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export const cartUpdateSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().int().min(0).max(20).optional(),
  variantId: z.string().min(1).optional(),
});

export const checkoutCreateSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().regex(indianPhoneRegex, "Valid Indian mobile required"),
  shippingAddress: addressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: addressSchema.optional(),
  shippingMethod: z.enum(["STANDARD", "EXPRESS"]).default("STANDARD"),
  paymentMethod: z.enum(["RAZORPAY", "COD"]),
  deliveryInstructions: z.string().trim().max(300).optional().nullable(),
  couponCode: z.string().trim().max(40).optional().nullable(),
});

export const productVariantInputSchema = z.object({
  id: z.string().optional(),
  sizeId: z.string().min(1),
  colourId: z.string().min(1),
  sku: z.string().trim().min(2).max(60),
  barcode: z.string().trim().max(60).optional().nullable(),
  priceOverride: z.number().int().positive().optional().nullable(),
  salePriceOverride: z.number().int().positive().optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  stockQty: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  isActive: z.boolean().default(true),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180),
  sku: z.string().trim().min(2).max(60),
  description: z.string().trim().min(10),
  categoryId: z.string().min(1),
  subcategoryId: z.string().optional().nullable(),
  gender: z.enum(["BABY", "BOYS", "GIRLS", "UNISEX"]),
  ageGroup: z.string().trim().min(1),
  brand: z.string().trim().min(1).default("AVIXO"),
  fabric: z.string().trim().min(2),
  materialInfo: z.string().trim().optional().nullable(),
  careInstructions: z.string().trim().optional().nullable(),
  tags: z.array(z.string().trim()).default([]),
  purchasePrice: z.number().int().min(0).default(0),
  regularPrice: z.number().int().positive(),
  salePrice: z.number().int().positive().optional().nullable(),
  taxRate: z.number().min(0).max(28).default(12),
  taxCategory: z.string().default("GST_12"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        altText: z.string().optional().nullable(),
        isPrimary: z.boolean().default(false),
        sortOrder: z.number().int().default(0),
      })
    )
    .default([]),
  variants: z.array(productVariantInputSchema).min(1, "At least one variant is required"),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  parentId: z.string().optional().nullable(),
  genderTarget: z.enum(["BABY", "BOYS", "GIRLS", "UNISEX"]).optional().nullable(),
  isCollection: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

export const couponInputSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  description: z.string().trim().max(240).optional().nullable(),
  type: z.enum(["FIXED", "PERCENTAGE"]),
  value: z.number().int().positive(),
  minOrderValue: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().positive().optional().nullable(),
  startsAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  perUserLimit: z.number().int().positive().default(1),
  allowedCategoryIds: z.array(z.string()).default([]),
  allowedProductIds: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export const reviewInputSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(5).max(1000),
});

export const returnRequestSchema = z.object({
  orderId: z.string().min(1),
  orderItemId: z.string().optional().nullable(),
  reason: z.string().trim().min(3).max(200),
  details: z.string().trim().max(1000).optional().nullable(),
});

export const bannerInputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(300).optional().nullable(),
  badgeText: z.string().trim().max(80).optional().nullable(),
  ctaText: z.string().trim().max(60).optional().nullable(),
  ctaLink: z.string().trim().max(240).optional().nullable(),
  secondaryCtaText: z.string().trim().max(60).optional().nullable(),
  secondaryCtaLink: z.string().trim().max(240).optional().nullable(),
  tertiaryCtaText: z.string().trim().max(60).optional().nullable(),
  tertiaryCtaLink: z.string().trim().max(240).optional().nullable(),
  imageUrl: z.string().trim().min(1),
  mobileImageUrl: z.string().trim().optional().nullable(),
  placement: z.enum(["HERO", "PROMO", "CATEGORY", "INSTAGRAM"]).default("HERO"),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
