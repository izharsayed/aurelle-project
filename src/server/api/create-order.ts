import type { CustomerDetails, GiftOptions, Order } from "@/data/types";
import { createCashfreeOrder } from "../cashfree";
import { verifyCartAndCalculateTotals, type ClientCartItemInput } from "../catalog";
import { getDb } from "../firebase";

const GIFT_WRAP_FEE = 99;

export interface CreateOrderRequestBody {
  customer: CustomerDetails;
  items: ClientCartItemInput[];
  couponCode?: string;
  giftOptions?: GiftOptions;
}

function generateHumanOrderId(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `ORD-${dateStr}-${randomSuffix}`;
}

function validateCustomer(customer: CustomerDetails) {
  if (!customer) throw new Error("Customer information is required.");

  if (!customer.fullName || customer.fullName.trim().length < 2) {
    throw new Error("Please enter a valid full name.");
  }

  // 10-digit Indian mobile number
  const cleanedPhone = customer.mobileNumber ? customer.mobileNumber.replace(/\D/g, "") : "";
  const finalPhone =
    cleanedPhone.length === 12 && cleanedPhone.startsWith("91")
      ? cleanedPhone.slice(2)
      : cleanedPhone;
  if (!/^[6-9]\d{9}$/.test(finalPhone)) {
    throw new Error("Please enter a valid 10-digit Indian mobile number.");
  }

  // Email validation
  if (!customer.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) {
    throw new Error("Please enter a valid email address.");
  }

  if (!customer.address || customer.address.trim().length < 5) {
    throw new Error("Please provide your complete delivery street address.");
  }

  if (!customer.city || customer.city.trim().length < 2) {
    throw new Error("Please enter your city.");
  }

  if (!customer.state || customer.state.trim().length < 2) {
    throw new Error("Please select or enter your state.");
  }

  // 6-digit Indian pincode
  const cleanedPincode = customer.pincode ? customer.pincode.replace(/\D/g, "") : "";
  if (!/^[1-9][0-9]{5}$/.test(cleanedPincode)) {
    throw new Error("Please enter a valid 6-digit postal pincode.");
  }

  return {
    ...customer,
    fullName: customer.fullName.trim(),
    email: customer.email.trim().toLowerCase(),
    mobileNumber: finalPhone,
    address: customer.address.trim(),
    city: customer.city.trim(),
    state: customer.state.trim(),
    pincode: cleanedPincode,
  };
}

export async function handleCreateOrder(
  body: CreateOrderRequestBody,
  reqUrl: string,
  env?: any,
) {
  // 1. Validate Customer Information
  const validatedCustomer = validateCustomer(body.customer);

  // 2. Authoritative Price & Item Calculation (Never trusts client prices or totals)
  const calculation = await verifyCartAndCalculateTotals(body.items, env);

  // 3. Authoritative Coupon Validation & Discount Calculation
  let discountAmount = 0;
  let appliedCouponCode: string | undefined = undefined;

  if (body.couponCode && body.couponCode.trim()) {
    const { validateAndApplyCoupon } = await import("../coupons");
    const couponResult = await validateAndApplyCoupon(body.couponCode, calculation.subtotal, env);
    if (couponResult.valid) {
      discountAmount = couponResult.discountAmount;
      appliedCouponCode = couponResult.code;
    }
  }

  const sanitizedGiftOptions: GiftOptions | undefined = body.giftOptions
    ? {
        giftWrap: Boolean(body.giftOptions.giftWrap),
        giftMessage: body.giftOptions.giftMessage
          ? String(body.giftOptions.giftMessage).trim().slice(0, 200)
          : undefined,
        hidePrice: Boolean(body.giftOptions.hidePrice),
      }
    : undefined;
  const giftWrapAmount = sanitizedGiftOptions?.giftWrap ? GIFT_WRAP_FEE : 0;

  const finalTotalAmount = Math.max(0, calculation.totalAmount - discountAmount + giftWrapAmount);

  // 4. Generate Human-Friendly Order ID
  const orderId = generateHumanOrderId();
  const db = getDb(env);
  const orderDocRef = db.collection("orders").doc(orderId);

  const baseUrl = process.env["APP_URL"] || new URL(reqUrl).origin;
  const returnUrl = `${baseUrl}/order/${orderId}?cf_id={order_id}`;
  const notifyUrl = `${baseUrl}/api/payments/cashfree/webhook`;

  // 5. Create internal Firebase Order with PENDING_PAYMENT
  const initialOrder: Order = {
    id: orderId,
    orderId,
    customer: validatedCustomer,
    items: calculation.items,
    subtotal: calculation.subtotal,
    discountAmount,
    couponCode: appliedCouponCode,
    shippingAmount: calculation.shippingAmount,
    giftWrapAmount,
    giftOptions: sanitizedGiftOptions,
    totalAmount: finalTotalAmount,
    currency: "INR",
    payment: {
      gateway: "cashfree",
      status: "PENDING",
    },
    status: "PENDING_PAYMENT",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await orderDocRef.set(initialOrder);

  // 6. Create Cashfree Order to obtain payment session
  const cfResult = await createCashfreeOrder({
    orderId,
    orderAmount: finalTotalAmount,
    orderCurrency: "INR",
    customer: {
      id: `cust_${validatedCustomer.mobileNumber}`,
      name: validatedCustomer.fullName,
      email: validatedCustomer.email,
      phone: validatedCustomer.mobileNumber,
    },
    returnUrl,
    notifyUrl,
    orderNote: `Zarika Jewelry Order ${orderId}${appliedCouponCode ? ` [Coupon: ${appliedCouponCode}]` : ""}`,
  });

  // 7. Update internal order with gateway references
  await orderDocRef.update({
    "payment.gatewayOrderId": cfResult.cfOrderId,
    "payment.paymentSessionId": cfResult.paymentSessionId,
    updatedAt: new Date().toISOString(),
  });

  // 8. Save / update customer profile asynchronously for seamless future checkout
  try {
    const { saveCustomerProfile } = await import("../whatsapp");
    await saveCustomerProfile(validatedCustomer, env);
  } catch {
    /* ignore profile caching error */
  }

  return {
    success: true,
    orderId,
    paymentSessionId: cfResult.paymentSessionId,
    cfOrderId: cfResult.cfOrderId,
    totalAmount: finalTotalAmount,
    subtotal: calculation.subtotal,
    discountAmount,
    couponCode: appliedCouponCode,
    currency: "INR",
  };
}
