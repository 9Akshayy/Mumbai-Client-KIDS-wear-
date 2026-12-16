import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.banner.deleteMany({ where: { placement: "HERO" } });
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
    ],
  });
  console.log(
    "HERO BANNERS UPDATED:",
    await prisma.banner.count({ where: { placement: "HERO" } })
  );
  await prisma.$disconnect();
}

main();
