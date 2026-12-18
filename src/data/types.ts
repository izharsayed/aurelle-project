export type CategorySlug =
  "earrings" | "necklaces" | "bracelets" | "bangles" | "rings" | "jewelry-sets";

export type OccasionSlug = "wedding" | "festive" | "party" | "everyday" | "gifting";

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: CategorySlug;
  price: number;
  salePrice: number | null;
  description: string;
  longDescription: string;
  material: string;
  care: string;
  colors: ProductColor[];
  /** Ordered gallery. First entry is the primary card image. */
  images: string[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  inStock: boolean;
  stockQuantity?: number | undefined;
  tags: string[];
  occasions: OccasionSlug[];
  collection: string;
}

export interface Category {
  slug: CategorySlug;
  name: string;
  description: string;
  image: string;
}

export interface Occasion {
  slug: OccasionSlug;
  name: string;
  tagline: string;
  image: string;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  rating: number;
  review: string;
  initials: string;
}

export interface Review {
  id: string;
  name: string;
  initials: string;
  rating: number;
  date: string;
  title: string;
  body: string;
}

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface ProductReview {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  reviewerName: string;
  initials: string;
  customerMobile?: string | undefined;
  rating: number;
  title: string;
  body: string;
  photos?: string[] | undefined;
  verifiedBuyer: boolean;
  status: ReviewStatus;
  createdAt: string;
  updatedAt?: string | undefined;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface InquiryRecord {
  id: string;
  timestamp: string;
  productName: string;
  productSku: string;
  category: CategorySlug;
  finish?: string | undefined;
  quantity: number;
  totalPrice: number;
  message: string;
}

// -------------------------------------------------------------
// E-Commerce Cart, Checkout & Orders Types
// -------------------------------------------------------------

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  salePrice: number | null;
  image: string;
  color?: string | undefined;
  quantity: number;
}

export interface SavedAddress {
  id: string;
  label: string; // e.g. "Home", "Office", "Residence"
  fullName: string;
  mobileNumber: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface CustomerProfile {
  id: string; // cust_9876543210
  mobileNumber: string;
  fullName: string;
  email: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phoneVerified: boolean;
  verifiedVia?: "whatsapp" | "sms";
  addresses?: SavedAddress[];
  defaultAddressId?: string;
  wishlist?: string[];
  dateOfBirth?: string;
  anniversary?: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export interface AuthSession {
  token: string;
  mobileNumber: string;
  customer: CustomerProfile;
  expiresAt: number;
}

export interface CustomerDetails {
  fullName: string;
  mobileNumber: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phoneVerified?: boolean | undefined;
  verifiedVia?: "whatsapp" | "sms" | undefined;
}

export type OrderStatus =
  "PENDING_PAYMENT" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "REFUNDED";

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  price: number;
  subtotal: number;
  color?: string | undefined;
  image?: string | undefined;
}

export interface OrderPayment {
  gateway: "cashfree";
  gatewayOrderId?: string | undefined;
  gatewayPaymentId?: string | undefined;
  status: PaymentStatus;
  method?: string | undefined;
  paymentSessionId?: string | undefined;
  paidAt?: string | undefined;
}

export interface GiftOptions {
  giftWrap: boolean;
  giftMessage?: string | undefined;
  hidePrice?: boolean | undefined;
}

export interface Order {
  id: string; // Firestore document ID
  orderId: string; // Human-friendly order number e.g. ORD-2026-000001
  customerId?: string | undefined;
  customer: CustomerDetails;
  items: OrderItem[];
  subtotal: number;
  discountAmount?: number | undefined;
  couponCode?: string | undefined;
  shippingAmount: number;
  giftWrapAmount?: number | undefined;
  giftOptions?: GiftOptions | undefined;
  totalAmount: number;
  currency: "INR";
  payment: OrderPayment;
  status: OrderStatus;
  shippingDetails?: ShippingDetails | undefined;
  notes?: string | undefined;
  createdAt: string; // ISO 8601 string
  updatedAt: string; // ISO 8601 string
}

export type ReturnRequestType = "RETURN" | "EXCHANGE";
export type ReturnRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export interface ReturnRequest {
  id: string;
  orderId: string;
  customerMobile: string;
  customerName: string;
  type: ReturnRequestType;
  reason: string;
  notes?: string | undefined;
  status: ReturnRequestStatus;
  adminNote?: string | undefined;
  createdAt: string;
  updatedAt: string;
}

export interface AbandonedCart {
  id: string;
  mobileNumber: string;
  customerName?: string | undefined;
  email?: string | undefined;
  items: CartItem[];
  subtotal: number;
  recovered?: boolean | undefined;
  updatedAt: string;
  createdAt: string;
}

export interface ShippingDetails {
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string | undefined;
  dispatchedAt?: string | undefined;
  estimatedDelivery?: string | undefined;
  labelUrl?: string | undefined;
  shiprocketOrderId?: string | undefined;
  shiprocketShipmentId?: string | undefined;
}

export interface PaymentRecord {
  id: string;
  paymentId: string;
  orderId: string;
  amount: number;
  currency: string;
  gateway: "cashfree";
  status: PaymentStatus;
  method?: string | undefined;
  bankReference?: string | undefined;
  rawResponse?: Record<string, unknown> | undefined;
  createdAt: string;
}

// -------------------------------------------------------------
// Discount Coupons & Promotions Types
// -------------------------------------------------------------

export type DiscountType = "PERCENTAGE" | "FLAT";

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount?: number | undefined;
  isActive: boolean;
  usageCount: number;
  usageLimit?: number | undefined;
  expiresAt?: string | undefined;
  createdAt: string;
  updatedAt: string;
}

export interface CouponValidationResult {
  valid: boolean;
  message: string;
  code?: string;
  discountType?: DiscountType;
  discountValue?: number;
  discountAmount: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
}

