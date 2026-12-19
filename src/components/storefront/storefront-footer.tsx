import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import StorefrontFooterClient from "./storefront-footer-client";

type FooterPreferences = {
  siteName?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  contactEmail?: string;
};

export default async function StorefrontFooter() {
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [record] = store ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const saved = (record?.settingValue ?? {}) as FooterPreferences;

  return (
    <StorefrontFooterClient
      siteName={saved.siteName || "Costa"}
      contacts={{
        whatsappNumber: saved.whatsappNumber?.trim() || "",
        instagramUrl: saved.instagramUrl?.trim() || "",
        tiktokUrl: saved.tiktokUrl?.trim() || "",
        facebookUrl: saved.facebookUrl?.trim() || "",
        youtubeUrl: saved.youtubeUrl?.trim() || "",
        contactEmail: saved.contactEmail?.trim() || "",
      }}
    />
  );
}
