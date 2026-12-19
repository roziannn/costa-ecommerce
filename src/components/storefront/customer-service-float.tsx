import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { stores, storeSettings } from "@/db/schema";
import CustomerServiceFloatClient, { type CustomerServiceContacts } from "./customer-service-float-client";

export default async function CustomerServiceFloat() {
  const [store] = await db.select({ id: stores.id }).from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active"))).limit(1);
  const [record] = store ? await db.select({ settingValue: storeSettings.settingValue }).from(storeSettings)
    .where(and(eq(storeSettings.storeId, store.id), eq(storeSettings.settingKey, "admin_preferences"))).limit(1) : [];
  const saved = (record?.settingValue ?? {}) as CustomerServiceContacts;
  const contacts: CustomerServiceContacts = {
    whatsappNumber: saved.whatsappNumber,
    instagramUrl: saved.instagramUrl,
    tiktokUrl: saved.tiktokUrl,
    facebookUrl: saved.facebookUrl,
    youtubeUrl: saved.youtubeUrl,
    contactEmail: saved.contactEmail,
  };
  return <CustomerServiceFloatClient contacts={contacts}/>;
}
