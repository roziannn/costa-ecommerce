import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import "./globals.css";
import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import ThemeInitializer from "@/components/theme-initializer";
import NavigationProgress from "@/components/navigation-progress";
import StorefrontAnalyticsTracker from "@/components/analytics/storefront-analytics-tracker";

// Ikon tab browser mengikuti logo web yang diatur di Admin > Settings.
async function getBrandIcons(): Promise<Metadata["icons"]> {
  try {
    const [preference] = await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
      .innerJoin(stores, eq(storeSettings.storeId, stores.id))
      .where(and(eq(stores.slug, "costa-demo"), eq(storeSettings.settingKey, "admin_preferences"))).limit(1);
    const { logoUrl, darkLogoUrl } = (preference?.settingValue ?? {}) as { logoUrl?: string; darkLogoUrl?: string };
    if (!logoUrl) return undefined;
    return {
      icon: darkLogoUrl
        ? [
            { url: logoUrl, media: "(prefers-color-scheme: light)" },
            { url: darkLogoUrl, media: "(prefers-color-scheme: dark)" },
          ]
        : logoUrl,
      apple: logoUrl,
    };
  } catch {
    return undefined;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Costa Ecommerce",
    description: "A configurable, modular ecommerce platform.",
    icons: await getBrandIcons(),
  };
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <NavigationProgress />
        <StorefrontAnalyticsTracker />
        <ThemeInitializer />
        {children}
      </body>
    </html>
  );
}
