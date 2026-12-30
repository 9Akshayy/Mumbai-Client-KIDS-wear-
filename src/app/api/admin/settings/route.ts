import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { recordAuditLog } from "@/lib/services/audit";

export async function GET() {
  try {
    await requireAdmin("settings.write");
    const settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin("settings.write");
    const body = await request.json();

    const updated = await prisma.storeSettings.upsert({
      where: { id: "default" },
      update: {
        brandName: body.brandName,
        tagline: body.tagline,
        logoUrl: body.logoUrl || null,
        faviconUrl: body.faviconUrl || null,
        primaryColor: body.primaryColor,
        secondaryColor: body.secondaryColor,
        accentColor: body.accentColor,
        sageColor: body.sageColor,
        textColor: body.textColor,
        announcementText: body.announcementText,
        announcementEnabled: Boolean(body.announcementEnabled),
        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone,
        storeAddress: body.storeAddress,
        socialLinks: body.socialLinks ?? undefined,
        shippingCharge: Number(body.shippingCharge ?? 99),
        expressShippingCharge: Number(body.expressShippingCharge ?? 149),
        freeShippingThreshold: Number(body.freeShippingThreshold ?? 1999),
        codEnabled: Boolean(body.codEnabled),
        codFee: Number(body.codFee ?? 49),
        defaultTaxRate: Number(body.defaultTaxRate ?? 12),
        returnPolicyDays: Number(body.returnPolicyDays ?? 14),
        aboutContent: body.aboutContent ?? undefined,
        homepageSections: body.homepageSections ?? undefined,
        seoTitle: body.seoTitle,
        seoDescription: body.seoDescription,
        googleAnalyticsId: body.googleAnalyticsId || null,
        metaPixelId: body.metaPixelId || null,
      },
      create: {
        id: "default",
        brandName: body.brandName || "AVIXO",
      },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "STORE_SETTINGS_UPDATE",
      entityType: "StoreSettings",
      entityId: "default",
      newValues: { brandName: updated.brandName },
    });
    revalidatePath("/", "layout");

    return NextResponse.json({ settings: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update settings" }, { status: 400 });
  }
}
