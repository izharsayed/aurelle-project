import { getDb } from "./firebase";

export interface PublicStoreSettings {
  whatsappNumber: string;
  updatedAt?: string;
}

export async function getPublicStoreSettings(env?: any): Promise<PublicStoreSettings> {
  try {
    const db = getDb(env);
    const snap = await db.collection("settings").doc("store").get();
    if (snap.exists) {
      const data = snap.data() || {};
      return {
        whatsappNumber: typeof data.whatsappNumber === "string" ? data.whatsappNumber : "",
        updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : undefined,
      };
    }
  } catch (err) {
    console.warn("⚠️ [Store Settings] Failed to fetch:", err);
  }
  return { whatsappNumber: "" };
}

export async function savePublicStoreSettings(
  updates: Partial<PublicStoreSettings>,
  env?: any,
): Promise<PublicStoreSettings> {
  const sanitizedNumber = String(updates.whatsappNumber ?? "").replace(/[^0-9]/g, "");
  const payload: PublicStoreSettings = {
    whatsappNumber: sanitizedNumber,
    updatedAt: new Date().toISOString(),
  };
  const db = getDb(env);
  await db.collection("settings").doc("store").set(payload, { merge: true });
  return payload;
}
