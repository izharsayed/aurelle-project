import type { AbandonedCart, CartItem } from "@/data/types";
import { getDb } from "./firebase";
import { sanitizeIndianMobile } from "./whatsapp";

const memoryAbandoned = new Map<string, AbandonedCart>();

export async function recordAbandonedCart(
  input: {
    mobileNumber: string;
    customerName?: string;
    email?: string;
    items: CartItem[];
    subtotal: number;
  },
  env?: any,
): Promise<{ success: boolean }> {
  const mobile = sanitizeIndianMobile(String(input.mobileNumber || ""));
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return { success: false };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { success: false };
  }

  const id = `cart_${mobile}`;
  const now = new Date().toISOString();
  const safeItems: CartItem[] = input.items.slice(0, 20).map((it) => ({
    productId: String(it.productId || ""),
    name: String(it.name || ""),
    slug: String(it.slug || ""),
    sku: String(it.sku || ""),
    price: Number(it.price) || 0,
    salePrice: typeof it.salePrice === "number" ? it.salePrice : null,
    image: typeof it.image === "string" && !it.image.startsWith("data:") ? it.image : "",
    color: it.color ? String(it.color) : undefined,
    quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
  }));

  const record: AbandonedCart = {
    id,
    mobileNumber: mobile,
    customerName: input.customerName ? String(input.customerName).trim().slice(0, 80) : undefined,
    email: input.email ? String(input.email).trim().toLowerCase().slice(0, 120) : undefined,
    items: safeItems,
    subtotal: Number(input.subtotal) || 0,
    recovered: false,
    createdAt: memoryAbandoned.get(id)?.createdAt || now,
    updatedAt: now,
  };

  memoryAbandoned.set(id, record);
  try {
    const db = getDb(env);
    await db.collection("abandoned_carts").doc(id).set(record, { merge: true });
  } catch (err) {
    console.warn("⚠️ [Abandoned Carts] Firestore save fallback:", err);
  }
  return { success: true };
}

export async function markCartRecovered(mobileNumber: string, env?: any): Promise<void> {
  const mobile = sanitizeIndianMobile(String(mobileNumber || ""));
  if (!mobile) return;
  const id = `cart_${mobile}`;
  memoryAbandoned.delete(id);
  try {
    const db = getDb(env);
    await db.collection("abandoned_carts").doc(id).delete();
  } catch {
    /* ignore */
  }
}

export async function listAbandonedCarts(env?: any): Promise<AbandonedCart[]> {
  const byId = new Map<string, AbandonedCart>();
  memoryAbandoned.forEach((v, k) => byId.set(k, v));

  try {
    const db = getDb(env);
    const snap = await db.collection("abandoned_carts").get();
    snap.docs.forEach((d: any) => {
      const data = d.data() as AbandonedCart;
      if (data?.mobileNumber && !data.recovered) {
        byId.set(d.id, { ...data, id: d.id });
      }
    });
  } catch (err) {
    console.warn("⚠️ [Abandoned Carts] Firestore read fallback:", err);
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime(),
  );
}

export async function deleteAbandonedCart(id: string, env?: any): Promise<{ success: boolean }> {
  memoryAbandoned.delete(id);
  try {
    const db = getDb(env);
    await db.collection("abandoned_carts").doc(id).delete();
  } catch {
    /* ignore */
  }
  return { success: true };
}
