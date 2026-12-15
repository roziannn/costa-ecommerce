
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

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
        <Script id="costa-theme-init" strategy="beforeInteractive">{`try { if (localStorage.getItem("costa-theme") === "dark") document.documentElement.classList.add("dark"); } catch {}`}</Script>
        <ClerkProvider>{children}</ClerkProvider>
      </body>
    </html>
  );
}
