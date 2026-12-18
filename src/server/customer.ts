import type { CustomerProfile, Order, SavedAddress } from "@/data/types";
import { getDb } from "./firebase";
import { sanitizeIndianMobile } from "./whatsapp";
import { getJwtSecret, signJwt, verifyJwt } from "./auth";

const TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/**
 * Creates a cryptographically signed auth session token for a customer
 */
export async function createCustomerAuthToken(
  mobileNumber: string,
  env?: any,
): Promise<{ token: string; expiresAt: number }> {
  const mobile = sanitizeIndianMobile(mobileNumber);
  const secret = await getJwtSecret(env);
  return signJwt(
    {
      sub: mobile,
      iss: "zarika-fine-jewelry",
      role: "customer",
    },
    secret,
    TOKEN_EXPIRY_MS,
  );
}

/**
 * Verifies customer session token and returns sanitized mobile number
 */
export async function verifyCustomerAuthToken(
  token: string,
  env?: any,
): Promise<{ valid: boolean; mobileNumber?: string }> {
  const secret = await getJwtSecret(env);
  const res = await verifyJwt(token, secret);
  if (!res.valid || !res.payload?.["sub"]) return { valid: false };
  if (res.payload["iss"] !== "zarika-fine-jewelry") return { valid: false };
  return { valid: true, mobileNumber: String(res.payload["sub"]) };
}

/**
 * Extracts and verifies customer mobile from Authorization header
 * e.g. "Bearer <token>"
 */
export async function getAuthenticatedCustomerMobile(
  authHeader: string | null | undefined,
  env?: any,
): Promise<string | null> {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) return null;

  const res = await verifyCustomerAuthToken(match[1].trim(), env);
  return res.valid && res.mobileNumber ? res.mobileNumber : null;
}

/**
 * Fetches customer profile from Cloud Firestore
 */
export async function getCustomerProfile(
  mobileNumber: string,
  env?: any,
): Promise<CustomerProfile | null> {
  const mobile = sanitizeIndianMobile(mobileNumber);
  if (!mobile) return null;

  try {
    const db = getDb(env);
    const docRef = db.collection("customers").doc(`cust_${mobile}`);
    const snap = await docRef.get();

    if (!snap.exists) {
      return null;
    }

    const data = snap.data();
    return {
      id: `cust_${mobile}`,
      mobileNumber: mobile,
      fullName: data.fullName || "",
      email: data.email || "",
      address: data.address || "",
      city: data.city || "",
      state: data.state || "",
      pincode: data.pincode || "",
      phoneVerified: data.phoneVerified ?? true,
      verifiedVia: data.verifiedVia || "whatsapp",
      addresses: Array.isArray(data.addresses) ? data.addresses : [],
      defaultAddressId: data.defaultAddressId,
      wishlist: Array.isArray(data.wishlist) ? data.wishlist : [],
      dateOfBirth: data.dateOfBirth,
      anniversary: data.anniversary,
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt || new Date().toISOString(),
      lastLoginAt: data.lastLoginAt,
    };
  } catch (err) {
    console.error("❌ [Customer] Failed to get customer profile:", err);
    return null;
  }
}

/**
 * Saves or updates customer profile in Firestore
 */
export async function saveOrUpdateCustomerProfile(
  mobileNumber: string,
  updates: Partial<CustomerProfile>,
  env?: any,
): Promise<CustomerProfile> {
  const mobile = sanitizeIndianMobile(mobileNumber);
  if (!mobile) throw new Error("Valid mobile number is required.");

  const db = getDb(env);
  const docRef = db.collection("customers").doc(`cust_${mobile}`);
  const snap = await docRef.get();
  const now = new Date().toISOString();

  let existingData: Record<string, any> = {};
  if (snap.exists) {
    existingData = snap.data();
  }

  // Preserve addresses or initialize if not present
  let addresses: SavedAddress[] = updates.addresses || existingData.addresses || [];

  // If primary address fields are provided and no saved addresses exist, create default "Home" address
  if (addresses.length === 0 && (updates.address || existingData.address)) {
    const defaultAddr: SavedAddress = {
      id: `addr_${Date.now()}`,
      label: "Home",
      fullName: updates.fullName || existingData.fullName || "",
      mobileNumber: mobile,
      address: updates.address || existingData.address || "",
      city: updates.city || existingData.city || "",
      state: updates.state || existingData.state || "Rajasthan",
      pincode: updates.pincode || existingData.pincode || "",
      isDefault: true,
    };
    addresses = [defaultAddr];
  }

  const profileData: CustomerProfile = {
    id: `cust_${mobile}`,
    mobileNumber: mobile,
    fullName: (updates.fullName !== undefined ? updates.fullName : existingData.fullName || "").trim(),
    email: (updates.email !== undefined ? updates.email : existingData.email || "").trim().toLowerCase(),
    address: (updates.address !== undefined ? updates.address : existingData.address || "").trim(),
    city: (updates.city !== undefined ? updates.city : existingData.city || "").trim(),
    state: (updates.state !== undefined ? updates.state : existingData.state || "").trim(),
    pincode: (updates.pincode !== undefined ? updates.pincode : existingData.pincode || "").trim(),
    phoneVerified: true,
    verifiedVia: "whatsapp",
    addresses,
    defaultAddressId: updates.defaultAddressId || existingData.defaultAddressId || (addresses[0]?.id),
    wishlist: Array.isArray(updates.wishlist)
      ? Array.from(new Set(updates.wishlist.filter((id) => typeof id === "string")))
      : Array.isArray(existingData.wishlist)
        ? existingData.wishlist
        : [],
    dateOfBirth: updates.dateOfBirth || existingData.dateOfBirth,
    anniversary: updates.anniversary || existingData.anniversary,
    createdAt: existingData.createdAt || now,
    updatedAt: now,
    lastLoginAt: updates.lastLoginAt || existingData.lastLoginAt || now,
  };

  await docRef.set(profileData, { merge: true });
  return profileData;
}

/**
 * Adds or updates a saved delivery address for a customer
 */
export async function saveCustomerAddress(
  mobileNumber: string,
  addressInput: Omit<SavedAddress, "id"> & { id?: string },
  env?: any,
): Promise<{ success: boolean; addresses: SavedAddress[]; defaultAddressId?: string }> {
  const profile = await getCustomerProfile(mobileNumber, env);
  const currentAddresses: SavedAddress[] = profile?.addresses ? [...profile.addresses] : [];

  const addressId = addressInput.id || `addr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const isDefault = addressInput.isDefault || currentAddresses.length === 0;

  const newAddress: SavedAddress = {
    id: addressId,
    label: (addressInput.label || "Home").trim(),
    fullName: addressInput.fullName.trim(),
    mobileNumber: sanitizeIndianMobile(addressInput.mobileNumber || mobileNumber),
    address: addressInput.address.trim(),
    city: addressInput.city.trim(),
    state: addressInput.state.trim(),
    pincode: addressInput.pincode.trim(),
    isDefault,
  };

  let updatedAddresses: SavedAddress[];
  const existingIdx = currentAddresses.findIndex((a) => a.id === addressId);

  if (existingIdx >= 0) {
    updatedAddresses = currentAddresses.map((a, idx) => {
      if (idx === existingIdx) return newAddress;
      if (isDefault) return { ...a, isDefault: false };
      return a;
    });
  } else {
    if (isDefault) {
      updatedAddresses = currentAddresses.map((a) => ({ ...a, isDefault: false }));
      updatedAddresses.push(newAddress);
    } else {
      updatedAddresses = [...currentAddresses, newAddress];
    }
  }

  const defaultAddressId = isDefault
    ? addressId
    : profile?.defaultAddressId || updatedAddresses[0]?.id;

  await saveOrUpdateCustomerProfile(
    mobileNumber,
    {
      addresses: updatedAddresses,
      defaultAddressId,
      // If default address, sync top-level address fields for convenience
      ...(isDefault
        ? {
            address: newAddress.address,
            city: newAddress.city,
            state: newAddress.state,
            pincode: newAddress.pincode,
          }
        : {}),
    },
    env,
  );

  return { success: true, addresses: updatedAddresses, defaultAddressId };
}

/**
 * Deletes a saved delivery address
 */
export async function deleteCustomerAddress(
  mobileNumber: string,
  addressId: string,
  env?: any,
): Promise<{ success: boolean; addresses: SavedAddress[] }> {
  const profile = await getCustomerProfile(mobileNumber, env);
  if (!profile || !profile.addresses) {
    return { success: true, addresses: [] };
  }

  const updatedAddresses = profile.addresses.filter((a) => a.id !== addressId);
  const remainingDefault = updatedAddresses.find((a) => a.isDefault);
  const newDefaultId = remainingDefault ? remainingDefault.id : updatedAddresses[0]?.id;

  if (updatedAddresses.length > 0 && !remainingDefault && updatedAddresses[0]) {
    updatedAddresses[0].isDefault = true;
  }

  await saveOrUpdateCustomerProfile(
    mobileNumber,
    {
      addresses: updatedAddresses,
      defaultAddressId: newDefaultId,
    },
    env,
  );

  return { success: true, addresses: updatedAddresses };
}

/**
 * Retrieves all past orders belonging to this customer
 */
export async function getCustomerOrders(
  mobileNumber: string,
  env?: any,
): Promise<Order[]> {
  const mobile = sanitizeIndianMobile(mobileNumber);
  if (!mobile) return [];

  try {
    const db = getDb(env);
    const snap = await db.collection("orders").get();

    const orders: Order[] = [];
    snap.docs.forEach((d: any) => {
      const order = d.data() as Order;
      if (order && order.customer) {
        const orderPhone = sanitizeIndianMobile(order.customer.mobileNumber || "");
        if (orderPhone === mobile || order.customerId === `cust_${mobile}`) {
          orders.push({
            ...order,
            id: d.id,
          });
        }
      }
    });

    // Sort newest to oldest
    orders.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime(),
    );

    return orders;
  } catch (err) {
    console.error("❌ [Customer] Failed to get customer orders:", err);
    return [];
  }
}

export interface CustomerCrmRecord extends CustomerProfile {
  orderCount: number;
  paidOrderCount: number;
  totalSpent: number;
  lastOrderAt?: string;
}

/**
 * Admin CRM: Returns all registered patrons joined with order count & lifetime spend.
 */
export async function listAllCustomersWithStats(env?: any): Promise<CustomerCrmRecord[]> {
  try {
    const db = getDb(env);
    const [custSnap, orderSnap] = await Promise.all([
      db.collection("customers").get(),
      db.collection("orders").get(),
    ]);

    const statsByMobile = new Map<
      string,
      { orderCount: number; paidOrderCount: number; totalSpent: number; lastOrderAt?: string }
    >();

    orderSnap.docs.forEach((d: any) => {
      const o = d.data() as Order;
      const phone = sanitizeIndianMobile(o?.customer?.mobileNumber || "");
      if (!phone) return;
      const prev = statsByMobile.get(phone) || {
        orderCount: 0,
        paidOrderCount: 0,
        totalSpent: 0,
      };
      prev.orderCount += 1;
      const isPaid =
        o.status === "PAID" ||
        o.status === "PROCESSING" ||
        o.status === "SHIPPED" ||
        o.status === "DELIVERED" ||
        o.payment?.status === "SUCCESS";
      if (isPaid) {
        prev.paidOrderCount += 1;
        prev.totalSpent += Number(o.totalAmount) || 0;
      }
      if (!prev.lastOrderAt || new Date(o.createdAt) > new Date(prev.lastOrderAt)) {
        prev.lastOrderAt = o.createdAt;
      }
      statsByMobile.set(phone, prev);
    });

    const customers: CustomerCrmRecord[] = [];
    custSnap.docs.forEach((d: any) => {
      const c = d.data() as CustomerProfile;
      const phone = sanitizeIndianMobile(c?.mobileNumber || d.id.replace(/^cust_/, ""));
      if (!phone) return;
      const stat = statsByMobile.get(phone) || {
        orderCount: 0,
        paidOrderCount: 0,
        totalSpent: 0,
      };
      customers.push({
        id: d.id,
        mobileNumber: phone,
        fullName: c.fullName || "",
        email: c.email || "",
        city: c.city || "",
        state: c.state || "",
        pincode: c.pincode || "",
        phoneVerified: Boolean(c.phoneVerified ?? true),
        verifiedVia: c.verifiedVia || "whatsapp",
        addresses: Array.isArray(c.addresses) ? c.addresses : [],
        wishlist: Array.isArray(c.wishlist) ? c.wishlist : [],
        dateOfBirth: c.dateOfBirth,
        anniversary: c.anniversary,
        createdAt: c.createdAt,
        lastLoginAt: c.lastLoginAt,
        ...stat,
      });
    });

    return customers.sort((a, b) => b.totalSpent - a.totalSpent || b.orderCount - a.orderCount);
  } catch (err) {
    console.error("❌ [Customer CRM] Failed to list customers:", err);
    return [];
  }
}
