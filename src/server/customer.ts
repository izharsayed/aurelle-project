import type { CustomerProfile, Order, SavedAddress } from "@/data/types";
import { getDb } from "./firebase";
import { sanitizeIndianMobile } from "./whatsapp";

const TOKEN_SECRET = "zarika_royal_patron_luxury_secret_2026_jwt";
const TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/**
 * Encodes string to base64url
 */
function base64UrlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Decodes base64url to string
 */
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Creates a cryptographically signed auth session token for a customer
 */
export async function createCustomerAuthToken(
  mobileNumber: string,
  secret = TOKEN_SECRET,
): Promise<{ token: string; expiresAt: number }> {
  const mobile = sanitizeIndianMobile(mobileNumber);
  const now = Date.now();
  const expiresAt = now + TOKEN_EXPIRY_MS;

  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    sub: mobile,
    iss: "zarika-fine-jewelry",
    iat: Math.floor(now / 1000),
    exp: Math.floor(expiresAt / 1000),
  };

  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const dataToSign = `${headerB64}.${payloadB64}`;

  // Sign with Web Crypto HMAC SHA-256
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const sigBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(dataToSign));
  const sigArray = new Uint8Array(sigBuffer);
  let sigBinary = "";
  for (let i = 0; i < sigArray.byteLength; i++) {
    sigBinary += String.fromCharCode(sigArray[i]);
  }
  const sigB64 = btoa(sigBinary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const token = `${headerB64}.${payloadB64}.${sigB64}`;
  return { token, expiresAt };
}

/**
 * Verifies customer session token and returns sanitized mobile number
 */
export async function verifyCustomerAuthToken(
  token: string,
  secret = TOKEN_SECRET,
): Promise<{ valid: boolean; mobileNumber?: string }> {
  if (!token || typeof token !== "string") return { valid: false };

  const parts = token.split(".");
  if (parts.length !== 3) return { valid: false };

  const [headerB64, payloadB64, sigB64] = parts;

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );

    // Decode provided signature
    let sigBase64 = sigB64.replace(/-/g, "+").replace(/_/g, "/");
    while (sigBase64.length % 4) sigBase64 += "=";
    const sigBinary = atob(sigBase64);
    const sigBytes = new Uint8Array(sigBinary.length);
    for (let i = 0; i < sigBinary.length; i++) {
      sigBytes[i] = sigBinary.charCodeAt(i);
    }

    const dataToVerify = `${headerB64}.${payloadB64}`;
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      enc.encode(dataToVerify),
    );

    if (!isValid) return { valid: false };

    const payloadJson = base64UrlDecode(payloadB64);
    const payload = JSON.parse(payloadJson);

    // Expiration check
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return { valid: false };
    }

    return { valid: true, mobileNumber: payload.sub };
  } catch {
    return { valid: false };
  }
}

/**
 * Extracts and verifies customer mobile from Authorization header
 * e.g. "Bearer <token>"
 */
export async function getAuthenticatedCustomerMobile(
  authHeader: string | null | undefined,
  secret = TOKEN_SECRET,
): Promise<string | null> {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) return null;

  const res = await verifyCustomerAuthToken(match[1].trim(), secret);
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
