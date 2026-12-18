
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";
import ThemeInitializer from "@/components/theme-initializer";
import NavigationProgress from "@/components/navigation-progress";
import StorefrontAnalyticsTracker from "@/components/analytics/storefront-analytics-tracker";

export const metadata: Metadata = {
  title: "Costa Ecommerce",
  description: "A configurable, modular ecommerce platform.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body>
        <NavigationProgress />
        <StorefrontAnalyticsTracker />
        <ThemeInitializer />
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  );
}
