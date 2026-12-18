import { getDb } from "./firebase";

const ADMIN_COOKIE_NAME = "zarika_admin_token";
const ADMIN_TOKEN_EXPIRY_MS = 12 * 60 * 60 * 1000; // 12 hours

const g = globalThis as any;

function getEnvValue(key: string, env?: any): string | undefined {
  const fromEnv = env?.[key];
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim();

  const fromGlobal = g.__env__?.[key];
  if (typeof fromGlobal === "string" && fromGlobal.trim()) return fromGlobal.trim();

  if (typeof process !== "undefined" && process.env?.[key]?.trim()) {
    return process.env[key]!.trim();
  }

  return undefined;
}

export function isProductionEnv(env?: any): boolean {
  const environment = (getEnvValue("ENVIRONMENT", env) || getEnvValue("NODE_ENV", env) || "").toLowerCase();
  if (environment === "production" || environment === "prod") return true;
  // Cloudflare Workers production deployments have real Firebase private keys configured
  if (getEnvValue("FIREBASE_PRIVATE_KEY", env) && getEnvValue("CASHFREE_ENV", env) === "PRODUCTION") {
    return true;
  }
  return false;
}

/**
 * Resolves the HMAC signing secret without hardcoding any secret in source code.
 * Priority:
 * 1. JWT_SECRET / AUTH_SECRET environment secret (recommended)
 * 2. SHA-256 derived secret from FIREBASE_PRIVATE_KEY (unique per production deployment)
 * 3. Per-process random CSPRNG secret (local development fallback only)
 */
export async function getJwtSecret(env?: any): Promise<string> {
  const explicit = getEnvValue("JWT_SECRET", env) || getEnvValue("AUTH_SECRET", env);
  if (explicit) return explicit;

  const fbKey = getEnvValue("FIREBASE_PRIVATE_KEY", env);
  if (fbKey) {
    const hash = await sha256Hex(`zarika-jwt-v1:${fbKey}`);
    return hash;
  }

  if (!g.__zarikaEphemeralJwtSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    g.__zarikaEphemeralJwtSecret = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    console.warn(
      "⚠️ [Security] JWT_SECRET is not set. Using an ephemeral dev secret (sessions reset on server restart). Set JWT_SECRET in production.",
    );
  }
  return g.__zarikaEphemeralJwtSecret as string;
}

export function base64UrlEncode(input: string | Uint8Array): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlDecode(str: string): Uint8Array {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function signJwt(
  payload: Record<string, unknown>,
  secret: string,
  expiryMs: number,
): Promise<{ token: string; expiresAt: number }> {
  const now = Date.now();
  const expiresAt = now + expiryMs;
  const header = { alg: "HS256", typ: "JWT" };
  const fullPayload = {
    ...payload,
    iat: Math.floor(now / 1000),
    exp: Math.floor(expiresAt / 1000),
  };

  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const dataToSign = `${headerB64}.${payloadB64}`;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(dataToSign));
  const sigB64 = base64UrlEncode(new Uint8Array(sigBuffer));

  return { token: `${dataToSign}.${sigB64}`, expiresAt };
}

export async function verifyJwt(
  token: string,
  secret: string,
): Promise<{ valid: boolean; payload?: Record<string, any> }> {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 3) return { valid: false };

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return { valid: false };

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const sigBytes = base64UrlDecode(sigB64);
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes as BufferSource,
      enc.encode(`${headerB64}.${payloadB64}`),
    );
    if (!ok) return { valid: false };

    const payloadJson = new TextDecoder().decode(base64UrlDecode(payloadB64));
    const payload = JSON.parse(payloadJson);
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return { valid: false };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false };
  }
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function extractBearerOrCookie(request: Request, cookieName: string): string | null {
  const auth = request.headers.get("Authorization");
  if (auth) {
    const m = auth.match(/^Bearer\s+(.+)$/i);
    if (m?.[1]) return m[1].trim();
  }
  return parseCookieHeader(request.headers.get("Cookie"), cookieName);
}

/**
 * Verifies Admin PIN against:
 * 1. Firestore `settings/admin` hashed PIN (if changed via Admin Settings UI)
 * 2. `ADMIN_PIN` env secret
 * 3. Local dev fallback `"1234"` (ONLY when not production and no env PIN is set)
 */
export async function verifyAdminPin(
  inputPin: string,
  env?: any,
): Promise<{ valid: boolean; usingDefaultPin: boolean; misconfigured?: boolean; message?: string }> {
  const candidate = (inputPin || "").trim();
  if (!candidate) {
    return { valid: false, usingDefaultPin: false, message: "PIN is required." };
  }

  // 1. Check Firestore hashed PIN first
  try {
    const db = getDb(env);
    const snap = await db.collection("settings").doc("admin").get();
    if (snap.exists) {
      const data = snap.data() || {};
      if (data.pinHash && data.pinSalt) {
        const computed = await sha256Hex(`${data.pinSalt}:${candidate}`);
        return {
          valid: timingSafeEqualStr(computed, String(data.pinHash)),
          usingDefaultPin: false,
        };
      }
    }
  } catch (err) {
    console.warn("⚠️ [Admin Auth] Could not read settings/admin PIN:", err);
  }

  // 2. Check ADMIN_PIN env secret
  const envPin = getEnvValue("ADMIN_PIN", env);
  if (envPin) {
    return {
      valid: timingSafeEqualStr(candidate, envPin),
      usingDefaultPin: envPin === "1234",
    };
  }

  // 3. Production safety guard: refuse default PIN if real live production env is set
  if (isProductionEnv(env)) {
    return {
      valid: false,
      usingDefaultPin: false,
      misconfigured: true,
      message: "ADMIN_PIN secret is not configured on the server. Set ADMIN_PIN in environment variables.",
    };
  }

  // 4. Local / sandbox dev fallback
  console.warn("⚠️ [Admin Auth] Using default dev PIN ('1234'). Set ADMIN_PIN secret or update PIN in Admin Settings.");
  return {
    valid: timingSafeEqualStr(candidate, "1234"),
    usingDefaultPin: true,
  };
}

export async function updateAdminPin(newPin: string, env?: any): Promise<void> {
  const cleaned = newPin.trim();
  if (cleaned.length < 4) {
    throw new Error("Admin PIN must be at least 4 characters.");
  }

  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const pinSalt = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const pinHash = await sha256Hex(`${pinSalt}:${cleaned}`);

  const db = getDb(env);
  await db.collection("settings").doc("admin").set(
    {
      pinSalt,
      pinHash,
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );
}

export async function createAdminSession(
  env?: any,
): Promise<{ token: string; expiresAt: number }> {
  const secret = await getJwtSecret(env);
  return signJwt(
    { role: "admin", iss: "zarika-admin" },
    secret,
    ADMIN_TOKEN_EXPIRY_MS,
  );
}

export function buildAdminCookie(request: Request, token: string, clear = false): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const maxAge = clear ? 0 : Math.floor(ADMIN_TOKEN_EXPIRY_MS / 1000);
  const parts = [
    `${ADMIN_COOKIE_NAME}=${clear ? "" : encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

export async function isAdminAuthenticated(request: Request, env?: any): Promise<boolean> {
  const token = extractBearerOrCookie(request, ADMIN_COOKIE_NAME);
  if (!token) return false;
  const secret = await getJwtSecret(env);
  const res = await verifyJwt(token, secret);
  return Boolean(res.valid && res.payload?.["role"] === "admin" && res.payload?.["iss"] === "zarika-admin");
}

export function unauthorizedAdminResponse(headers: Record<string, string>): Response {
  return new Response(
    JSON.stringify({ error: "Admin authentication required. Please sign in at /admin." }),
    { status: 401, headers },
  );
}

/**
 * Returns whether the WhatsApp OTP sandbox code ("123456") is allowed.
 * Strictly disabled once live WhatsApp credentials are configured (unless explicitly forced via WHATSAPP_SANDBOX=true).
 */
export function isWhatsAppSandboxAllowed(env?: any): boolean {
  const explicitSandbox = (getEnvValue("WHATSAPP_SANDBOX", env) || "").toLowerCase();
  if (explicitSandbox === "true") return true;
  if (explicitSandbox === "false") return false;

  const hasMetaCreds =
    Boolean(getEnvValue("WHATSAPP_TOKEN", env)) &&
    Boolean(getEnvValue("WHATSAPP_PHONE_NUMBER_ID", env));
  const hasGateway = Boolean(getEnvValue("WHATSAPP_GATEWAY_URL", env));

  if (hasMetaCreds || hasGateway) return false;
  if (isProductionEnv(env)) return false;

  return true;
}

/**
 * Strict CORS header builder: never emits wildcard `*` for authenticated API routes.
 */
export function buildCorsHeaders(request: Request, env?: any): Record<string, string> {
  const reqUrl = new URL(request.url);
  const origin = request.headers.get("Origin");

  const allowedSet = new Set<string>([
    reqUrl.origin,
    "https://aurelle-project.izharsayed31.workers.dev",
  ]);

  const extra = getEnvValue("ALLOWED_ORIGINS", env);
  if (extra) {
    extra
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((o) => allowedSet.add(o));
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-webhook-signature, x-webhook-timestamp",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  };

  if (origin) {
    const isLocalhostOrigin =
      origin.startsWith("http://localhost:") ||
      origin.startsWith("http://127.0.0.1:") ||
      origin.startsWith("http://[::1]:");

    if (allowedSet.has(origin) || (!isProductionEnv(env) && isLocalhostOrigin)) {
      headers["Access-Control-Allow-Origin"] = origin;
    }
  }

  return headers;
}
