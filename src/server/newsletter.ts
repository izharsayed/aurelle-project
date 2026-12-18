import { getDb } from "./firebase";

export interface NewsletterSubscriber {
  id: string;
  email: string;
  source: string;
  voucherCode: string;
  subscribedAt: string;
}

const memorySubscribers = new Map<string, NewsletterSubscriber>();

function emailToDocId(email: string): string {
  return `sub_${email.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
}

export async function subscribeNewsletter(
  rawEmail: string,
  source = "footer_form",
  env?: any,
): Promise<{
  success: boolean;
  alreadySubscribed?: boolean;
  voucherCode?: string;
  message: string;
}> {
  const email = String(rawEmail || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      success: false,
      message: "Please enter a valid email address.",
    };
  }

  const id = emailToDocId(email);
  const voucherCode = "WELCOME100";
  const now = new Date().toISOString();

  try {
    const db = getDb(env);
    const ref = db.collection("newsletter_subscribers").doc(id);
    const existing = await ref.get();
    if (existing.exists) {
      return {
        success: true,
        alreadySubscribed: true,
        voucherCode,
        message: "You're already on the list! Use code WELCOME100 on your order above ₹999.",
      };
    }

    const record: NewsletterSubscriber = {
      id,
      email,
      source,
      voucherCode,
      subscribedAt: now,
    };
    await ref.set(record);
    memorySubscribers.set(id, record);
    return {
      success: true,
      alreadySubscribed: false,
      voucherCode,
      message: "Welcome to Zarika! Use code WELCOME100 for ₹100 off your first order above ₹999.",
    };
  } catch (err) {
    console.warn("⚠️ [Newsletter] Firestore save fallback:", err);
    if (memorySubscribers.has(id)) {
      return {
        success: true,
        alreadySubscribed: true,
        voucherCode,
        message: "You're already on the list! Use code WELCOME100 on your order above ₹999.",
      };
    }
    memorySubscribers.set(id, { id, email, source, voucherCode, subscribedAt: now });
    return {
      success: true,
      alreadySubscribed: false,
      voucherCode,
      message: "Welcome to Zarika! Use code WELCOME100 for ₹100 off your first order above ₹999.",
    };
  }
}

export async function getNewsletterSubscribers(env?: any): Promise<NewsletterSubscriber[]> {
  const byId = new Map<string, NewsletterSubscriber>();
  memorySubscribers.forEach((v, k) => byId.set(k, v));

  try {
    const db = getDb(env);
    const snap = await db.collection("newsletter_subscribers").get();
    snap.docs.forEach((d: any) => {
      const data = d.data() as NewsletterSubscriber;
      if (data?.email) {
        byId.set(d.id, { ...data, id: d.id });
      }
    });
  } catch (err) {
    console.warn("⚠️ [Newsletter] Firestore list fallback:", err);
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.subscribedAt || 0).getTime() - new Date(a.subscribedAt || 0).getTime(),
  );
}

export async function deleteNewsletterSubscriber(id: string, env?: any): Promise<{ success: boolean }> {
  memorySubscribers.delete(id);
  try {
    const db = getDb(env);
    await db.collection("newsletter_subscribers").doc(id).delete();
  } catch (err) {
    console.warn("⚠️ [Newsletter] Delete error:", err);
  }
  return { success: true };
}
