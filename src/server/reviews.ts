import type { Order, ProductReview, ReviewStatus } from "@/data/types";
import { getDb } from "./firebase";
import { sanitizeIndianMobile } from "./whatsapp";

const memoryReviews = new Map<string, ProductReview>();

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Z";
  return parts
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export interface ReviewsSummary {
  reviews: ProductReview[];
  averageRating: number;
  totalCount: number;
  breakdown: Record<number, number>;
}

export async function getApprovedProductReviews(
  productId: string,
  env?: any,
): Promise<ReviewsSummary> {
  const all = await listAllReviews(env);
  const approved = all
    .filter((r) => r.status === "approved" && (r.productId === productId || r.productSlug === productId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of approved) {
    const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
    breakdown[clamped] = (breakdown[clamped] || 0) + 1;
    sum += clamped;
  }

  return {
    reviews: approved,
    totalCount: approved.length,
    averageRating: approved.length ? Number((sum / approved.length).toFixed(1)) : 0,
    breakdown,
  };
}

export async function listAllReviews(env?: any): Promise<ProductReview[]> {
  const byId = new Map<string, ProductReview>();
  memoryReviews.forEach((v, k) => byId.set(k, v));

  try {
    const db = getDb(env);
    const snap = await db.collection("product_reviews").get();
    snap.docs.forEach((d: any) => {
      const data = d.data() as ProductReview;
      if (data?.productId) {
        byId.set(d.id, { ...data, id: d.id });
      }
    });
  } catch (err) {
    console.warn("⚠️ [Reviews] Firestore read fallback:", err);
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

async function isVerifiedBuyerForProduct(
  mobileNumber: string | null,
  productId: string,
  env?: any,
): Promise<boolean> {
  if (!mobileNumber) return false;
  const clean = sanitizeIndianMobile(mobileNumber);
  try {
    const db = getDb(env);
    const snap = await db.collection("orders").get();
    for (const d of snap.docs) {
      const order = d.data() as Order;
      if (!order?.customer?.mobileNumber) continue;
      if (sanitizeIndianMobile(order.customer.mobileNumber) !== clean) continue;
      if (
        order.status === "PAID" ||
        order.status === "PROCESSING" ||
        order.status === "SHIPPED" ||
        order.status === "DELIVERED" ||
        order.payment?.status === "SUCCESS"
      ) {
        if (order.items?.some((it) => it.productId === productId)) {
          return true;
        }
      }
    }
  } catch {
    /* ignore */
  }
  return false;
}

export async function submitProductReview(
  input: {
    productId: string;
    productSlug?: string;
    productName?: string;
    reviewerName: string;
    rating: number;
    title: string;
    body: string;
    photos?: string[];
  },
  authenticatedMobile: string | null,
  env?: any,
): Promise<{ success: boolean; message: string; review?: ProductReview }> {
  const productId = String(input.productId || "").trim();
  const reviewerName = String(input.reviewerName || "").trim();
  const title = String(input.title || "").trim();
  const body = String(input.body || "").trim();
  const rating = Math.round(Number(input.rating));

  if (!productId) return { success: false, message: "Product ID is required." };
  if (reviewerName.length < 2) return { success: false, message: "Please enter your name." };
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { success: false, message: "Please select a star rating between 1 and 5." };
  }
  if (title.length < 2 || body.length < 8) {
    return { success: false, message: "Please enter a title and at least a short review." };
  }

  // Validate up to 3 photos (HTTPS/relative URLs or compact image data URLs)
  const cleanPhotos: string[] = [];
  if (Array.isArray(input.photos)) {
    for (const raw of input.photos.slice(0, 3)) {
      if (typeof raw !== "string") continue;
      const trimmed = raw.trim();
      const isHttp = trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/api/media/");
      const isSafeDataImg = trimmed.startsWith("data:image/") && trimmed.length <= 650_000;
      if (isHttp || isSafeDataImg) {
        cleanPhotos.push(trimmed);
      }
    }
  }

  const verifiedBuyer = await isVerifiedBuyerForProduct(authenticatedMobile, productId, env);
  const id = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();

  const review: ProductReview = {
    id,
    productId,
    productSlug: String(input.productSlug || productId).trim(),
    productName: String(input.productName || "Zarika Piece").trim(),
    reviewerName: reviewerName.slice(0, 80),
    initials: makeInitials(reviewerName),
    customerMobile: authenticatedMobile || undefined,
    rating,
    title: title.slice(0, 120),
    body: body.slice(0, 1500),
    photos: cleanPhotos.length > 0 ? cleanPhotos : undefined,
    verifiedBuyer,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  memoryReviews.set(id, review);
  try {
    const db = getDb(env);
    await db.collection("product_reviews").doc(id).set(review);
  } catch (err) {
    console.warn("⚠️ [Reviews] Firestore write fallback:", err);
  }

  return {
    success: true,
    message: verifiedBuyer
      ? "Thank you! Your Verified Buyer review has been submitted for quick approval."
      : "Thank you! Your review has been submitted and will appear after moderation.",
    review,
  };
}

export async function updateReviewStatus(
  id: string,
  status: ReviewStatus,
  env?: any,
): Promise<{ success: boolean }> {
  const allowed: ReviewStatus[] = ["pending", "approved", "rejected"];
  if (!allowed.includes(status)) throw new Error("Invalid review status");

  const updatedAt = new Date().toISOString();
  const cached = memoryReviews.get(id);
  if (cached) {
    memoryReviews.set(id, { ...cached, status, updatedAt });
  }

  try {
    const db = getDb(env);
    await db.collection("product_reviews").doc(id).update({ status, updatedAt });
  } catch (err) {
    console.warn("⚠️ [Reviews] Firestore status update error:", err);
  }
  return { success: true };
}

export async function deleteReview(id: string, env?: any): Promise<{ success: boolean }> {
  memoryReviews.delete(id);
  try {
    const db = getDb(env);
    await db.collection("product_reviews").doc(id).delete();
  } catch (err) {
    console.warn("⚠️ [Reviews] Firestore delete error:", err);
  }
  return { success: true };
}
