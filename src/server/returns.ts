import type { Order, ReturnRequest, ReturnRequestStatus, ReturnRequestType } from "@/data/types";
import { getDb } from "./firebase";
import { sanitizeIndianMobile } from "./whatsapp";

const memoryReturns = new Map<string, ReturnRequest>();

export async function createReturnRequest(
  input: {
    orderId: string;
    type: ReturnRequestType;
    reason: string;
    notes?: string;
  },
  authenticatedMobile: string,
  env?: any,
): Promise<{ success: boolean; message: string; request?: ReturnRequest }> {
  const orderId = String(input.orderId || "").trim();
  const reason = String(input.reason || "").trim();
  const type: ReturnRequestType = input.type === "EXCHANGE" ? "EXCHANGE" : "RETURN";

  if (!orderId) return { success: false, message: "Order ID is required." };
  if (!reason) return { success: false, message: "Please select a reason." };

  const db = getDb(env);
  const orderSnap = await db.collection("orders").doc(orderId).get();
  if (!orderSnap.exists) {
    return { success: false, message: "Order not found." };
  }

  const order = orderSnap.data() as Order;
  const orderPhone = sanitizeIndianMobile(order?.customer?.mobileNumber || "");
  const userPhone = sanitizeIndianMobile(authenticatedMobile);
  if (orderPhone !== userPhone) {
    return { success: false, message: "You can only request returns for your own orders." };
  }

  const id = `ret_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const record: ReturnRequest = {
    id,
    orderId,
    customerMobile: userPhone,
    customerName: order.customer.fullName || "Patron",
    type,
    reason: reason.slice(0, 200),
    notes: input.notes ? String(input.notes).trim().slice(0, 600) : undefined,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
  };

  memoryReturns.set(id, record);
  try {
    await db.collection("return_requests").doc(id).set(record);
  } catch (err) {
    console.warn("⚠️ [Returns] Firestore save fallback:", err);
  }

  return {
    success: true,
    message: `${type === "EXCHANGE" ? "Exchange" : "Return"} request submitted for order ${orderId}. Our concierge will reach out shortly.`,
    request: record,
  };
}

export async function listReturnRequests(env?: any): Promise<ReturnRequest[]> {
  const byId = new Map<string, ReturnRequest>();
  memoryReturns.forEach((v, k) => byId.set(k, v));

  try {
    const db = getDb(env);
    const snap = await db.collection("return_requests").get();
    snap.docs.forEach((d: any) => {
      const data = d.data() as ReturnRequest;
      if (data?.orderId) byId.set(d.id, { ...data, id: d.id });
    });
  } catch (err) {
    console.warn("⚠️ [Returns] Firestore read fallback:", err);
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
  );
}

export async function updateReturnRequestStatus(
  id: string,
  status: ReturnRequestStatus,
  adminNote?: string,
  env?: any,
): Promise<{ success: boolean }> {
  const allowed: ReturnRequestStatus[] = ["PENDING", "APPROVED", "REJECTED", "COMPLETED"];
  if (!allowed.includes(status)) throw new Error("Invalid return status");

  const updatedAt = new Date().toISOString();
  const cached = memoryReturns.get(id);
  if (cached) {
    memoryReturns.set(id, { ...cached, status, adminNote, updatedAt });
  }

  try {
    const db = getDb(env);
    await db.collection("return_requests").doc(id).update({
      status,
      ...(adminNote !== undefined ? { adminNote } : {}),
      updatedAt,
    });
  } catch (err) {
    console.warn("⚠️ [Returns] Update error:", err);
  }
  return { success: true };
}
