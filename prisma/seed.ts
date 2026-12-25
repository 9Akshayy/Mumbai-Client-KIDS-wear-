import { PrismaClient, GenderTarget } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function seedPermissionsAndRoles() {
  const permissionList = [
    { key: "products.read", name: "View Products", module: "Catalog" },
    { key: "products.write", name: "Manage Products & Variants", module: "Catalog" },
    { key: "categories.write", name: "Manage Categories", module: "Catalog" },
    { key: "inventory.write", name: "Adjust Inventory", module: "Inventory" },
    { key: "orders.read", name: "View Orders", module: "Orders" },
    { key: "orders.write", name: "Process Orders & Returns", module: "Orders" },
    { key: "customers.read", name: "View Customers", module: "Customers" },
    { key: "customers.write", name: "Manage Customers", module: "Customers" },
    { key: "coupons.write", name: "Manage Coupons", module: "Marketing" },
    { key: "banners.write", name: "Manage Banners & Content", module: "Marketing" },
    { key: "reviews.write", name: "Moderate Reviews", module: "Marketing" },
    { key: "returns.write", name: "Manage Returns & Refunds", module: "Orders" },
    { key: "payments.read", name: "View Payments", module: "Finance" },
    { key: "shipments.write", name: "Manage Shipments", module: "Shipping" },
    { key: "reports.read", name: "View & Export Reports", module: "Analytics" },
    { key: "settings.write", name: "Manage Store Settings", module: "Settings" },
    { key: "users.write", name: "Manage Admin Users", module: "Security" },
    { key: "roles.write", name: "Manage Admin Roles", module: "Security" },
  ];

  const permMap = new Map<string, string>();
  for (const p of permissionList) {
    const rec = await prisma.permission.upsert({
      where: { key: p.key },
      update: { name: p.name, module: p.module },
      create: p,
    });
    permMap.set(p.key, rec.id);
  }

  const roles: Array<{
    name: string;
    slug: string;
    description: string;
    perms: string[];
  }> = [
    {
      name: "Super Admin",
      slug: "super-admin",
      description: "Full unrestricted access across all store modules and settings",
      perms: permissionList.map((p) => p.key),
    },
    {
      name: "Product Manager",
      slug: "product-manager",
      description: "Manage catalog products, variants, categories, and banners",
      perms: [
        "products.read",
        "products.write",
        "categories.write",
        "banners.write",
        "reviews.write",
      ],
    },
    {
      name: "Order Manager",
      slug: "order-manager",
      description: "Process orders, generate invoices, manage shipments and returns",
      perms: [
        "orders.read",
        "orders.write",
        "shipments.write",
        "returns.write",
        "payments.read",
        "customers.read",
      ],
    },
    {
      name: "Inventory Manager",
      slug: "inventory-manager",
      description: "Manage stock levels, low-stock alerts, and inventory adjustments",
      perms: ["products.read", "inventory.write", "reports.read"],
    },
    {
      name: "Customer Support",
      slug: "customer-support",
      description: "Assist customers, moderate reviews, and handle return requests",
      perms: [
        "orders.read",
        "customers.read",
        "reviews.write",
        "returns.write",
      ],
    },
  ];

  for (const r of roles) {
    const role = await prisma.adminRole.upsert({
      where: { slug: r.slug },
      update: { name: r.name, description: r.description, isSystem: true },
      create: {
        name: r.name,
        slug: r.slug,
        description: r.description,
        isSystem: true,
      },
    });
    for (const pk of r.perms) {
      const pid = permMap.get(pk);
      if (!pid) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: pid } },
        update: {},
        create: { roleId: role.id, permissionId: pid },
      });
    }
  }
}

async function seedStoreSettingsAndTemplates() {
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "AVIXO",
      tagline: "LITTLE STYLE. BIG SMILES.",
      logoUrl: "/images/avixo-logo.png",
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
        whatsapp: "https://wa.me/912248901234",
      },
      shippingCharge: 99,
      freeShippingThreshold: 1999,
      codEnabled: true,
      codFee: 49,
      codStockPolicy: "DEDUCT_ON_CONFIRM",
      defaultTaxRate: 12.0,
      returnPolicyDays: 14,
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
        "Discover organic cotton, muslin & linen kidswear for newborns to 16 years. Crafted with love for Indian families.",
    },
  });

  const templates = [
    {
      key: "order_confirmation",
      name: "Order Confirmation",
      subject: "Your {{brandName}} Order {{orderNumber}} is Confirmed",
      bodyHtml:
        "<p>Dear {{customerName}},</p><p>Thank you for shopping with {{brandName}}. Your order <strong>{{orderNumber}}</strong> for ₹{{totalAmount}} has been received.</p>",
    },
    {
      key: "payment_confirmation",
      name: "Payment Confirmation",
      subject: "Payment Received for Order {{orderNumber}}",
      bodyHtml:
        "<p>Dear {{customerName}},</p><p>We have received your payment of ₹{{totalAmount}} for order <strong>{{orderNumber}}</strong> (Ref: {{paymentRef}}).</p>",
    },
    {
      key: "shipping_update",
      name: "Shipping Notification",
      subject: "Order {{orderNumber}} Has Shipped!",
      bodyHtml:
        "<p>Dear {{customerName}},</p><p>Your parcel is on its way via {{courierName}}. Tracking number: <strong>{{trackingNumber}}</strong>.</p>",
    },
    {
      key: "delivery_notification",
      name: "Delivery Notification",
      subject: "Order {{orderNumber}} Delivered",
      bodyHtml:
        "<p>Dear {{customerName}},</p><p>Your {{brandName}} order <strong>{{orderNumber}}</strong> has been delivered. We hope your little one loves it!</p>",
    },
    {
      key: "order_cancelled",
      name: "Order Cancellation",
      subject: "Order {{orderNumber}} Cancelled",
      bodyHtml:
        "<p>Dear {{customerName}},</p><p>Order <strong>{{orderNumber}}</strong> has been cancelled as requested.</p>",
    },
    {
      key: "return_refund_update",
      name: "Return & Refund Update",
      subject: "Update on Return Request for Order {{orderNumber}}",
      bodyHtml:
        "<p>Dear {{customerName}},</p><p>Your return/refund status for order <strong>{{orderNumber}}</strong> is now: <strong>{{status}}</strong>.</p>",
    },
    {
      key: "password_reset",
      name: "Password Reset",
      subject: "Reset your {{brandName}} password",
      bodyHtml:
        "<p>Hello {{customerName}},</p><p>Click <a href='{{resetUrl}}'>here</a> to reset your password. This link expires in 1 hour.</p>",
    },
    {
      key: "admin_new_order",
      name: "Admin New Order Alert",
      subject: "[New Order] {{orderNumber}} — ₹{{totalAmount}}",
      bodyHtml:
        "<p>A new order <strong>{{orderNumber}}</strong> was placed by {{customerName}} for ₹{{totalAmount}} ({{paymentMethod}}).</p>",
    },
  ];

  for (const t of templates) {
    await prisma.emailTemplate.upsert({
      where: { key: t.key },
      update: {},
      create: t,
    });
  }
}

async function seedSizesAndColours() {
  const sizes = [
    { name: "0-3 Months", code: "0-3M", ageGroup: "0-6 Months", categoryGroup: "BABY", sortOrder: 1 },
    { name: "3-6 Months", code: "3-6M", ageGroup: "0-6 Months", categoryGroup: "BABY", sortOrder: 2 },
    { name: "6-12 Months", code: "6-12M", ageGroup: "6-12 Months", categoryGroup: "BABY", sortOrder: 3 },
    { name: "12-18 Months", code: "12-18M", ageGroup: "12-24 Months", categoryGroup: "BABY", sortOrder: 4 },
    { name: "18-24 Months", code: "18-24M", ageGroup: "12-24 Months", categoryGroup: "BABY", sortOrder: 5 },
    { name: "2-3 Years", code: "2-3Y", ageGroup: "2-4 Years", categoryGroup: "KIDS", sortOrder: 6 },
    { name: "3-4 Years", code: "3-4Y", ageGroup: "2-4 Years", categoryGroup: "KIDS", sortOrder: 7 },
    { name: "5 Years", code: "5Y", ageGroup: "5-8 Years", categoryGroup: "KIDS", sortOrder: 8 },
    { name: "6 Years", code: "6Y", ageGroup: "5-8 Years", categoryGroup: "KIDS", sortOrder: 9 },
    { name: "7 Years", code: "7Y", ageGroup: "5-8 Years", categoryGroup: "KIDS", sortOrder: 10 },
    { name: "8 Years", code: "8Y", ageGroup: "5-8 Years", categoryGroup: "KIDS", sortOrder: 11 },
    { name: "9-10 Years", code: "9-10Y", ageGroup: "9-12 Years", categoryGroup: "KIDS", sortOrder: 12 },
    { name: "11-12 Years", code: "11-12Y", ageGroup: "9-12 Years", categoryGroup: "KIDS", sortOrder: 13 },
    { name: "13-14 Years", code: "13-14Y", ageGroup: "13-16 Years", categoryGroup: "TEEN", sortOrder: 14 },
    { name: "15-16 Years", code: "15-16Y", ageGroup: "13-16 Years", categoryGroup: "TEEN", sortOrder: 15 },
  ];

  for (const s of sizes) {
    await prisma.size.upsert({
      where: { code: s.code },
      update: { name: s.name, ageGroup: s.ageGroup, categoryGroup: s.categoryGroup, sortOrder: s.sortOrder },
      create: s,
    });
  }

  const colours = [
    { name: "Warm Ivory", hexCode: "#F8F5F0", sortOrder: 1 },
    { name: "White", hexCode: "#FFFFFF", sortOrder: 2 },
    { name: "Oatmeal Beige", hexCode: "#E9DFD2", sortOrder: 3 },
    { name: "Muted Peach", hexCode: "#E8B9A8", sortOrder: 4 },
    { name: "Sage Green", hexCode: "#A9B5A0", sortOrder: 5 },
    { name: "Blue", hexCode: "#6D8299", sortOrder: 6 },
    { name: "Dusty Rose", hexCode: "#D9A7A0", sortOrder: 7 },
    { name: "Charcoal", hexCode: "#292929", sortOrder: 8 },
  ];

  for (const c of colours) {
    await prisma.colour.upsert({
      where: { name: c.name },
      update: { hexCode: c.hexCode, sortOrder: c.sortOrder },
      create: c,
    });
  }
}

async function seedCategories() {
  const parents: Array<{
    name: string;
    slug: string;
    genderTarget: GenderTarget | null;
    imageUrl: string;
    displayOrder: number;
    description: string;
    children: Array<{ name: string; slug: string }>;
  }> = [
    {
      name: "Baby Collection",
      slug: "baby-collection",
      genderTarget: "BABY",
      imageUrl: "/images/cat-baby.jpg",
      displayOrder: 1,
      description: "Gentle organic muslin and waffle-knit silhouettes for 0–24 months.",
      children: [
        { name: "Newborn Clothing", slug: "baby-newborn-clothing" },
        { name: "Baby Rompers", slug: "baby-rompers" },
        { name: "Bodysuits", slug: "baby-bodysuits" },
        { name: "Sleepsuits", slug: "baby-sleepsuits" },
        { name: "Baby Sets", slug: "baby-sets" },
        { name: "Baby Dresses", slug: "baby-dresses" },
        { name: "Baby Essentials", slug: "baby-essentials" },
      ],
    },
    {
      name: "Boys Collection",
      slug: "boys-collection",
      genderTarget: "BOYS",
      imageUrl: "/images/cat-boys.jpg",
      displayOrder: 2,
      description: "Breathable linen shirts, combed cotton tees, and tailored everyday wear for boys.",
      children: [
        { name: "T-shirts", slug: "boys-t-shirts" },
        { name: "Shirts", slug: "boys-shirts" },
        { name: "Jeans", slug: "boys-jeans" },
        { name: "Trousers", slug: "boys-trousers" },
        { name: "Shorts", slug: "boys-shorts" },
        { name: "Co-ord Sets", slug: "boys-co-ord-sets" },
        { name: "Jackets", slug: "boys-jackets" },
        { name: "Ethnic Wear", slug: "boys-ethnic-wear" },
        { name: "Party Wear", slug: "boys-party-wear" },
      ],
    },
    {
      name: "Girls Collection",
      slug: "girls-collection",
      genderTarget: "GIRLS",
      imageUrl: "/images/cat-girls.jpg",
      displayOrder: 3,
      description: "Heirloom muslin dresses, broderie blouses, and effortless silhouettes for girls.",
      children: [
        { name: "Dresses", slug: "girls-dresses" },
        { name: "Tops", slug: "girls-tops" },
        { name: "Skirts", slug: "girls-skirts" },
        { name: "Leggings", slug: "girls-leggings" },
        { name: "Jeans", slug: "girls-jeans" },
        { name: "Co-ord Sets", slug: "girls-co-ord-sets" },
        { name: "Ethnic Wear", slug: "girls-ethnic-wear" },
        { name: "Party Wear", slug: "girls-party-wear" },
        { name: "Jackets", slug: "girls-jackets" },
      ],
    },
  ];

  for (const p of parents) {
    const parent = await prisma.category.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        genderTarget: p.genderTarget,
        imageUrl: p.imageUrl,
        displayOrder: p.displayOrder,
        description: p.description,
      },
      create: {
        name: p.name,
        slug: p.slug,
        genderTarget: p.genderTarget,
        imageUrl: p.imageUrl,
        displayOrder: p.displayOrder,
        description: p.description,
        isActive: true,
      },
    });

    for (let i = 0; i < p.children.length; i++) {
      const child = p.children[i];
      await prisma.category.upsert({
        where: { slug: child.slug },
        update: {
          name: child.name,
          parentId: parent.id,
          genderTarget: p.genderTarget,
          displayOrder: i + 1,
        },
        create: {
          name: child.name,
          slug: child.slug,
          parentId: parent.id,
          genderTarget: p.genderTarget,
          displayOrder: i + 1,
          isActive: true,
        },
      });
    }
  }

  const collections = [
    { name: "New Arrivals", slug: "new-arrivals", imageUrl: "/images/hero-banner.jpg", displayOrder: 10 },
    { name: "Best Sellers", slug: "best-sellers", imageUrl: "/images/prod-girls-dress.jpg", displayOrder: 11 },
    { name: "Casual Wear", slug: "casual-wear", imageUrl: "/images/prod-coord-set.jpg", displayOrder: 12 },
    { name: "Festive Wear", slug: "festive-wear", imageUrl: "/images/prod-festive-kurta.jpg", displayOrder: 13 },
    { name: "Party Wear", slug: "party-wear", imageUrl: "/images/prod-party-dress.jpg", displayOrder: 14 },
    { name: "Winter Collection", slug: "winter-collection", imageUrl: "/images/prod-baby-romper.jpg", displayOrder: 15 },
    { name: "Summer Collection", slug: "summer-collection", imageUrl: "/images/prod-boys-shirt.jpg", displayOrder: 16 },
    { name: "Everyday Essentials", slug: "everyday-essentials", imageUrl: "/images/prod-boys-tee.jpg", displayOrder: 17 },
    { name: "Sale", slug: "sale", imageUrl: "/images/prod-girls-top.jpg", displayOrder: 18 },
  ];

  for (const col of collections) {
    await prisma.category.upsert({
      where: { slug: col.slug },
      update: {
        name: col.name,
        imageUrl: col.imageUrl,
        isCollection: true,
        displayOrder: col.displayOrder,
      },
      create: {
        name: col.name,
        slug: col.slug,
        imageUrl: col.imageUrl,
        isCollection: true,
        displayOrder: col.displayOrder,
        isActive: true,
      },
    });
  }
}

async function seedSampleProducts() {
  const categories = await prisma.category.findMany();
  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const sizes = await prisma.size.findMany();
  const sizeByCode = new Map(sizes.map((s) => [s.code, s.id]));

  const colours = await prisma.colour.findMany();
  const colourByName = new Map(colours.map((c) => [c.name, c.id]));

  const sampleProducts = [
    {
      name: "Cloud Waffle Organic Baby Romper (Sample)",
      slug: "cloud-waffle-organic-baby-romper",
      sku: "LL-BAB-001",
      description:
        "Sample Demo Item — Crafted from GOTS-certified organic waffle cotton in warm muted peach, featuring natural coconut-shell buttons and easy snap gusset closures for effortless changes.",
      categorySlug: "baby-collection",
      subSlug: "baby-rompers",
      gender: "BABY" as GenderTarget,
      ageGroup: "0-6 Months",
      fabric: "100% Organic Waffle Cotton",
      materialInfo: "220 GSM breathable double-knit organic cotton, pre-washed for cloud-like softness.",
      careInstructions: "Machine wash cold on gentle cycle with mild detergent. Dry flat in shade.",
      tags: ["baby", "newborn", "organic", "everyday", "winter-collection", "sample"],
      purchasePrice: 650,
      regularPrice: 1499,
      salePrice: 1299,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      images: [
        { url: "/images/prod-baby-romper.jpg", altText: "Cloud Waffle Organic Baby Romper in Muted Peach", isPrimary: true },
        { url: "/images/cat-baby.jpg", altText: "Baby Collection Editorial", isPrimary: false },
      ],
      variants: [
        { sizeCode: "0-3M", colourName: "Muted Peach", sku: "LL-BAB-001-PCH-03M", stockQty: 14 },
        { sizeCode: "3-6M", colourName: "Muted Peach", sku: "LL-BAB-001-PCH-36M", stockQty: 12 },
        { sizeCode: "6-12M", colourName: "Warm Ivory", sku: "LL-BAB-001-IVR-612M", stockQty: 9 },
      ],
    },
    {
      name: "Premium Cotton Pocket T-shirt (Sample)",
      slug: "premium-cotton-pocket-tshirt",
      sku: "LL-BOY-002",
      description:
        "Sample Demo Item — Ultra-soft 100% combed organic cotton jersey T-shirt designed for all-day play. Features a clean chest pocket and reinforced neckline that retains its shape wash after wash.",
      categorySlug: "boys-collection",
      subSlug: "boys-t-shirts",
      gender: "BOYS" as GenderTarget,
      ageGroup: "5-8 Years",
      fabric: "100% Combed Organic Cotton",
      materialInfo: "190 GSM single-jersey breathable knit, bio-washed with zero harsh dyes.",
      careInstructions: "Machine wash cold inside out. Tumble dry low or line dry.",
      tags: ["boys", "casual-wear", "everyday-essentials", "summer-collection", "sample"],
      regularPrice: 999,
      salePrice: 799,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      images: [
        { url: "/images/prod-boys-tee.jpg", altText: "Slate Blue Boys Organic Cotton T-shirt", isPrimary: true },
        { url: "/images/cat-boys.jpg", altText: "Boys Collection Editorial", isPrimary: false },
      ],
      variants: [
        { sizeCode: "5Y", colourName: "Blue", sku: "LL-BOY-002-BLU-5Y", stockQty: 10 },
        { sizeCode: "6Y", colourName: "Blue", sku: "LL-BOY-002-BLU-6Y", stockQty: 8 },
        { sizeCode: "7Y", colourName: "Blue", sku: "LL-BOY-002-BLU-7Y", stockQty: 5 },
        { sizeCode: "5Y", colourName: "White", sku: "LL-BOY-002-WHT-5Y", stockQty: 6 },
        { sizeCode: "6Y", colourName: "White", sku: "LL-BOY-002-WHT-6Y", stockQty: 4 },
        { sizeCode: "7Y", colourName: "White", sku: "LL-BOY-002-WHT-7Y", stockQty: 2 },
      ],
    },
    {
      name: "Oatmeal Pure Linen Mandarin Shirt (Sample)",
      slug: "oatmeal-pure-linen-mandarin-shirt",
      sku: "LL-BOY-003",
      description:
        "Sample Demo Item — Tailored from airy European flax linen in oatmeal beige with a soft mandarin collar and roll-up button tabs. Perfect for warm Indian afternoons and family brunches.",
      categorySlug: "boys-collection",
      subSlug: "boys-shirts",
      gender: "BOYS" as GenderTarget,
      ageGroup: "5-8 Years",
      fabric: "100% Pure European Linen",
      materialInfo: "Lightweight 155 GSM washed linen with mother-of-pearl buttons.",
      careInstructions: "Gentle cold wash. Steam press while slightly damp.",
      tags: ["boys", "summer-collection", "casual-wear", "sample"],
      regularPrice: 1899,
      salePrice: null,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        { url: "/images/prod-boys-shirt.jpg", altText: "Oatmeal Linen Mandarin Collar Shirt", isPrimary: true },
      ],
      variants: [
        { sizeCode: "5Y", colourName: "Oatmeal Beige", sku: "LL-BOY-003-OAT-5Y", stockQty: 11 },
        { sizeCode: "7Y", colourName: "Oatmeal Beige", sku: "LL-BOY-003-OAT-7Y", stockQty: 9 },
        { sizeCode: "9-10Y", colourName: "Sage Green", sku: "LL-BOY-003-SAG-910Y", stockQty: 7 },
      ],
    },
    {
      name: "Sage Tiered Muslin Flutter Dress (Sample)",
      slug: "sage-tiered-muslin-flutter-dress",
      sku: "LL-GRL-004",
      description:
        "Sample Demo Item — A dreamy three-tier double-gauze muslin dress in signature sage green, finished with delicate flutter sleeves and pearl-shell back buttons.",
      categorySlug: "girls-collection",
      subSlug: "girls-dresses",
      gender: "GIRLS" as GenderTarget,
      ageGroup: "2-4 Years",
      fabric: "100% Double-Gauze Organic Muslin",
      materialInfo: "Soft crinkled double-layer cotton muslin that grows softer with every wash.",
      careInstructions: "Hand wash or cold gentle machine wash. Do not bleach.",
      tags: ["girls", "summer-collection", "best-sellers", "casual-wear", "sample"],
      regularPrice: 2299,
      salePrice: 1899,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      images: [
        { url: "/images/prod-girls-dress.jpg", altText: "Sage Green Tiered Muslin Girls Dress", isPrimary: true },
        { url: "/images/cat-girls.jpg", altText: "Girls Collection Editorial", isPrimary: false },
      ],
      variants: [
        { sizeCode: "2-3Y", colourName: "Sage Green", sku: "LL-GRL-004-SAG-23Y", stockQty: 15 },
        { sizeCode: "3-4Y", colourName: "Sage Green", sku: "LL-GRL-004-SAG-34Y", stockQty: 10 },
        { sizeCode: "5Y", colourName: "Muted Peach", sku: "LL-GRL-004-PCH-5Y", stockQty: 6 },
      ],
    },
    {
      name: "Ivory Broderie Anglaise Collar Blouse (Sample)",
      slug: "ivory-broderie-anglaise-collar-blouse",
      sku: "LL-GRL-005",
      description:
        "Sample Demo Item — Heirloom-inspired cream ivory cotton blouse featuring scalloped broderie anglaise Peter Pan collar detailing and wooden button closures.",
      categorySlug: "girls-collection",
      subSlug: "girls-tops",
      gender: "GIRLS" as GenderTarget,
      ageGroup: "5-8 Years",
      fabric: "100% Organic Cotton Poplin",
      materialInfo: "Crisp yet supple combed cotton poplin with custom floral eyelet embroidery.",
      careInstructions: "Cold gentle wash. Warm iron on reverse.",
      tags: ["girls", "everyday-essentials", "casual-wear", "sample"],
      regularPrice: 1599,
      salePrice: 1349,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        { url: "/images/prod-girls-top.jpg", altText: "Ivory Broderie Anglaise Girls Blouse", isPrimary: true },
      ],
      variants: [
        { sizeCode: "5Y", colourName: "Warm Ivory", sku: "LL-GRL-005-IVR-5Y", stockQty: 12 },
        { sizeCode: "7Y", colourName: "Warm Ivory", sku: "LL-GRL-005-IVR-7Y", stockQty: 8 },
        { sizeCode: "9-10Y", colourName: "Warm Ivory", sku: "LL-GRL-005-IVR-910Y", stockQty: 5 },
      ],
    },
    {
      name: "Muted Peach Organic Lounge Co-ord Set (Sample)",
      slug: "muted-peach-organic-lounge-coord-set",
      sku: "LL-CRD-006",
      description:
        "Sample Demo Item — Two-piece relaxed French terry cotton sweatshirt and drawstring joggers set in warm muted peach. Designed for travel days, playdates, and cozy evenings.",
      categorySlug: "girls-collection",
      subSlug: "girls-co-ord-sets",
      gender: "UNISEX" as GenderTarget,
      ageGroup: "2-4 Years",
      fabric: "100% Organic French Terry Cotton",
      materialInfo: "260 GSM loop-back organic cotton terry with soft ribbed cuffs.",
      careInstructions: "Machine wash cold. Lay flat to dry.",
      tags: ["winter-collection", "casual-wear", "everyday-essentials", "best-sellers", "sample"],
      regularPrice: 2199,
      salePrice: 1799,
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        { url: "/images/prod-coord-set.jpg", altText: "Muted Peach Kids Organic Co-ord Set", isPrimary: true },
      ],
      variants: [
        { sizeCode: "2-3Y", colourName: "Muted Peach", sku: "LL-CRD-006-PCH-23Y", stockQty: 14 },
        { sizeCode: "5Y", colourName: "Muted Peach", sku: "LL-CRD-006-PCH-5Y", stockQty: 11 },
        { sizeCode: "9-10Y", colourName: "Oatmeal Beige", sku: "LL-CRD-006-OAT-910Y", stockQty: 7 },
      ],
    },
    {
      name: "Heirloom Ivory Silk-Cotton Kurta Set (Sample)",
      slug: "heirloom-ivory-silk-cotton-kurta-set",
      sku: "LL-FES-007",
      description:
        "Sample Demo Item — Crafted in soft Chanderi silk-cotton with subtle antique zari thread detailing along the placket and cuffs, paired with breathable cotton churidar trousers.",
      categorySlug: "boys-collection",
      subSlug: "boys-ethnic-wear",
      gender: "UNISEX" as GenderTarget,
      ageGroup: "5-8 Years",
      fabric: "70% Organic Cotton, 30% Mulberry Silk",
      materialInfo: "Soft cotton mulmul lining throughout so delicate skin stays itch-free.",
      careInstructions: "Dry clean recommended or gentle cold hand wash.",
      tags: ["festive-wear", "party-wear", "best-sellers", "sample"],
      regularPrice: 3499,
      salePrice: 2999,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      images: [
        { url: "/images/prod-festive-kurta.jpg", altText: "Ivory Silk-Cotton Festive Kurta Set", isPrimary: true },
      ],
      variants: [
        { sizeCode: "3-4Y", colourName: "Warm Ivory", sku: "LL-FES-007-IVR-34Y", stockQty: 9 },
        { sizeCode: "6Y", colourName: "Warm Ivory", sku: "LL-FES-007-IVR-6Y", stockQty: 10 },
        { sizeCode: "9-10Y", colourName: "Warm Ivory", sku: "LL-FES-007-IVR-910Y", stockQty: 6 },
      ],
    },
    {
      name: "Dusty Rose Velvet & Tulle Party Dress (Sample)",
      slug: "dusty-rose-velvet-tulle-party-dress",
      sku: "LL-PRT-008",
      description:
        "Sample Demo Item — An enchanting celebration dress combining a soft organic cotton-velvet bodice with flowing layers of featherlight dusty rose tulle and a 100% cotton lining.",
      categorySlug: "girls-collection",
      subSlug: "girls-party-wear",
      gender: "GIRLS" as GenderTarget,
      ageGroup: "5-8 Years",
      fabric: "Cotton Velvet & Soft Layered Tulle",
      materialInfo: "Breathable pure cotton voile inner lining with concealed back zip.",
      careInstructions: "Dry clean or gentle cold hand wash. Steam lightly.",
      tags: ["party-wear", "festive-wear", "girls", "sample"],
      regularPrice: 3999,
      salePrice: 3299,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        { url: "/images/prod-party-dress.jpg", altText: "Dusty Rose Peach Party Dress", isPrimary: true },
      ],
      variants: [
        { sizeCode: "3-4Y", colourName: "Dusty Rose", sku: "LL-PRT-008-ROS-34Y", stockQty: 8 },
        { sizeCode: "5Y", colourName: "Dusty Rose", sku: "LL-PRT-008-ROS-5Y", stockQty: 7 },
        { sizeCode: "9-10Y", colourName: "Dusty Rose", sku: "LL-PRT-008-ROS-910Y", stockQty: 4 },
      ],
    },
    {
      name: "Bandra Linen Junior Relaxed Co-ord (Sample)",
      slug: "bandra-linen-junior-relaxed-coord",
      sku: "LL-TEN-009",
      description:
        "Sample Demo Item — Effortless resort-inspired linen camp shirt and tailored drawstring trouser set tailored specifically for pre-teens and teens aged 9–16 years.",
      categorySlug: "boys-collection",
      subSlug: "boys-co-ord-sets",
      gender: "BOYS" as GenderTarget,
      ageGroup: "13-16 Years",
      fabric: "100% Washed Organic Linen",
      materialInfo: "Pre-shrunk breathable flax weave ideal for Indian coastal and city climates.",
      careInstructions: "Machine wash cold gentle. Hang dry.",
      tags: ["boys", "summer-collection", "casual-wear", "sample"],
      regularPrice: 2799,
      salePrice: 2399,
      isFeatured: false,
      isNewArrival: true,
      isBestSeller: false,
      images: [
        { url: "/images/cat-boys.jpg", altText: "Bandra Linen Junior Relaxed Co-ord", isPrimary: true },
        { url: "/images/prod-boys-shirt.jpg", altText: "Linen Detail", isPrimary: false },
      ],
      variants: [
        { sizeCode: "11-12Y", colourName: "Sage Green", sku: "LL-TEN-009-SAG-1112Y", stockQty: 9 },
        { sizeCode: "13-14Y", colourName: "Sage Green", sku: "LL-TEN-009-SAG-1314Y", stockQty: 10 },
        { sizeCode: "15-16Y", colourName: "Oatmeal Beige", sku: "LL-TEN-009-OAT-1516Y", stockQty: 6 },
      ],
    },
    {
      name: "Soft Muslin Kimono Bodysuit Set (Sample)",
      slug: "soft-muslin-kimono-bodysuit-set",
      sku: "LL-BAB-010",
      description:
        "Sample Demo Item — Wrap-around kimono neckline baby set crafted in undyed warm ivory knit and soft beige cotton bloomers, designed to avoid pulling over delicate newborn heads.",
      categorySlug: "baby-collection",
      subSlug: "baby-sets",
      gender: "BABY" as GenderTarget,
      ageGroup: "6-12 Months",
      fabric: "100% Organic Interlock Cotton",
      materialInfo: "Hypoallergenic, nickel-free snaps, gentle stretch.",
      careInstructions: "Machine wash warm/cold gentle cycle.",
      tags: ["baby", "everyday-essentials", "best-sellers", "sample"],
      regularPrice: 1699,
      salePrice: 1399,
      isFeatured: true,
      isNewArrival: false,
      isBestSeller: true,
      images: [
        { url: "/images/cat-baby.jpg", altText: "Organic Knit Baby Set", isPrimary: true },
        { url: "/images/prod-baby-romper.jpg", altText: "Baby Romper Companion", isPrimary: false },
      ],
      variants: [
        { sizeCode: "6-12M", colourName: "Warm Ivory", sku: "LL-BAB-010-IVR-612M", stockQty: 15 },
        { sizeCode: "12-18M", colourName: "Oatmeal Beige", sku: "LL-BAB-010-OAT-1218M", stockQty: 11 },
        { sizeCode: "18-24M", colourName: "Warm Ivory", sku: "LL-BAB-010-IVR-1824M", stockQty: 8 },
      ],
    },
  ];

  for (const p of sampleProducts) {
    const categoryId = catBySlug.get(p.categorySlug);
    const subcategoryId = catBySlug.get(p.subSlug) ?? null;
    if (!categoryId) continue;

    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        description: p.description,
        categoryId,
        subcategoryId,
        gender: p.gender,
        ageGroup: p.ageGroup,
        brand: "AVIXO",
        fabric: p.fabric,
        materialInfo: p.materialInfo,
        careInstructions: p.careInstructions,
        tags: p.tags,
        purchasePrice: (p as { purchasePrice?: number }).purchasePrice ?? Math.round(p.regularPrice * 0.45),
        regularPrice: p.regularPrice,
        salePrice: p.salePrice,
        taxRate: 12,
        taxCategory: "GST_12",
        status: "PUBLISHED",
        isFeatured: p.isFeatured,
        isNewArrival: p.isNewArrival,
        isBestSeller: p.isBestSeller,
        isDemo: true,
        seoTitle: `${p.name} | AVIXO`,
        seoDescription: p.description.slice(0, 155),
        popularityScore: p.isBestSeller ? 100 : 50,
        images: {
          create: p.images.map((img, idx) => ({
            url: img.url,
            altText: img.altText,
            isPrimary: img.isPrimary,
            sortOrder: idx,
          })),
        },
      },
    });

    for (const v of p.variants) {
      const sizeId = sizeByCode.get(v.sizeCode);
      const colourId = colourByName.get(v.colourName);
      if (!sizeId || !colourId) continue;

      const variant = await prisma.productVariant.create({
        data: {
          productId: created.id,
          sizeId,
          colourId,
          sku: v.sku,
          isActive: true,
        },
      });

      await prisma.inventory.create({
        data: {
          variantId: variant.id,
          stockQty: v.stockQty,
          reservedQty: 0,
          lowStockThreshold: 5,
        },
      });

      await prisma.inventoryTransaction.create({
        data: {
          variantId: variant.id,
          type: "RESTOCK",
          deltaQty: v.stockQty,
          balanceAfter: v.stockQty,
          note: "Initial sample catalog seed stock",
        },
      });
    }
  }
}

async function seedBannersAndCoupons() {
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: "Special Occasion Looks",
          subtitle: "Charming outfits for birthdays, parties and celebrations.",
          badgeText: "OCCASION WEAR",
          ctaText: "Shop Occasion Wear",
          ctaLink: "/collections?collection=party-wear",
          imageUrl: "/images/banners/banner-occasion.jpg",
          placement: "HERO",
          sortOrder: 1,
          isActive: true,
        },
        {
          title: "Collections for Every Little Style",
          subtitle: "Explore Girls, Boys, Baby & Accessories.",
          badgeText: "SHOP BY CATEGORY",
          ctaText: "Shop by Category",
          ctaLink: "/shop",
          imageUrl: "/images/banners/banner-collections.jpg",
          placement: "HERO",
          sortOrder: 2,
          isActive: true,
        },
        {
          title: "The Latest Looks for Little Ones",
          subtitle: "Fresh styles, new colours, new favourites.",
          badgeText: "NEW ARRIVALS",
          ctaText: "Shop New Arrivals",
          ctaLink: "/new-arrivals",
          imageUrl: "/images/banners/banner-new-arrivals.jpg",
          placement: "HERO",
          sortOrder: 3,
          isActive: true,
        },
        {
          title: "Style from Korea",
          subtitle: "Imported fashion for little trendsetters.",
          badgeText: "KOREAN EDIT",
          ctaText: "Explore the Collection",
          ctaLink: "/collections",
          imageUrl: "/images/banners/banner-korea.jpg",
          placement: "HERO",
          sortOrder: 4,
          isActive: true,
        },
        {
          title: "Imported Kidswear",
          subtitle: "Handpicked styles from around the world.",
          badgeText: "GLOBAL CURATION",
          ctaText: "Explore Imported Collection",
          ctaLink: "/collections",
          imageUrl: "/images/banners/banner-imported.jpg",
          placement: "HERO",
          sortOrder: 5,
          isActive: true,
        },
        {
          title: "Everyday Essentials",
          subtitle: "Comfortable, stylish and made for daily adventures.",
          badgeText: "ESSENTIALS",
          ctaText: "Shop Essentials",
          ctaLink: "/collections?collection=everyday-essentials",
          imageUrl: "/images/banners/banner-essentials.jpg",
          placement: "HERO",
          sortOrder: 6,
          isActive: true,
        },
        {
          title: "Festive & Celebration Edit — Save up to 20%",
          subtitle:
            "Use code WELCOME10 for 10% off your first boutique order above ₹1,499, plus complimentary shipping over ₹1,999.",
          badgeText: "LIMITED EDITION",
          ctaText: "Explore Festive Wear",
          ctaLink: "/collections?collection=festive-wear",
          secondaryCtaText: "Shop Sale",
          secondaryCtaLink: "/sale",
          imageUrl: "/images/prod-festive-kurta.jpg",
          placement: "PROMO",
          sortOrder: 1,
          isActive: true,
        },
        {
          title: "@avixo.in",
          subtitle: "Morning light in organic muslin",
          ctaText: "Shop Dress",
          ctaLink: "/girls",
          imageUrl: "/images/cat-girls.jpg",
          placement: "INSTAGRAM",
          sortOrder: 1,
          isActive: true,
        },
        {
          title: "@avixo.in",
          subtitle: "Bandra linen capsule",
          ctaText: "Shop Boys",
          ctaLink: "/boys",
          imageUrl: "/images/cat-boys.jpg",
          placement: "INSTAGRAM",
          sortOrder: 2,
          isActive: true,
        },
        {
          title: "@avixo.in",
          subtitle: "First-day newborn knits",
          ctaText: "Shop Baby",
          ctaLink: "/baby",
          imageUrl: "/images/cat-baby.jpg",
          placement: "INSTAGRAM",
          sortOrder: 3,
          isActive: true,
        },
        {
          title: "@avixo.in",
          subtitle: "Celebration velvet & tulle",
          ctaText: "Shop Party",
          ctaLink: "/collections?collection=party-wear",
          imageUrl: "/images/prod-party-dress.jpg",
          placement: "INSTAGRAM",
          sortOrder: 4,
          isActive: true,
        },
      ],
    });
  }

  await prisma.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      description: "10% off on your first order above ₹1,499 (max ₹500)",
      type: "PERCENTAGE",
      value: 10,
      minOrderValue: 1499,
      maxDiscount: 500,
      perUserLimit: 2,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "FESTIVE500" },
    update: {},
    create: {
      code: "FESTIVE500",
      description: "Flat ₹500 off on festive & celebration orders above ₹3,499",
      type: "FIXED",
      value: 500,
      minOrderValue: 3499,
      perUserLimit: 1,
      isActive: true,
    },
  });

  const couriers = [
    { name: "Delhivery Surface & Air", code: "DELHIVERY", baseRate: 99, isPreferred: true },
    { name: "BlueDart Express", code: "BLUEDART", baseRate: 149, isPreferred: false },
    { name: "Xpressbees", code: "XPRESSBEES", baseRate: 89, isPreferred: false },
  ];
  for (const c of couriers) {
    await prisma.courierPartner.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }
}

async function seedInitialAdminFromEnv() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  const name = process.env.INITIAL_ADMIN_NAME?.trim() || "Store Owner";

  if (!email || !password) {
    console.log(
      "NOTE: INITIAL_ADMIN_PASSWORD is not set. Run `npm run admin:setup` to securely create an admin user."
    );
    return;
  }

  const superAdminRole = await prisma.adminRole.findUnique({
    where: { slug: "super-admin" },
  });
  if (!superAdminRole) return;

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      userType: "ADMIN",
      roleId: superAdminRole.id,
      isActive: true,
      emailVerified: new Date(),
    },
    create: {
      email,
      name,
      passwordHash,
      userType: "ADMIN",
      roleId: superAdminRole.id,
      isActive: true,
      emailVerified: new Date(),
    },
  });
  console.log(`Initial Super Admin provisioned for ${email}`);
}

async function main() {
  console.log("Seeding AVIXO PostgreSQL database...");
  await seedPermissionsAndRoles();
  await seedStoreSettingsAndTemplates();
  await seedSizesAndColours();
  await seedCategories();
  await seedSampleProducts();
  await seedBannersAndCoupons();
  await seedInitialAdminFromEnv();
  console.log("Database seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
