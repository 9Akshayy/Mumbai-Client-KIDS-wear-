import React from "react";
import { getNavCategories, getStoreSettings } from "@/lib/store-data";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { StoreFooter } from "@/components/layout/StoreFooter";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { QuickViewModal } from "@/components/product/QuickViewModal";

export async function StoreShell({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([
    getStoreSettings(),
    getNavCategories(),
  ]);

  const socialLinks = (settings.socialLinks || {}) as {
    instagram?: string;
    pinterest?: string;
    whatsapp?: string;
  };

  return (
    <>
      <StoreHeader
        brandName={settings.brandName}
        tagline={settings.tagline}
        logoUrl={settings.logoUrl || "/images/avixo-logo.png"}
        announcementText={settings.announcementText}
        announcementEnabled={settings.announcementEnabled}
        categories={categories}
      />
      <main className="flex-1">{children}</main>
      <StoreFooter
        brandName={settings.brandName}
        tagline={settings.tagline}
        contactEmail={settings.contactEmail}
        contactPhone={settings.contactPhone}
        storeAddress={settings.storeAddress}
        categories={categories}
        socialLinks={socialLinks}
      />
      <MobileBottomNav />
      <CartDrawer />
      <QuickViewModal />
    </>
  );
}
