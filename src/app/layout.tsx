import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Costa Ecommerce",
  description: "A configurable, modular ecommerce platform.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
