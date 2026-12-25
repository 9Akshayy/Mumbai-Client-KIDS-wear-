import { prisma } from "@/lib/prisma";

export async function getStoreSettings() {
  let settings = null;
  if (process.env.NEXT_PHASE !== "phase-production-build") {
    try {
      settings = await prisma.storeSettings.findUnique({
        where: { id: "default" },
      });
    } catch {
      // Fallback to defaults when DB is unavailable
    }
  }

  return (
    settings ?? {
      id: "default",
      brandName: "AVIXO",
      tagline: "LITTLE STYLE. BIG SMILES.",
      logoUrl: "/images/avixo-logo.png",
      faviconUrl: null,
      primaryColor: "#F8F5F0",
      secondaryColor: "#E9DFD2",
      accentColor: "#E8B9A8",
      sageColor: "#A9B5A0",
      textColor: "#292929",
      announcementText: "Welcome to our little world | Free shipping on eligible orders",
      announcementEnabled: true,
      contactEmail: "care@avixo.in",
      contactPhone: "+91 22 4890 1234",
      storeAddress: "14 Linking Road, Bandra West, Mumbai, Maharashtra 400050",
      socialLinks: {
        instagram: "https://instagram.com/avixo.in",
        pinterest: "https://pinterest.com/avixo",
      },
      shippingCharge: 99,
      expressShippingCharge: 149,
      freeShippingThreshold: 1999,
      codEnabled: true,
      codFee: 49,
      codStockPolicy: "DEDUCT_ON_CONFIRM",
      defaultTaxRate: 12,
      returnPolicyDays: 14,
      aboutContent: null,
      homepageSections: {
        announcementBar: true,
        heroBanner: true,
        shopByCategory: true,
        shopByAge: true,
        newArrivals: true,
        bestSellers: true,
        featuredCollections: true,
        promotionalSection: true,
        brandStory: true,
        customerReviews: true,
        instagramGallery: true,
        newsletter: false,
      },
      seoTitle: "AVIXO | Premium Kidswear & Children's Fashion India",
      seoDescription:
        "Discover organic cotton, muslin & linen kidswear for newborns to 16 years.",
      googleAnalyticsId: null,
      metaPixelId: null,
      updatedAt: new Date(),
    }
  );
}

export async function getNavCategories() {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return [];
  }
  try {
    return await prisma.category.findMany({
      where: { isActive: true, parentId: null, isCollection: false },
      orderBy: { displayOrder: "asc" },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
        },
      },
    });
  } catch {
    return [];
  }
}
