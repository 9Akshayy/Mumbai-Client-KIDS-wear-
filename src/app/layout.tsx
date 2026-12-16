import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { getStoreSettings } from "@/lib/store-data";
import { getAppUrl } from "@/lib/env";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#F8F5F0",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();
  const baseUrl = getAppUrl();

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: settings.seoTitle,
      template: `%s | ${settings.brandName}`,
    },
    description: settings.seoDescription,
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: settings.brandName,
    },
    formatDetection: {
      telephone: false,
    },
    openGraph: {
      title: settings.seoTitle,
      description: settings.seoDescription,
      type: "website",
      locale: "en_IN",
      siteName: settings.brandName,
    },
    icons: {
      icon: settings.faviconUrl || "/icon.svg",
      apple: "/icon.svg",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getStoreSettings();
  const gaId =
    settings.googleAnalyticsId || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const pixelId =
    settings.metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID;

  const customVars = {
    "--ll-ivory": settings.primaryColor || "#F8F5F0",
    "--ll-beige": settings.secondaryColor || "#E9DFD2",
    "--ll-peach": settings.accentColor || "#E8B9A8",
    "--ll-sage": settings.sageColor || "#A9B5A0",
    "--ll-charcoal": settings.textColor || "#292929",
  } as React.CSSProperties;

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable}`}
      style={customVars}
    >
      <body className="min-h-screen flex flex-col bg-white text-[var(--ll-charcoal)] antialiased selection:bg-[var(--ll-peach)]/30">
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        )}
        {pixelId && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`}
          </Script>
        )}
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
