import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  Edit2,
  ExternalLink,
  Heart,
  Home,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  User,
} from "lucide-react";
import { useCustomer } from "@/context/customer-context";
import { useStore } from "@/context/store-context";
import { DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { formatPrice } from "@/lib/format";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Order, SavedAddress } from "@/data/types";

export const Route = createFileRoute("/account")({
  component: AccountPage,
});

const INDIAN_STATES = [
  "Rajasthan",
  "Maharashtra",
  "Delhi",
  "Karnataka",
  "Gujarat",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
  "Haryana",
  "Punjab",
  "Madhya Pradesh",
  "Kerala",
  "Andhra Pradesh",
  "Bihar",
  "Odisha",
  "Assam",
  "Goa",
  "Jammu & Kashmir",
];

function AccountPage() {
  const navigate = useNavigate();
  const {
    customer,
    token,
    isLoggedIn,
    isLoading,
    orders,
    ordersLoading,
    fetchOrders,
    updateProfile,
    saveAddress,
    deleteAddress,
    logout,
  } = useCustomer();

  // Return / Exchange Request Modal State
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [returnType, setReturnType] = useState<"RETURN" | "EXCHANGE">("EXCHANGE");
  const [returnReason, setReturnReason] = useState("Size / fit issue");
  const [returnNotes, setReturnNotes] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnOrder || !token) return;
    setSubmittingReturn(true);
    try {
      const res = await fetch("/api/customer/returns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: returnOrder.orderId,
          type: returnType,
          reason: returnReason,
          notes: returnNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message);
        setReturnOrder(null);
        setReturnNotes("");
      } else {
        toast.error(data.message || data.error || "Unable to submit request.");
      }
    } catch {
      toast.error("Network error submitting request.");
    } finally {
      setSubmittingReturn(false);
    }
  };

  const { wishlist, products, addToCart, whatsappNumber } = useStore();
  const conciergePhone = (whatsappNumber || DEFAULT_WHATSAPP_NUMBER).replace(/[^0-9]/g, "");

  const [activeTab, setActiveTab] = useState<"orders" | "profile" | "addresses" | "wishlist">(
    "orders",
  );

  // Profile Edit State
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileDob, setProfileDob] = useState("");
  const [profileAnniversary, setProfileAnniversary] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Address Modal/Form State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [addressFullName, setAddressFullName] = useState("");
  const [addressMobile, setAddressMobile] = useState("");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressCity, setAddressCity] = useState("Jaipur");
  const [addressState, setAddressState] = useState("Rajasthan");
  const [addressPincode, setAddressPincode] = useState("");
  const [addressIsDefault, setAddressIsDefault] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  // Initialize profile form values when customer loads
  useEffect(() => {
    if (customer) {
      setProfileName(customer.fullName || "");
      setProfileEmail(customer.email || "");
      setProfileDob(customer.dateOfBirth || "");
      setProfileAnniversary(customer.anniversary || "");
    }
  }, [customer]);

  // Fetch orders when user is logged in
  useEffect(() => {
    if (isLoggedIn) {
      fetchOrders();
    }
  }, [isLoggedIn, fetchOrders]);

  // Handle Profile Update
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim() || profileName.trim().length < 2) {
      toast.error("Please enter a valid full name.");
      return;
    }
    if (!profileEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileEmail.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setIsUpdatingProfile(true);
    const res = await updateProfile({
      fullName: profileName.trim(),
      email: profileEmail.trim().toLowerCase(),
      dateOfBirth: profileDob || undefined,
      anniversary: profileAnniversary || undefined,
    });
    setIsUpdatingProfile(false);

    if (res.success) {
      toast.success("Royal profile details updated successfully!");
    } else {
      toast.error(res.error || "Failed to update profile.");
    }
  };

  // Open Address Modal
  const openNewAddressModal = () => {
    setEditingAddressId(null);
    setAddressLabel("Home");
    setAddressFullName(customer?.fullName || "");
    setAddressMobile(customer?.mobileNumber || "");
    setAddressStreet("");
    setAddressCity("Jaipur");
    setAddressState("Rajasthan");
    setAddressPincode("");
    setAddressIsDefault(customer?.addresses?.length === 0);
    setShowAddressModal(true);
  };

  const openEditAddressModal = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddressLabel(addr.label || "Home");
    setAddressFullName(addr.fullName);
    setAddressMobile(addr.mobileNumber);
    setAddressStreet(addr.address);
    setAddressCity(addr.city);
    setAddressState(addr.state);
    setAddressPincode(addr.pincode);
    setAddressIsDefault(Boolean(addr.isDefault));
    setShowAddressModal(true);
  };

  const handleSaveAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressFullName.trim()) {
      toast.error("Please enter full recipient name.");
      return;
    }
    if (!addressStreet.trim() || addressStreet.trim().length < 5) {
      toast.error("Please provide street address.");
      return;
    }
    if (!addressCity.trim()) {
      toast.error("Please enter city.");
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(addressPincode.trim())) {
      toast.error("Please enter a valid 6-digit postal pincode.");
      return;
    }

    setIsSavingAddress(true);
    const res = await saveAddress({
      ...(editingAddressId ? { id: editingAddressId } : {}),
      label: addressLabel,
      fullName: addressFullName.trim(),
      mobileNumber: addressMobile.trim(),
      address: addressStreet.trim(),
      city: addressCity.trim(),
      state: addressState.trim(),
      pincode: addressPincode.trim(),
      isDefault: addressIsDefault,
    });
    setIsSavingAddress(false);

    if (res.success) {
      toast.success(editingAddressId ? "Address updated." : "New delivery address added.");
      setShowAddressModal(false);
    } else {
      toast.error("Failed to save delivery address.");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (confirm("Are you sure you want to remove this delivery address?")) {
      const res = await deleteAddress(id);
      if (res.success) {
        toast.info("Address removed.");
      }
    }
  };

  // If loading session
  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-sand/20">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="size-6 text-gold animate-spin" />
          <p className="font-serif text-lg tracking-wider text-muted-foreground">
            Accessing Your Royal Vault...
          </p>
        </div>
      </div>
    );
  }

  // If NOT logged in: Show Luxury Sign In Prompt
  if (!isLoggedIn) {
    return (
      <div className="min-h-[75vh] bg-sand/20 py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-card border border-border rounded-xl p-8 sm:p-10 text-center shadow-soft space-y-6">
          <div className="flex size-14 mx-auto items-center justify-center rounded-full bg-gold/15 border border-gold/40 text-gold">
            <Crown className="size-7" />
          </div>

          <div className="space-y-2">
            <span className="text-[0.65rem] tracking-[0.24em] uppercase text-gold font-semibold">
              Client Portal
            </span>
            <h1 className="font-serif text-3xl text-foreground font-normal">
              Sign In to Your Account
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Access your order history, live courier manifests, saved addresses, and Jaipur royal
              privileges with instant WhatsApp OTP verification.
            </p>
          </div>

          <div className="pt-2">
            <Link
              to="/login"
              search={{ redirect: "/account" }}
              className="w-full py-3 px-5 rounded-md text-xs font-medium uppercase tracking-widest bg-ink text-ink-foreground hover:bg-gold hover:text-white shadow-soft transition-all duration-200 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageCircle className="size-4" />
              <span>Sign In with WhatsApp OTP</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="pt-4 border-t border-border/60">
            <Link
              to="/shop"
              className="text-xs text-muted-foreground hover:text-gold transition-colors inline-flex items-center gap-1"
            >
              <Compass className="size-3.5" />
              <span>Continue browsing the collection</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Get Wishlist Products
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  // Initials for avatar
  const initials = customer?.fullName
    ? customer.fullName
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "Z";

  return (
    <div className="min-h-screen bg-sand/15 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Royal Account Header Banner */}
        <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          {/* Subtle Accent Glow */}
          <div className="absolute top-0 right-0 -mr-16 -mt-16 size-48 rounded-full bg-gold/10 blur-2xl pointer-events-none" />

          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            {/* Royal Monogram Avatar */}
            <div className="size-16 sm:size-18 rounded-full bg-ink text-gold border-2 border-gold/40 flex items-center justify-center text-xl sm:text-2xl font-serif font-semibold shrink-0 shadow-soft">
              {initials}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl text-foreground font-normal">
                  {customer?.fullName || "Valued Patron"}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gold/15 text-gold border border-gold/30 text-[0.65rem] tracking-wider uppercase font-semibold">
                  <Crown className="size-3" />
                  Royal Patron
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 text-emerald-600 font-medium">
                  <ShieldCheck className="size-3.5" />
                  +91 {customer?.mobileNumber} (WhatsApp Verified)
                </span>
                {customer?.email && <span>• {customer.email}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end md:self-center">
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-md border border-border text-xs font-medium uppercase tracking-wider text-muted-foreground hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-border overflow-x-auto scrollbar-none gap-2 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={cn(
              "pb-3 text-xs sm:text-sm font-medium uppercase tracking-widest transition-all relative flex items-center gap-2 cursor-pointer whitespace-nowrap",
              activeTab === "orders"
                ? "text-gold font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Package className="size-4" />
            <span>My Orders ({orders.length})</span>
            {activeTab === "orders" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={cn(
              "pb-3 text-xs sm:text-sm font-medium uppercase tracking-widest transition-all relative flex items-center gap-2 cursor-pointer whitespace-nowrap",
              activeTab === "profile"
                ? "text-gold font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <User className="size-4" />
            <span>Profile Details</span>
            {activeTab === "profile" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("addresses")}
            className={cn(
              "pb-3 text-xs sm:text-sm font-medium uppercase tracking-widest transition-all relative flex items-center gap-2 cursor-pointer whitespace-nowrap",
              activeTab === "addresses"
                ? "text-gold font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <MapPin className="size-4" />
            <span>Saved Addresses ({customer?.addresses?.length || 0})</span>
            {activeTab === "addresses" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("wishlist")}
            className={cn(
              "pb-3 text-xs sm:text-sm font-medium uppercase tracking-widest transition-all relative flex items-center gap-2 cursor-pointer whitespace-nowrap",
              activeTab === "wishlist"
                ? "text-gold font-semibold"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Heart className="size-4" />
            <span>Saved Treasures ({wishlist.length})</span>
            {activeTab === "wishlist" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold" />
            )}
          </button>
        </div>

        {/* TAB CONTENT: MY ORDERS */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl text-foreground font-normal">
                  Your Jewelry Orders
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Track live carrier dispatches, download invoices, and contact your concierge.
                </p>
              </div>

              <button
                type="button"
                onClick={() => fetchOrders()}
                disabled={ordersLoading}
                className="p-2 rounded-full border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                title="Refresh Orders"
              >
                <RefreshCw className={cn("size-4", ordersLoading && "animate-spin")} />
              </button>
            </div>

            {ordersLoading ? (
              <div className="p-12 text-center bg-card rounded-xl border border-border">
                <RefreshCw className="size-6 text-gold animate-spin mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Loading your order history...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="p-12 text-center bg-card rounded-xl border border-border space-y-4">
                <div className="flex size-14 mx-auto items-center justify-center rounded-full bg-sand text-muted-foreground">
                  <Package className="size-7" />
                </div>
                <div>
                  <h3 className="font-serif text-xl text-foreground">No orders yet</h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                    You have not placed any orders yet. Discover our handcrafted Jaipur bridal
                    suites, kundan necklaces, and 18K gold jewels.
                  </p>
                </div>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-ink text-ink-foreground hover:bg-gold hover:text-white text-xs font-medium uppercase tracking-widest transition-colors shadow-soft"
                >
                  <Compass className="size-3.5" />
                  <span>Explore Collection</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const isShipped = order.status === "SHIPPED";
                  const isDelivered = order.status === "DELIVERED";
                  const trackingUrl = order.shippingDetails?.trackingUrl;

                  return (
                    <div
                      key={order.id || order.orderId}
                      className="bg-card border border-border rounded-xl p-5 sm:p-6 shadow-soft space-y-5"
                    >
                      {/* Order Header */}
                      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border/60">
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-semibold text-foreground">
                              {order.orderId}
                            </span>
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[0.65rem] tracking-wider uppercase font-semibold border",
                                order.status === "PAID" &&
                                  "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800",
                                order.status === "SHIPPED" &&
                                  "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800",
                                order.status === "DELIVERED" &&
                                  "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-800",
                                order.status === "PENDING_PAYMENT" &&
                                  "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800",
                              )}
                            >
                              {order.status}
                            </span>
                          </div>
                          <p className="text-[0.72rem] text-muted-foreground flex items-center gap-1.5">
                            <Clock className="size-3" />
                            Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-serif text-lg text-foreground font-semibold">
                            {formatPrice(order.totalAmount)}
                          </p>
                          <p className="text-[0.68rem] text-muted-foreground">
                            {order.items?.length || 1} piece(s)
                          </p>
                        </div>
                      </div>

                      {/* Items Row */}
                      <div className="space-y-3">
                        {order.items?.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3.5">
                            <div className="size-14 rounded-md border border-border bg-muted/20 overflow-hidden shrink-0">
                              {item.image ? (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="size-full object-cover"
                                />
                              ) : (
                                <div className="size-full flex items-center justify-center text-muted-foreground">
                                  <Package className="size-5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs sm:text-sm font-medium text-foreground truncate">
                                {item.name}
                              </h4>
                              <p className="text-[0.7rem] text-muted-foreground">
                                Qty: {item.quantity} {item.color ? `• ${item.color}` : ""} • SKU:{" "}
                                {item.sku}
                              </p>
                            </div>
                            <p className="text-xs font-semibold text-foreground">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Shipping / Tracking Details if Dispatched */}
                      {order.shippingDetails && (
                        <div className="p-3.5 rounded-lg border border-border bg-sand/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                              <Truck className="size-3.5" />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">
                                {order.shippingDetails.courierName} Tracking:{" "}
                                <span className="font-mono text-gold font-bold">
                                  {order.shippingDetails.trackingNumber}
                                </span>
                              </p>
                              {order.shippingDetails.estimatedDelivery && (
                                <p className="text-[0.7rem] text-muted-foreground">
                                  Estimated Delivery: {order.shippingDetails.estimatedDelivery}
                                </p>
                              )}
                            </div>
                          </div>

                          {trackingUrl && (
                            <a
                              href={trackingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-ink text-ink-foreground hover:bg-gold hover:text-white text-[0.7rem] font-medium uppercase tracking-wider transition-colors"
                            >
                              <span>Track Live</span>
                              <ExternalLink className="size-3" />
                            </a>
                          )}
                        </div>
                      )}

                      {/* Action Links */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border/60">
                        <div className="flex flex-wrap items-center gap-4">
                          <Link
                            to="/order/$orderId"
                            params={{ orderId: order.orderId }}
                            className="text-xs font-medium text-gold hover:underline inline-flex items-center gap-1"
                          >
                            <span>View Full Invoice & Slip</span>
                            <ArrowRight className="size-3" />
                          </Link>
                          {(order.status === "PAID" ||
                            order.status === "PROCESSING" ||
                            order.status === "SHIPPED" ||
                            order.status === "DELIVERED") && (
                            <button
                              type="button"
                              onClick={() => {
                                setReturnOrder(order);
                                setReturnType("EXCHANGE");
                                setReturnReason("Size / fit issue");
                                setReturnNotes("");
                              }}
                              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 cursor-pointer"
                            >
                              Request Return / Exchange
                            </button>
                          )}
                        </div>

                        {/* Order WhatsApp Concierge */}
                        <a
                          href={`https://wa.me/${conciergePhone}?text=${encodeURIComponent(
                            `Hello Zarika Concierge, I have an inquiry regarding my order #${order.orderId}.`,
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-whatsapp transition-colors"
                        >
                          <MessageCircle className="size-3.5 text-whatsapp" />
                          <span>Concierge Support</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: PROFILE */}
        {activeTab === "profile" && (
          <div className="max-w-2xl bg-card border border-border rounded-xl p-6 sm:p-8 shadow-soft space-y-6">
            <div>
              <h2 className="font-serif text-2xl text-foreground font-normal">
                Personal Royal Profile
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Update your contact details and anniversary dates for bespoke gifting.
              </p>
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  WhatsApp Mobile Number
                </label>
                <div className="relative flex rounded-md border border-input bg-muted/40">
                  <span className="px-3 py-2.5 text-xs text-muted-foreground border-r border-border">
                    +91
                  </span>
                  <input
                    type="text"
                    disabled
                    value={customer?.mobileNumber}
                    className="w-full px-3.5 py-2.5 text-sm bg-transparent text-muted-foreground cursor-not-allowed focus:outline-hidden"
                  />
                  <span className="flex items-center pr-3 text-xs text-emerald-600 font-medium gap-1">
                    <CheckCircle2 className="size-3.5" />
                    Verified
                  </span>
                </div>
                <p className="text-[0.68rem] text-muted-foreground mt-1">
                  Verified via WhatsApp. Contact concierge to transfer to a new mobile number.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                    Date of Birth (Optional)
                  </label>
                  <input
                    type="date"
                    value={profileDob}
                    onChange={(e) => setProfileDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                  />
                  <p className="text-[0.68rem] text-muted-foreground mt-1">
                    Receive royal birthday gift vouchers.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                    Anniversary (Optional)
                  </label>
                  <input
                    type="date"
                    value={profileAnniversary}
                    onChange={(e) => setProfileAnniversary(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                  />
                  <p className="text-[0.68rem] text-muted-foreground mt-1">
                    Exclusive curated royal pairings.
                  </p>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-6 py-2.5 rounded-md text-xs font-medium uppercase tracking-widest bg-ink text-ink-foreground hover:bg-gold hover:text-white shadow-soft transition-all duration-200 flex items-center gap-2 cursor-pointer"
                >
                  {isUpdatingProfile ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Profile Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB CONTENT: SAVED ADDRESSES */}
        {activeTab === "addresses" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl text-foreground font-normal">
                  Saved Palatial Addresses
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Manage your delivery destinations for fast, 1-click checkout.
                </p>
              </div>

              <button
                type="button"
                onClick={openNewAddressModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-ink text-ink-foreground hover:bg-gold hover:text-white text-xs font-medium uppercase tracking-wider transition-colors shadow-soft cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Add Address</span>
              </button>
            </div>

            {(!customer?.addresses || customer.addresses.length === 0) ? (
              <div className="p-10 text-center bg-card rounded-xl border border-border space-y-3">
                <div className="size-12 mx-auto rounded-full bg-sand text-muted-foreground flex items-center justify-center">
                  <MapPin className="size-6" />
                </div>
                <h3 className="font-serif text-lg text-foreground">No saved addresses</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Add a delivery address to expedite your orders during checkout.
                </p>
                <button
                  type="button"
                  onClick={openNewAddressModal}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:underline cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Add First Address</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {customer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={cn(
                      "bg-card border rounded-xl p-5 shadow-soft flex flex-col justify-between space-y-4 relative transition-all",
                      addr.isDefault ? "border-gold ring-1 ring-gold/40" : "border-border",
                    )}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sand text-foreground text-[0.65rem] font-semibold uppercase tracking-wider">
                          <Home className="size-3" />
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="text-[0.65rem] font-semibold text-gold uppercase tracking-wider flex items-center gap-1">
                            <CheckCircle2 className="size-3" />
                            Default
                          </span>
                        )}
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-foreground">{addr.fullName}</p>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          {addr.address}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {addr.city}, {addr.state} — {addr.pincode}
                        </p>
                        <p className="text-[0.7rem] text-muted-foreground/80 mt-1">
                          Phone: +91 {addr.mobileNumber}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => openEditAddressModal(addr)}
                        className="text-muted-foreground hover:text-gold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Edit2 className="size-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-muted-foreground hover:text-destructive flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: WISHLIST */}
        {activeTab === "wishlist" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl text-foreground font-normal">
                  Your Saved Royal Treasures
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pieces you have favorited for your bridal trousseau or special occasions.
                </p>
              </div>

              <Link
                to="/wishlist"
                className="text-xs font-medium text-gold hover:underline inline-flex items-center gap-1"
              >
                <span>View Full Wishlist</span>
                <ArrowRight className="size-3" />
              </Link>
            </div>

            {wishlistedProducts.length === 0 ? (
              <div className="p-12 text-center bg-card rounded-xl border border-border space-y-3">
                <div className="size-12 mx-auto rounded-full bg-sand text-muted-foreground flex items-center justify-center">
                  <Heart className="size-6" />
                </div>
                <h3 className="font-serif text-lg text-foreground">Your wishlist is empty</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Click the heart icon on any piece while exploring our collection to save it here.
                </p>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-ink text-ink-foreground hover:bg-gold hover:text-white text-xs font-medium uppercase tracking-wider transition-colors shadow-soft"
                >
                  <Compass className="size-3.5" />
                  <span>Discover Jewelry</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                {wishlistedProducts.map((p) => (
                  <div
                    key={p.id}
                    className="bg-card border border-border rounded-xl overflow-hidden shadow-soft flex flex-col justify-between group"
                  >
                    <Link to="/product/$slug" params={{ slug: p.slug }}>
                      <div className="aspect-square bg-muted/20 overflow-hidden relative">
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    </Link>
                    <div className="p-4 space-y-2">
                      <Link to="/product/$slug" params={{ slug: p.slug }}>
                        <h4 className="text-xs sm:text-sm font-medium text-foreground truncate hover:text-gold transition-colors">
                          {p.name}
                        </h4>
                      </Link>
                      <p className="font-serif text-sm font-semibold text-foreground">
                        {formatPrice(p.salePrice || p.price)}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(p);
                          toast.success(`Added "${p.name}" to shopping bag!`);
                        }}
                        className="w-full py-2 text-[0.68rem] font-medium uppercase tracking-wider bg-ink text-ink-foreground rounded-sm hover:bg-gold hover:text-white transition-colors cursor-pointer"
                      >
                        Move to Bag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL: ADD / EDIT ADDRESS */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border rounded-xl p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-serif text-xl text-foreground font-normal">
                {editingAddressId ? "Edit Delivery Address" : "Add Delivery Address"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAddressSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {["Home", "Office", "Residence"].map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setAddressLabel(lbl)}
                    className={cn(
                      "py-1.5 text-xs font-medium uppercase tracking-wider rounded-md border text-center transition-colors cursor-pointer",
                      addressLabel === lbl
                        ? "border-gold bg-gold/15 text-gold font-semibold"
                        : "border-input text-muted-foreground hover:border-gold/50",
                    )}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Recipient Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={addressFullName}
                  onChange={(e) => setAddressFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Mobile Number (for Courier updates) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={addressMobile}
                  onChange={(e) => setAddressMobile(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  Street Address & House / Suite No. *
                </label>
                <textarea
                  required
                  rows={2}
                  value={addressStreet}
                  onChange={(e) => setAddressStreet(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressCity}
                    onChange={(e) => setAddressCity(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                    Pincode (6 digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={addressPincode}
                    onChange={(e) => setAddressPincode(e.target.value.replace(/\D/g, ""))}
                    className="w-full px-3.5 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  State *
                </label>
                <select
                  value={addressState}
                  onChange={(e) => setAddressState(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:ring-1 focus:ring-gold focus:outline-hidden cursor-pointer"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="default-check"
                  checked={addressIsDefault}
                  onChange={(e) => setAddressIsDefault(e.target.checked)}
                  className="rounded text-gold focus:ring-gold cursor-pointer"
                />
                <label
                  htmlFor="default-check"
                  className="text-xs text-foreground cursor-pointer select-none"
                >
                  Set as default delivery address
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="px-4 py-2 text-xs rounded-md border border-border text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="px-5 py-2 text-xs font-medium uppercase tracking-wider rounded-md bg-ink text-ink-foreground hover:bg-gold hover:text-white transition-colors cursor-pointer"
                >
                  {isSavingAddress ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RETURN / EXCHANGE REQUEST */}
      {returnOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="font-serif text-xl text-foreground font-normal">
                  Return or Exchange
                </h3>
                <p className="text-[0.7rem] font-mono text-muted-foreground">{returnOrder.orderId}</p>
              </div>
              <button
                type="button"
                onClick={() => setReturnOrder(null)}
                className="text-muted-foreground hover:text-foreground text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitReturn} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(["EXCHANGE", "RETURN"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setReturnType(t)}
                    className={cn(
                      "py-2 text-xs font-medium uppercase tracking-wider rounded-md border cursor-pointer transition-colors",
                      returnType === t
                        ? "border-gold bg-gold/15 text-gold font-semibold"
                        : "border-input text-muted-foreground hover:border-gold/50",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Reason *
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:outline-hidden"
                >
                  <option value="Size / fit issue">Size / fit issue</option>
                  <option value="Received damaged piece">Received damaged piece</option>
                  <option value="Wrong item received">Wrong item received</option>
                  <option value="Changed my mind">Changed my mind</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Additional Details (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="Share any details so our Jaipur concierge can assist swiftly..."
                  className="w-full px-3 py-2 text-xs rounded-md border border-input bg-background text-foreground focus:border-gold focus:outline-hidden resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setReturnOrder(null)}
                  className="px-4 py-2 text-xs rounded-md border border-border text-muted-foreground hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReturn}
                  className="px-5 py-2 text-xs font-medium uppercase tracking-wider rounded-md bg-ink text-ink-foreground hover:bg-gold hover:text-white transition-colors cursor-pointer"
                >
                  {submittingReturn ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
