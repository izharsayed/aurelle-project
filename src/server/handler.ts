import { handleCreateOrder } from "./api/create-order";
import { handleCashfreeWebhook } from "./api/webhook";
import { handleVerifyOrder } from "./api/verify-order";
import { handleGetAdminOrders, handleUpdateOrderStatus } from "./api/admin-orders";
import { seedAuthoritativeCatalog } from "./catalog";
import {
  buildAdminCookie,
  buildCorsHeaders,
  createAdminSession,
  isAdminAuthenticated,
  unauthorizedAdminResponse,
  updateAdminPin,
  verifyAdminPin,
} from "./auth";

export function resolveEnv(passedEnv?: any, request?: Request): any {
  const g = globalThis as any;
  const reqAny = request as any;
  return (
    passedEnv ||
    reqAny?.runtime?.cloudflare?.env ||
    reqAny?.env ||
    g.__env__ ||
    (typeof process !== "undefined" ? process.env : undefined) ||
    g
  );
}

// Auto-seed catalog on first request (pass env so Firebase is properly initialized)
let seedAttempted = false;
function triggerCatalogSeed(env?: any) {
  if (!seedAttempted) {
    seedAttempted = true;
    seedAuthoritativeCatalog(env).catch(() => {});
  }
}

/**
 * Unified Server Request Handler for all API routes
 */
export async function handleApiRoute(request: Request, passedEnv?: any): Promise<Response | null> {
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (!pathname.startsWith("/api/")) {
    return null;
  }

  const env = resolveEnv(passedEnv, request);
  triggerCatalogSeed(env);

  const jsonHeaders = buildCorsHeaders(request, env);

  // Handle CORS preflight
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: jsonHeaders });
  }

  try {
    // 0. Admin Authentication Endpoints
    if (pathname === "/api/admin/login" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const result = await verifyAdminPin(String(body.pin || ""), env);
      if (result.misconfigured) {
        return new Response(JSON.stringify({ error: result.message }), {
          status: 503,
          headers: jsonHeaders,
        });
      }
      if (!result.valid) {
        return new Response(JSON.stringify({ error: "Incorrect PIN. Please try again." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      const session = await createAdminSession(env);
      const headers = new Headers(jsonHeaders);
      headers.append("Set-Cookie", buildAdminCookie(request, session.token));
      return new Response(
        JSON.stringify({
          success: true,
          token: session.token,
          expiresAt: session.expiresAt,
          usingDefaultPin: result.usingDefaultPin,
        }),
        { status: 200, headers },
      );
    }

    if (pathname === "/api/admin/logout" && request.method === "POST") {
      const headers = new Headers(jsonHeaders);
      headers.append("Set-Cookie", buildAdminCookie(request, "", true));
      return new Response(JSON.stringify({ success: true }), { status: 200, headers });
    }

    if (pathname === "/api/admin/session" && request.method === "GET") {
      const authenticated = await isAdminAuthenticated(request, env);
      return new Response(JSON.stringify({ authenticated }), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // Require admin auth on all other /api/admin/* endpoints
    if (pathname.startsWith("/api/admin/")) {
      const authenticated = await isAdminAuthenticated(request, env);
      if (!authenticated) {
        return unauthorizedAdminResponse(jsonHeaders);
      }
    }

    if (pathname === "/api/admin/pin" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const currentCheck = await verifyAdminPin(String(body.currentPin || ""), env);
      if (!currentCheck.valid) {
        return new Response(JSON.stringify({ error: "Current PIN is incorrect." }), {
          status: 400,
          headers: jsonHeaders,
        });
      }
      const nextPin = String(body.newPin || "").trim();
      if (nextPin.length < 4) {
        return new Response(JSON.stringify({ error: "New PIN must be at least 4 characters." }), {
          status: 400,
          headers: jsonHeaders,
        });
      }
      await updateAdminPin(nextPin, env);
      return new Response(JSON.stringify({ success: true }), { status: 200, headers: jsonHeaders });
    }

    // 1. Create Cashfree Order
    if (pathname === "/api/payments/create-order" && request.method === "POST") {
      const body = await request.json();
      const result = await handleCreateOrder(body, request.url, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    // 2. Cashfree Webhook
    if (pathname === "/api/payments/cashfree/webhook" && request.method === "POST") {
      const rawBody = await request.text();
      const signature = request.headers.get("x-webhook-signature");
      const timestamp = request.headers.get("x-webhook-timestamp");

      const result = await handleCashfreeWebhook(rawBody, signature, timestamp, env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 3. Verify Order Payment Status
    if (pathname === "/api/payments/verify-order" && request.method === "GET") {
      const orderId = url.searchParams.get("orderId") || "";
      const result = await handleVerifyOrder(orderId, env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 4. Admin: Get Orders
    if (pathname === "/api/admin/orders" && request.method === "GET") {
      const result = await handleGetAdminOrders(env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 5. Admin: Update Fulfillment Status
    if (pathname === "/api/admin/orders/status" && request.method === "POST") {
      const body = await request.json();
      const result = await handleUpdateOrderStatus(body.orderId, body.status, body.shippingDetails, env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 6. Catalog: Get All Products
    if (pathname === "/api/catalog/products" && request.method === "GET") {
      const { handleGetCatalogProducts } = await import("./api/catalog-api");
      const result = await handleGetCatalogProducts(env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 7. Catalog: Save/Update Product (Admin Only)
    if (pathname === "/api/catalog/products" && request.method === "POST") {
      if (!(await isAdminAuthenticated(request, env))) {
        return unauthorizedAdminResponse(jsonHeaders);
      }
      const { handleSaveCatalogProduct } = await import("./api/catalog-api");
      const body = await request.json();
      const result = await handleSaveCatalogProduct(body, env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 8. Catalog: Delete Product (Admin Only)
    if (pathname === "/api/catalog/products" && request.method === "DELETE") {
      if (!(await isAdminAuthenticated(request, env))) {
        return unauthorizedAdminResponse(jsonHeaders);
      }
      const { handleDeleteCatalogProduct } = await import("./api/catalog-api");
      const id = url.searchParams.get("id") || "";
      const result = await handleDeleteCatalogProduct(id, env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 9. Media: Upload Image (Admin Only)
    if (pathname === "/api/upload" && request.method === "POST") {
      if (!(await isAdminAuthenticated(request, env))) {
        return unauthorizedAdminResponse(jsonHeaders);
      }
      const { handleUploadMedia } = await import("./api/upload-media");
      const result = await handleUploadMedia(request, env);
      return new Response(JSON.stringify(result.body), {
        status: result.status,
        headers: jsonHeaders,
      });
    }

    // 10. Media: Serve Image Stream (Cloudflare R2)
    if (pathname.startsWith("/api/media/") && request.method === "GET") {
      const { handleGetMedia } = await import("./api/upload-media");
      return await handleGetMedia(request, env);
    }

    // 11. WhatsApp Auth: Send OTP
    if (pathname === "/api/auth/send-whatsapp-otp" && request.method === "POST") {
      const { sendWhatsAppOtp } = await import("./whatsapp");
      const body = await request.json().catch(() => ({}));
      const result = await sendWhatsAppOtp(body.mobileNumber, env);
      return new Response(JSON.stringify(result), {
        status: result.success ? 200 : 400,
        headers: jsonHeaders,
      });
    }

    // 12. WhatsApp Auth: Verify OTP & Issue Session Token
    if (pathname === "/api/auth/verify-whatsapp-otp" && request.method === "POST") {
      const { verifyWhatsAppOtp } = await import("./whatsapp");
      const { createCustomerAuthToken, getCustomerProfile, saveOrUpdateCustomerProfile } =
        await import("./customer");
      const body = await request.json().catch(() => ({}));
      const result = await verifyWhatsAppOtp(body.mobileNumber, body.otp, env);

      if (!result.success || !result.verified) {
        return new Response(JSON.stringify(result), {
          status: 400,
          headers: jsonHeaders,
        });
      }

      // Generate secure customer session token
      const session = await createCustomerAuthToken(body.mobileNumber, env);
      let customer = await getCustomerProfile(body.mobileNumber, env);
      let isNewUser = false;

      if (!customer) {
        isNewUser = true;
        customer = await saveOrUpdateCustomerProfile(
          body.mobileNumber,
          {
            phoneVerified: true,
            verifiedVia: "whatsapp",
            lastLoginAt: new Date().toISOString(),
          },
          env,
        );
      } else {
        // Update last login
        customer = await saveOrUpdateCustomerProfile(
          body.mobileNumber,
          { lastLoginAt: new Date().toISOString() },
          env,
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          verified: true,
          message: result.message,
          token: session.token,
          expiresAt: session.expiresAt,
          customer,
          isNewUser,
        }),
        {
          status: 200,
          headers: jsonHeaders,
        },
      );
    }

    // 12a. Customer: Get Current Profile
    if (pathname === "/api/customer/me" && request.method === "GET") {
      const { getAuthenticatedCustomerMobile, getCustomerProfile } = await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      if (!mobile) {
        return new Response(JSON.stringify({ error: "Unauthorized. Please sign in." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      const customer = await getCustomerProfile(mobile, env);
      if (!customer) {
        return new Response(JSON.stringify({ error: "Customer profile not found." }), {
          status: 404,
          headers: jsonHeaders,
        });
      }

      return new Response(JSON.stringify({ success: true, customer }), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 12b. Customer: Update Profile
    if (
      (pathname === "/api/customer/me" || pathname === "/api/customer/profile") &&
      (request.method === "PUT" || request.method === "POST")
    ) {
      const { getAuthenticatedCustomerMobile, saveOrUpdateCustomerProfile } =
        await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      if (!mobile) {
        return new Response(JSON.stringify({ error: "Unauthorized. Please sign in." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      const body = await request.json().catch(() => ({}));
      const updated = await saveOrUpdateCustomerProfile(mobile, body, env);
      return new Response(JSON.stringify({ success: true, customer: updated }), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 12c. Customer: Get Orders
    if (pathname === "/api/customer/orders" && request.method === "GET") {
      const { getAuthenticatedCustomerMobile, getCustomerOrders } = await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      if (!mobile) {
        return new Response(JSON.stringify({ error: "Unauthorized. Please sign in." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      const orders = await getCustomerOrders(mobile, env);
      return new Response(JSON.stringify({ success: true, orders }), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 12d. Customer: Save / Add Address
    if (pathname === "/api/customer/addresses" && request.method === "POST") {
      const { getAuthenticatedCustomerMobile, saveCustomerAddress } = await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      if (!mobile) {
        return new Response(JSON.stringify({ error: "Unauthorized. Please sign in." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      const body = await request.json().catch(() => ({}));
      const result = await saveCustomerAddress(mobile, body, env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 12e. Customer: Delete Address
    if (pathname.startsWith("/api/customer/addresses/") && request.method === "DELETE") {
      const addressId = pathname.replace("/api/customer/addresses/", "");
      const { getAuthenticatedCustomerMobile, deleteCustomerAddress } = await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      if (!mobile) {
        return new Response(JSON.stringify({ error: "Unauthorized. Please sign in." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }

      const result = await deleteCustomerAddress(mobile, addressId, env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 13. Analytics: Track Event
    if (pathname === "/api/analytics/track" && request.method === "POST") {
      const { recordAnalyticsEvent } = await import("./analytics");
      const body = await request.json().catch(() => ({}));
      const result = await recordAnalyticsEvent(body, env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 14. Analytics: Get Admin Stats
    if (pathname === "/api/admin/analytics" && request.method === "GET") {
      const { getAdminAnalytics } = await import("./analytics");
      const result = await getAdminAnalytics(env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 15. Coupons: Public Active Coupons List
    if (pathname === "/api/coupons" && request.method === "GET") {
      const { getActiveCoupons } = await import("./coupons");
      const coupons = await getActiveCoupons(env);
      return new Response(JSON.stringify(coupons), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 16. Coupons: Validate Coupon Code against cart subtotal
    if (pathname === "/api/coupons/validate" && request.method === "POST") {
      const { validateAndApplyCoupon } = await import("./coupons");
      const body = await request.json().catch(() => ({}));
      const result = await validateAndApplyCoupon(body.code, Number(body.subtotal) || 0, env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 17. Coupons Admin: Get All Coupons
    if (pathname === "/api/admin/coupons" && request.method === "GET") {
      const { getAllCoupons } = await import("./coupons");
      const coupons = await getAllCoupons(env);
      return new Response(JSON.stringify(coupons), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 18. Coupons Admin: Save (Create/Update) Coupon
    if (pathname === "/api/admin/coupons" && request.method === "POST") {
      const { saveCoupon } = await import("./coupons");
      const body = await request.json().catch(() => ({}));
      const result = await saveCoupon(body, env);
      return new Response(JSON.stringify(result), {
        status: result.success ? 200 : 400,
        headers: jsonHeaders,
      });
    }

    // 19. Coupons Admin: Toggle Status
    if (
      pathname.startsWith("/api/admin/coupons/") &&
      pathname.endsWith("/status") &&
      request.method === "PATCH"
    ) {
      const code = decodeURIComponent(
        pathname.replace("/api/admin/coupons/", "").replace("/status", ""),
      );
      const { toggleCouponStatus } = await import("./coupons");
      const body = await request.json().catch(() => ({}));
      const result = await toggleCouponStatus(code, Boolean(body.isActive), env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 20. Coupons Admin: Delete Coupon
    if (pathname.startsWith("/api/admin/coupons/") && request.method === "DELETE") {
      const code = decodeURIComponent(pathname.replace("/api/admin/coupons/", ""));
      const { deleteCoupon } = await import("./coupons");
      const result = await deleteCoupon(code, env);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 21. WhatsApp Alerts: Dispatch notification for an order
    if (pathname === "/api/admin/orders/send-whatsapp" && request.method === "POST") {
      const { sendWhatsAppNotification } = await import("./whatsapp-alerts");
      const { getDb } = await import("./firebase");
      const body = await request.json().catch(() => ({}));
      const db = getDb(env);
      const snap = await db.collection("orders").doc(body.orderId).get();
      if (!snap.exists) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          status: 404,
          headers: jsonHeaders,
        });
      }
      const order = snap.data();
      const result = await sendWhatsAppNotification(
        order,
        {
          stage: body.stage,
          customMessage: body.customMessage,
          shippingDetails: body.shippingDetails || order.shippingDetails,
          baseUrl: url.origin,
        },
        env,
      );
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 22. Shipping: Generate AWB (Shiprocket / Sandbox Simulator)
    if (pathname === "/api/admin/shipping/generate-awb" && request.method === "POST") {
      const { generateShippingAwb } = await import("./shipping");
      const body = await request.json().catch(() => ({}));
      const result = await generateShippingAwb(body, env);
      return new Response(JSON.stringify(result), {
        status: result.success ? 200 : 400,
        headers: jsonHeaders,
      });
    }

    // 23. Shipping: Manual Courier Dispatch
    if (pathname === "/api/admin/shipping/manual-dispatch" && request.method === "POST") {
      const { manualCourierDispatch } = await import("./shipping");
      const body = await request.json().catch(() => ({}));
      const shippingDetails = body.shippingDetails || {
        courierName: body.courierName || "Courier",
        trackingNumber: body.trackingNumber || "",
        trackingUrl: body.trackingUrl,
        estimatedDelivery: body.estimatedDelivery,
        notes: body.notes,
      };

      if (!body.orderId || !shippingDetails.trackingNumber) {
        return new Response(JSON.stringify({ error: "Missing orderId or trackingNumber" }), {
          status: 400,
          headers: jsonHeaders,
        });
      }

      const result = await manualCourierDispatch(
        body.orderId,
        shippingDetails,
        Boolean(body.sendWhatsApp),
        env,
      );
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 24. Store Settings (Public Read / Admin Write)
    if (pathname === "/api/settings/public" && request.method === "GET") {
      const { getPublicStoreSettings } = await import("./store-settings");
      const settings = await getPublicStoreSettings(env);
      return new Response(JSON.stringify(settings), { status: 200, headers: jsonHeaders });
    }

    if (pathname === "/api/admin/settings" && request.method === "POST") {
      const { savePublicStoreSettings } = await import("./store-settings");
      const body = await request.json().catch(() => ({}));
      const saved = await savePublicStoreSettings(body, env);
      return new Response(JSON.stringify({ success: true, settings: saved }), {
        status: 200,
        headers: jsonHeaders,
      });
    }

    // 25. Newsletter (Public Subscribe / Admin List & Delete)
    if (pathname === "/api/newsletter/subscribe" && request.method === "POST") {
      const { subscribeNewsletter } = await import("./newsletter");
      const body = await request.json().catch(() => ({}));
      const result = await subscribeNewsletter(body.email, body.source || "footer_form", env);
      return new Response(JSON.stringify(result), {
        status: result.success ? 200 : 400,
        headers: jsonHeaders,
      });
    }

    if (pathname === "/api/admin/newsletter" && request.method === "GET") {
      const { getNewsletterSubscribers } = await import("./newsletter");
      const subscribers = await getNewsletterSubscribers(env);
      return new Response(JSON.stringify({ subscribers }), { status: 200, headers: jsonHeaders });
    }

    if (pathname.startsWith("/api/admin/newsletter/") && request.method === "DELETE") {
      const id = decodeURIComponent(pathname.replace("/api/admin/newsletter/", ""));
      const { deleteNewsletterSubscriber } = await import("./newsletter");
      const result = await deleteNewsletterSubscriber(id, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    // 26. Product Reviews (Public Read & Submit / Admin Moderation)
    if (pathname === "/api/reviews" && request.method === "GET") {
      const productId = url.searchParams.get("productId") || "";
      const { getApprovedProductReviews } = await import("./reviews");
      const summary = await getApprovedProductReviews(productId, env);
      return new Response(JSON.stringify(summary), { status: 200, headers: jsonHeaders });
    }

    if (pathname === "/api/reviews" && request.method === "POST") {
      const { submitProductReview } = await import("./reviews");
      const { getAuthenticatedCustomerMobile } = await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      const body = await request.json().catch(() => ({}));
      const result = await submitProductReview(body, mobile, env);
      return new Response(JSON.stringify(result), {
        status: result.success ? 200 : 400,
        headers: jsonHeaders,
      });
    }

    if (pathname === "/api/admin/reviews" && request.method === "GET") {
      const { listAllReviews } = await import("./reviews");
      const reviews = await listAllReviews(env);
      return new Response(JSON.stringify({ reviews }), { status: 200, headers: jsonHeaders });
    }

    if (
      pathname.startsWith("/api/admin/reviews/") &&
      pathname.endsWith("/status") &&
      request.method === "PATCH"
    ) {
      const id = decodeURIComponent(
        pathname.replace("/api/admin/reviews/", "").replace("/status", ""),
      );
      const { updateReviewStatus } = await import("./reviews");
      const body = await request.json().catch(() => ({}));
      const result = await updateReviewStatus(id, body.status, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    if (pathname.startsWith("/api/admin/reviews/") && request.method === "DELETE") {
      const id = decodeURIComponent(pathname.replace("/api/admin/reviews/", ""));
      const { deleteReview } = await import("./reviews");
      const result = await deleteReview(id, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    // 27. Abandoned Cart Recovery
    if (pathname === "/api/checkout/abandon" && request.method === "POST") {
      const { recordAbandonedCart } = await import("./abandoned-carts");
      const body = await request.json().catch(() => ({}));
      const result = await recordAbandonedCart(body, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    if (pathname === "/api/admin/abandoned-carts" && request.method === "GET") {
      const { listAbandonedCarts } = await import("./abandoned-carts");
      const carts = await listAbandonedCarts(env);
      return new Response(JSON.stringify({ carts }), { status: 200, headers: jsonHeaders });
    }

    if (pathname.startsWith("/api/admin/abandoned-carts/") && request.method === "DELETE") {
      const id = decodeURIComponent(pathname.replace("/api/admin/abandoned-carts/", ""));
      const { deleteAbandonedCart } = await import("./abandoned-carts");
      const result = await deleteAbandonedCart(id, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    // 28. Admin Customer CRM
    if (pathname === "/api/admin/customers" && request.method === "GET") {
      const { listAllCustomersWithStats } = await import("./customer");
      const customers = await listAllCustomersWithStats(env);
      return new Response(JSON.stringify({ customers }), { status: 200, headers: jsonHeaders });
    }

    // 29. Returns & Exchange Requests
    if (pathname === "/api/customer/returns" && request.method === "POST") {
      const { getAuthenticatedCustomerMobile } = await import("./customer");
      const mobile = await getAuthenticatedCustomerMobile(request.headers.get("Authorization"), env);
      if (!mobile) {
        return new Response(JSON.stringify({ error: "Unauthorized. Please sign in." }), {
          status: 401,
          headers: jsonHeaders,
        });
      }
      const { createReturnRequest } = await import("./returns");
      const body = await request.json().catch(() => ({}));
      const result = await createReturnRequest(body, mobile, env);
      return new Response(JSON.stringify(result), {
        status: result.success ? 200 : 400,
        headers: jsonHeaders,
      });
    }

    if (pathname === "/api/admin/returns" && request.method === "GET") {
      const { listReturnRequests } = await import("./returns");
      const requests = await listReturnRequests(env);
      return new Response(JSON.stringify({ requests }), { status: 200, headers: jsonHeaders });
    }

    if (
      pathname.startsWith("/api/admin/returns/") &&
      pathname.endsWith("/status") &&
      request.method === "PATCH"
    ) {
      const id = decodeURIComponent(
        pathname.replace("/api/admin/returns/", "").replace("/status", ""),
      );
      const { updateReturnRequestStatus } = await import("./returns");
      const body = await request.json().catch(() => ({}));
      const result = await updateReturnRequestStatus(id, body.status, body.adminNote, env);
      return new Response(JSON.stringify(result), { status: 200, headers: jsonHeaders });
    }

    // Debug: Check which env vars are present in this Worker (Admin Only)
    if (pathname === "/api/debug/env" && request.method === "GET") {
      if (!(await isAdminAuthenticated(request, env))) {
        return unauthorizedAdminResponse(jsonHeaders);
      }
      const g = globalThis as any;
      const reqAny = request as any;
      const envCheck: Record<string, boolean> = {
        FIREBASE_PROJECT_ID: !!env?.FIREBASE_PROJECT_ID,
        FIREBASE_CLIENT_EMAIL: !!env?.FIREBASE_CLIENT_EMAIL,
        FIREBASE_PRIVATE_KEY: !!env?.FIREBASE_PRIVATE_KEY,
        SUPABASE_URL: !!env?.SUPABASE_URL,
        SUPABASE_KEY: !!env?.SUPABASE_KEY,
        SUPABASE_BUCKET: !!env?.SUPABASE_BUCKET,
        CASHFREE_APP_ID: !!env?.CASHFREE_APP_ID,
        WHATSAPP_TOKEN: !!env?.WHATSAPP_TOKEN,
        WHATSAPP_PHONE_NUMBER_ID: !!env?.WHATSAPP_PHONE_NUMBER_ID,
      };
      const diagnostics = {
        hasPassedEnv: !!passedEnv,
        hasGlobalEnv: !!g.__env__,
        hasReqCloudflareEnv: !!reqAny?.runtime?.cloudflare?.env,
        hasProcessEnv: typeof process !== "undefined" && !!process.env,
        keysInPassedEnv: passedEnv ? Object.keys(passedEnv) : [],
        keysInGlobalEnv: g.__env__ ? Object.keys(g.__env__) : [],
        keysInReqEnv: reqAny?.runtime?.cloudflare?.env ? Object.keys(reqAny.runtime.cloudflare.env) : [],
      };
      return new Response(JSON.stringify({ env: envCheck, diagnostics }), { status: 200, headers: jsonHeaders });
    }

    // Unhandled /api route
    return new Response(JSON.stringify({ error: `Not found: ${pathname}` }), {
      status: 404,
      headers: jsonHeaders,
    });
  } catch (err: any) {
    console.error(`❌ [API Error] ${request.method} ${pathname}:`, err);
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: jsonHeaders,
    });
  }
}
