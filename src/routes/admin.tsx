import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import {
  Archive,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit2,
  ExternalLink,
  Eye,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProductEditDialog } from "@/components/admin/ProductEditDialog";
import { AddProductDialog } from "@/components/admin/AddProductDialog";
import { OrderPackingSlip } from "@/components/admin/OrderPackingSlip";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";
import { CouponsManager } from "@/components/admin/CouponsManager";
import { WhatsAppNotificationDialog } from "@/components/admin/WhatsAppNotificationDialog";
import { CourierDispatchDialog } from "@/components/admin/CourierDispatchDialog";
import { NewsletterManager } from "@/components/admin/NewsletterManager";
import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { CustomersManager } from "@/components/admin/CustomersManager";
import { ReturnsManager } from "@/components/admin/ReturnsManager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useStore } from "@/context/store-context";
import { adminFetch, ADMIN_UNAUTH_EVENT, setAdminToken } from "@/lib/admin-auth";
import { categories } from "@/data/categories";
import { formatPrice } from "@/lib/format";
import type { CategorySlug, Order, OrderStatus, Product } from "@/data/types";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Zarika — Admin Management Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

const AUTH_SESSION_KEY = "aurelle.admin.authed";

function AdminPage() {
  const {
    products,
    updateProduct,
    addProduct,
    deleteProduct,
    resetCatalog,
    inquiries,
    deleteInquiry,
    clearInquiries,
    whatsappNumber,
    setWhatsappNumber,
  } = useStore();

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [loginLoading, setLoginLoading] = useState<boolean>(false);
  const [usingDefaultPin, setUsingDefaultPin] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  // Product Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stockFilter, setStockFilter] = useState<string>("all");

  // Dialogs
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Settings State
  const [customWaInput, setCustomWaInput] = useState(whatsappNumber);
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");

  // Orders Management State
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [waAlertOrder, setWaAlertOrder] = useState<Order | null>(null);
  const [shippingOrder, setShippingOrder] = useState<Order | null>(null);

  const fetchAdminOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await adminFetch("/api/admin/orders");
      if (res.ok) {
        const data = await res.json();
        setAdminOrders(data.orders || []);
      }
    } catch (err) {
      console.error("Failed to load admin orders:", err);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAdminOrders();
    }
  }, [isAuthenticated]);

  const handleUpdateStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await adminFetch("/api/admin/orders/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status: nextStatus }),
      });
      if (res.ok) {
        toast.success(`Order ${orderId} status set to ${nextStatus}`);
        setAdminOrders((prev) =>
          prev.map((o) => (o.orderId === orderId ? { ...o, status: nextStatus } : o)),
        );
        if (selectedOrder?.orderId === orderId) {
          setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
        }
      } else {
        toast.error("Failed to update status");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const filteredOrders = useMemo(() => {
    return adminOrders.filter((o) => {
      const matchesSearch =
        !orderSearchQuery.trim() ||
        o.orderId.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
        o.customer.fullName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
        o.customer.mobileNumber.includes(orderSearchQuery) ||
        o.customer.email.toLowerCase().includes(orderSearchQuery.toLowerCase());

      const matchesStatus =
        orderStatusFilter === "all" ||
        o.status === orderStatusFilter ||
        o.payment.status === orderStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [adminOrders, orderSearchQuery, orderStatusFilter]);

  const totalRevenue = useMemo(() => {
    return adminOrders
      .filter((o) => o.status === "PAID" || o.payment.status === "SUCCESS")
      .reduce((sum, o) => sum + o.totalAmount, 0);
  }, [adminOrders]);

  const paidOrdersCount = useMemo(() => {
    return adminOrders.filter((o) => o.status === "PAID" || o.payment.status === "SUCCESS").length;
  }, [adminOrders]);

  // Verify server-side admin session on mount & listen for 401 expiration
  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/session")
      .then(async (res) => {
        if (!active) return;
        const data = res.ok ? await res.json().catch(() => ({})) : {};
        const ok = Boolean(res.ok && data.authenticated);
        setIsAuthenticated(ok);
        if (!ok) {
          try {
            window.sessionStorage.removeItem(AUTH_SESSION_KEY);
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {
        if (active) setIsAuthenticated(false);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    const onUnauthorized = () => {
      setIsAuthenticated(false);
      setPinError("Your admin session expired. Please sign in again.");
    };
    window.addEventListener(ADMIN_UNAUTH_EVENT, onUnauthorized);
    return () => {
      active = false;
      window.removeEventListener(ADMIN_UNAUTH_EVENT, onUnauthorized);
    };
  }, []);

  useEffect(() => {
    setCustomWaInput(whatsappNumber);
  }, [whatsappNumber]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setPinError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setAdminToken(data.token || null);
        try {
          window.sessionStorage.setItem(AUTH_SESSION_KEY, "true");
        } catch {
          /* ignore */
        }
        setUsingDefaultPin(Boolean(data.usingDefaultPin));
        setIsAuthenticated(true);
        setPinError("");
        toast.success(
          data.usingDefaultPin
            ? "Welcome to Zarika Admin (Please update default PIN in Settings)"
            : "Welcome to Zarika Admin",
        );
      } else {
        setPinError(data.error || "Incorrect PIN. Please try again.");
      }
    } catch {
      setPinError("Unable to reach authentication server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    } catch {
      /* ignore */
    }
    setAdminToken(null);
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      /* ignore */
    }
    setIsAuthenticated(false);
    setPinInput("");
    toast.info("Admin session locked");
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPinInput.trim().length < 4) {
      toast.error("New PIN must be at least 4 characters");
      return;
    }
    try {
      const res = await adminFetch("/api/admin/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPin: currentPinInput.trim(),
          newPin: newPinInput.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setUsingDefaultPin(false);
        toast.success("Admin PIN securely updated on server");
        setCurrentPinInput("");
        setNewPinInput("");
      } else {
        toast.error(data.error || "Failed to save new PIN");
      }
    } catch {
      toast.error("Network error updating PIN");
    }
  };

  const handleSaveWaNumber = (e: React.FormEvent) => {
    e.preventDefault();
    setWhatsappNumber(customWaInput.trim());
    toast.success("WhatsApp concierge number updated");
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat = categoryFilter === "all" || p.category === categoryFilter;
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "in_stock" && p.inStock) ||
        (stockFilter === "out_of_stock" && !p.inStock);

      return matchesSearch && matchesCat && matchesStock;
    });
  }, [products, searchQuery, categoryFilter, stockFilter]);

  // Statistics
  const totalStockCount = useMemo(() => products.filter((p) => p.inStock).length, [products]);
  const outOfStockCount = products.length - totalStockCount;
  const totalCatalogValue = useMemo(
    () => products.reduce((acc, p) => acc + (p.salePrice ?? p.price), 0),
    [products],
  );

  // 1. Session Check & PIN Lock Screen
  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <RefreshCw className="size-6 animate-spin text-gold" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md border-border shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent/15 text-accent">
              <Lock className="size-5" />
            </div>
            <CardTitle className="font-serif text-3xl font-normal tracking-wide">
              Zarika Admin
            </CardTitle>
            <CardDescription className="text-sm">
              Enter your server-verified manager passcode to access catalog management and customer orders.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="pin" className="text-xs font-semibold uppercase tracking-wider">
                  Passcode / PIN
                </Label>
                <Input
                  id="pin"
                  type="password"
                  placeholder="Enter manager passcode"
                  maxLength={64}
                  className="text-center font-mono text-lg tracking-widest"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError("");
                  }}
                  autoFocus
                  required
                />
                {pinError && <p className="text-xs font-medium text-destructive">{pinError}</p>}
              </div>

              <Button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-primary text-primary-foreground"
              >
                {loginLoading ? "Verifying..." : "Unlock Portal"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 2. Authenticated Dashboard
  return (
    <div className="min-h-screen pb-16">
      <AdminHeader
        productCount={products.length}
        inquiryCount={inquiries.length}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {usingDefaultPin && (
          <div className="mb-6 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
            <span>
              <strong>Security Notice:</strong> You are signed in with the default dev PIN. Set a custom PIN in the <strong>Settings</strong> tab or configure <code className="font-mono">ADMIN_PIN</code> in your environment variables before going live.
            </span>
          </div>
        )}
        <Tabs defaultValue="overview" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-serif text-3xl font-light text-foreground sm:text-4xl">
                Store Dashboard
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Manage your jewelry catalog, customer inquiries, and storefront settings.
              </p>
            </div>

            <TabsList className="bg-muted p-1 rounded-md flex flex-wrap h-auto gap-1">
              <TabsTrigger value="overview" className="gap-1.5 text-xs">
                <TrendingUp className="size-3.5" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="catalog" className="gap-1.5 text-xs">
                <Package className="size-3.5" />
                Catalog ({products.length})
              </TabsTrigger>
              <TabsTrigger value="orders" className="gap-1.5 text-xs">
                <ShoppingBag className="size-3.5" />
                Orders ({adminOrders.length})
              </TabsTrigger>
              <TabsTrigger value="customers" className="gap-1.5 text-xs">
                <Users className="size-3.5 text-gold" />
                Customers
              </TabsTrigger>
              <TabsTrigger value="reviews" className="gap-1.5 text-xs">
                <Star className="size-3.5 text-gold" />
                Reviews
              </TabsTrigger>
              <TabsTrigger value="returns" className="gap-1.5 text-xs">
                <RotateCcw className="size-3.5" />
                Returns
              </TabsTrigger>
              <TabsTrigger value="newsletter" className="gap-1.5 text-xs">
                <Mail className="size-3.5" />
                Newsletter
              </TabsTrigger>
              <TabsTrigger value="inquiries" className="gap-1.5 text-xs">
                <MessageCircle className="size-3.5" />
                Inquiries ({inquiries.length})
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1.5 text-xs">
                <Eye className="size-3.5 text-gold" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="coupons" className="gap-1.5 text-xs">
                <Tag className="size-3.5 text-gold" />
                Coupons
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-1.5 text-xs">
                <Settings className="size-3.5" />
                Settings
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TAB 1: OVERVIEW */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Total Products
                  </CardTitle>
                  <Package className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-semibold">{products.length}</div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Across {categories.length} jewelry categories
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    In Stock
                  </CardTitle>
                  <Sparkles className="size-4 text-gold" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-semibold text-foreground">{totalStockCount}</div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {outOfStockCount > 0 ? (
                      <span className="text-destructive font-medium">
                        {outOfStockCount} pieces out of stock
                      </span>
                    ) : (
                      "All pieces currently available"
                    )}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    WhatsApp Inquiries
                  </CardTitle>
                  <MessageCircle className="size-4 text-whatsapp" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-semibold">{inquiries.length}</div>
                  <p className="mt-1 text-xs text-muted-foreground">Customer order intent leads</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Avg Item Price
                  </CardTitle>
                  <TrendingUp className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-semibold">
                    {products.length
                      ? formatPrice(Math.round(totalCatalogValue / products.length))
                      : "₹0"}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Catalog average value</p>
                </CardContent>
              </Card>
            </div>

            {/* Category distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-semibold">Category Breakdown</CardTitle>
                <CardDescription className="text-xs">
                  Distribution of pieces across core collections
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {categories.map((cat) => {
                    const count = products.filter((p) => p.category === cat.slug).length;
                    return (
                      <div
                        key={cat.slug}
                        className="flex flex-col justify-between rounded-lg border border-border bg-card p-3"
                      >
                        <span className="text-xs font-medium text-muted-foreground capitalize">
                          {cat.name}
                        </span>
                        <div className="mt-2 flex items-baseline justify-between">
                          <span className="text-2xl font-semibold text-foreground">{count}</span>
                          <span className="text-xs text-muted-foreground">items</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Recent inquiries preview */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">Recent Order Inquiries</CardTitle>
                  <CardDescription className="text-xs">
                    Latest customer intent messages generated from the storefront
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {inquiries.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No customer inquiries logged yet. When a visitor clicks "Order on WhatsApp", it
                    will appear here automatically.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div
                        key={inq.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-border bg-card p-3 gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {inq.productName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            SKU: {inq.productSku} • Qty: {inq.quantity} • Finish:{" "}
                            {inq.finish || "Standard"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 sm:text-right">
                          <span className="text-sm font-semibold text-foreground">
                            {formatPrice(inq.totalPrice)}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(inq.timestamp).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: CATALOG MANAGEMENT */}
          <TabsContent value="catalog" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-lg font-semibold">Product Catalog</CardTitle>
                    <CardDescription className="text-xs">
                      Edit details, update pricing, and toggle live stock availability.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                          <RefreshCw className="size-3.5" />
                          Reset Defaults
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Reset Catalog to Initial Seed Data?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will revert all custom products, pricing changes, and stock toggles
                            back to the initial Zarika catalog.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => {
                              resetCatalog();
                              toast.success("Catalog reset to initial data");
                            }}
                          >
                            Reset Catalog
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <Button
                      size="sm"
                      onClick={() => setIsAddOpen(true)}
                      className="gap-1.5 text-xs bg-primary text-primary-foreground"
                    >
                      <Plus className="size-3.5" />
                      Add Product
                    </Button>
                  </div>
                </div>

                {/* Filter Controls */}
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search title, SKU, tags..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 text-xs"
                    />
                  </div>

                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.slug} value={c.slug}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={stockFilter} onValueChange={setStockFilter}>
                    <SelectTrigger className="text-xs">
                      <SelectValue placeholder="Availability" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Stock Status</SelectItem>
                      <SelectItem value="in_stock">In Stock Only</SelectItem>
                      <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-xs font-semibold uppercase tracking-wider">
                        <TableHead className="w-16">Item</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead className="text-center">In Stock</TableHead>
                        <TableHead className="text-center">Featured</TableHead>
                        <TableHead className="text-center">New</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProducts.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="py-8 text-center text-sm text-muted-foreground"
                          >
                            No products match your current filters.
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredProducts.map((prod) => (
                          <TableRow key={prod.id}>
                            <TableCell>
                              <img
                                src={prod.images[0]}
                                alt={prod.name}
                                className="size-11 rounded object-cover border border-border bg-muted"
                                loading="lazy"
                              />
                            </TableCell>

                            <TableCell>
                              <div className="min-w-44">
                                <p className="font-medium text-foreground text-sm leading-tight">
                                  {prod.name}
                                </p>
                                <span className="font-mono text-[11px] text-muted-foreground">
                                  {prod.sku}
                                </span>
                              </div>
                            </TableCell>

                            <TableCell>
                              <Badge variant="outline" className="text-xs font-normal capitalize">
                                {prod.category}
                              </Badge>
                            </TableCell>

                            <TableCell>
                              <div>
                                <span className="font-semibold text-sm text-foreground">
                                  {formatPrice(prod.salePrice ?? prod.price)}
                                </span>
                                {prod.salePrice && (
                                  <span className="block text-xs line-through text-muted-foreground">
                                    {formatPrice(prod.price)}
                                  </span>
                                )}
                              </div>
                            </TableCell>

                            <TableCell className="text-center">
                              <Switch
                                checked={prod.inStock}
                                onCheckedChange={(val) => {
                                  updateProduct(prod.id, { inStock: val });
                                  toast.success(
                                    `"${prod.name}" marked ${val ? "In Stock" : "Out of Stock"}`,
                                  );
                                }}
                              />
                            </TableCell>

                            <TableCell className="text-center">
                              <Switch
                                checked={prod.featured}
                                onCheckedChange={(val) => {
                                  updateProduct(prod.id, { featured: val });
                                  toast.success(
                                    `"${prod.name}" ${val ? "marked as Featured" : "removed from Featured"}`,
                                  );
                                }}
                              />
                            </TableCell>

                            <TableCell className="text-center">
                              <Switch
                                checked={prod.newArrival}
                                onCheckedChange={(val) => {
                                  updateProduct(prod.id, { newArrival: val });
                                  toast.success(
                                    `"${prod.name}" ${val ? "marked as New Arrival" : "removed from New Arrivals"}`,
                                  );
                                }}
                              />
                            </TableCell>

                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 text-muted-foreground hover:text-foreground"
                                  onClick={() => setEditingProduct(prod)}
                                  title="Edit details"
                                >
                                  <Edit2 className="size-3.5" />
                                </Button>

                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="size-8 text-muted-foreground hover:text-destructive"
                                      title="Delete piece"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Product?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to remove "{prod.name}" ({prod.sku})
                                        from the catalog?
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                        onClick={() => {
                                          deleteProduct(prod.id);
                                          toast.info(`Deleted "${prod.name}"`);
                                        }}
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: INQUIRIES & LEADS */}
          <TabsContent value="inquiries" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">WhatsApp Order Leads</CardTitle>
                  <CardDescription className="text-xs">
                    Logged when shoppers click "Order on WhatsApp" across product pages.
                  </CardDescription>
                </div>
                {inquiries.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      clearInquiries();
                      toast.info("Cleared all inquiry records");
                    }}
                    className="text-xs text-muted-foreground hover:text-destructive gap-1.5"
                  >
                    <Trash2 className="size-3.5" />
                    Clear All
                  </Button>
                )}
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-xs font-semibold uppercase tracking-wider">
                        <TableHead>Date & Time</TableHead>
                        <TableHead>Product Requested</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Finish</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {inquiries.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="py-8 text-center text-sm text-muted-foreground"
                          >
                            No inquiries recorded yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        inquiries.map((inq) => (
                          <TableRow key={inq.id}>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {new Date(inq.timestamp).toLocaleString(undefined, {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </TableCell>
                            <TableCell className="font-medium text-sm text-foreground">
                              {inq.productName}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {inq.productSku}
                            </TableCell>
                            <TableCell className="text-xs capitalize text-muted-foreground">
                              {inq.finish || "Standard"}
                            </TableCell>
                            <TableCell className="text-xs text-foreground font-medium">
                              {inq.quantity}
                            </TableCell>
                            <TableCell className="font-semibold text-xs text-foreground">
                              {formatPrice(inq.totalPrice)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted-foreground hover:text-destructive"
                                onClick={() => deleteInquiry(inq.id)}
                                title="Remove record"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: ORDERS (Cashfree & Firebase) */}
          <TabsContent value="orders" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <ShoppingBag className="size-4 text-gold" />
                    Customer Orders (Cashfree & Firebase)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Live customer orders with server-verified Cashfree payment status and
                    fulfillment tracking.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={fetchAdminOrders}
                    disabled={ordersLoading}
                    className="text-xs gap-1.5"
                  >
                    <RefreshCw className={ordersLoading ? "size-3.5 animate-spin" : "size-3.5"} />
                    <span>Refresh Orders</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Search & Status Filters */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
                    <Input
                      placeholder="Search by Order ID, customer, phone, or email..."
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      className="pl-9 text-xs"
                    />
                  </div>

                  <Select value={orderStatusFilter} onValueChange={setOrderStatusFilter}>
                    <SelectTrigger className="w-full sm:w-44 text-xs">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="PAID">PAID</SelectItem>
                      <SelectItem value="PENDING_PAYMENT">PENDING_PAYMENT</SelectItem>
                      <SelectItem value="PROCESSING">PROCESSING</SelectItem>
                      <SelectItem value="SHIPPED">SHIPPED</SelectItem>
                      <SelectItem value="DELIVERED">DELIVERED</SelectItem>
                      <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Orders Table */}
                <div className="overflow-x-auto rounded-xs border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="text-xs font-semibold uppercase tracking-wider">
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Payment</TableHead>
                        <TableHead>Fulfillment</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredOrders.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={8}
                            className="py-10 text-center text-sm text-muted-foreground"
                          >
                            {ordersLoading
                              ? "Loading orders from database..."
                              : "No matching customer orders found."}
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredOrders.map((ord) => (
                          <TableRow key={ord.orderId}>
                            <TableCell className="font-mono text-xs font-semibold text-foreground">
                              {ord.orderId}
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="font-medium text-foreground block">
                                {ord.customer.fullName}
                              </span>
                              <span className="text-muted-foreground text-[11px] flex items-center gap-1">
                                +91 {ord.customer.mobileNumber}
                                {ord.customer.phoneVerified && (
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                                    ✓ WA Verified
                                  </span>
                                )}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </TableCell>
                            <TableCell className="text-xs text-foreground">
                              {ord.items.length} {ord.items.length === 1 ? "piece" : "pieces"}
                            </TableCell>
                            <TableCell className="font-semibold text-xs text-gold">
                              {formatPrice(ord.totalAmount)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  ord.payment.status === "SUCCESS" || ord.status === "PAID"
                                    ? "default"
                                    : ord.payment.status === "FAILED"
                                      ? "destructive"
                                      : "secondary"
                                }
                                className="text-[10px] tracking-wider uppercase font-semibold"
                              >
                                {ord.payment.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Select
                                value={ord.status}
                                onValueChange={(val: OrderStatus) =>
                                  handleUpdateStatus(ord.orderId, val)
                                }
                              >
                                <SelectTrigger className="h-7 text-[11px] w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="PAID">PAID</SelectItem>
                                  <SelectItem value="PROCESSING">PROCESSING</SelectItem>
                                  <SelectItem value="SHIPPED">SHIPPED</SelectItem>
                                  <SelectItem value="DELIVERED">DELIVERED</SelectItem>
                                  <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                                </SelectContent>
                              </Select>
                              {ord.shippingDetails && (
                                <a
                                  href={
                                    ord.shippingDetails.trackingUrl ||
                                    `https://www.google.com/search?q=${encodeURIComponent(
                                      `${ord.shippingDetails.courierName} tracking ${ord.shippingDetails.trackingNumber}`,
                                    )}`
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[10px] text-accent hover:underline flex items-center gap-1 font-mono pt-1 max-w-[130px] truncate"
                                  title={`Track on ${ord.shippingDetails.courierName}`}
                                >
                                  <Truck className="size-2.5 shrink-0" />
                                  <span className="truncate">
                                    {ord.shippingDetails.courierName}:{" "}
                                    {ord.shippingDetails.trackingNumber}
                                  </span>
                                </a>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setShippingOrder(ord)}
                                  title="Courier Logistics & AWB Dispatch"
                                  className="size-7 text-accent hover:bg-accent/15 hover:text-accent cursor-pointer"
                                >
                                  <Truck className="size-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setWaAlertOrder(ord)}
                                  title="Send WhatsApp Customer Alert"
                                  className="size-7 text-[#25D366] hover:bg-[#25D366]/15 hover:text-[#25D366] cursor-pointer"
                                >
                                  <MessageCircle className="size-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setSlipOrder(ord)}
                                  title="Print Luxury Packing Slip"
                                  className="size-7 text-muted-foreground hover:text-gold cursor-pointer"
                                >
                                  <Printer className="size-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedOrder(ord)}
                                  className="text-xs text-gold hover:text-gold/80 cursor-pointer"
                                >
                                  Details
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 5: VISITOR ANALYTICS & CONVERSION FUNNEL */}
          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsDashboard />
          </TabsContent>

          {/* TAB 6: PROMOTIONAL COUPONS & LAUNCH VOUCHERS */}
          <TabsContent value="coupons" className="space-y-6">
            <CouponsManager />
          </TabsContent>

          {/* TAB 4: SETTINGS */}
          <TabsContent value="settings" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* WhatsApp Concierge Number */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <MessageCircle className="size-4 text-whatsapp" />
                    WhatsApp Concierge Phone
                  </CardTitle>
                  <CardDescription className="text-xs">
                    The business phone number where customer WhatsApp orders will be sent.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveWaNumber} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="waNum" className="text-xs">
                        Phone Number (with Country Code)
                      </Label>
                      <Input
                        id="waNum"
                        placeholder="e.g. 919876543210"
                        value={customWaInput}
                        onChange={(e) => setCustomWaInput(e.target.value)}
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Include country code without "+" or spaces (e.g. 91 for India). Leave blank
                        for preview modal only.
                      </p>
                    </div>
                    <Button type="submit" size="sm" className="bg-primary text-primary-foreground">
                      Save WhatsApp Number
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Admin Passcode / PIN */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <KeyRound className="size-4 text-accent" />
                    Change Admin PIN
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Update the security passcode required to access this portal.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleChangePin} className="space-y-3">
                    <div className="space-y-1">
                      <Label htmlFor="currPin" className="text-xs">
                        Current PIN
                      </Label>
                      <Input
                        id="currPin"
                        type="password"
                        placeholder="Current PIN (default is 1234)"
                        value={currentPinInput}
                        onChange={(e) => setCurrentPinInput(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="nextPin" className="text-xs">
                        New PIN
                      </Label>
                      <Input
                        id="nextPin"
                        type="password"
                        placeholder="New PIN (min 4 digits)"
                        value={newPinInput}
                        onChange={(e) => setNewPinInput(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" size="sm" variant="outline">
                      Update Passcode
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* NEW ENHANCED ADMIN TABS */}
          <TabsContent value="customers" className="space-y-6">
            <CustomersManager />
          </TabsContent>

          <TabsContent value="reviews" className="space-y-6">
            <ReviewsManager />
          </TabsContent>

          <TabsContent value="returns" className="space-y-6">
            <ReturnsManager />
          </TabsContent>

          <TabsContent value="newsletter" className="space-y-6">
            <NewsletterManager />
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit Product Modal */}
      <ProductEditDialog
        product={editingProduct}
        open={Boolean(editingProduct)}
        onOpenChange={(open) => !open && setEditingProduct(null)}
        onSave={updateProduct}
      />

      {/* Add Product Modal */}
      <AddProductDialog open={isAddOpen} onOpenChange={setIsAddOpen} onAdd={addProduct} />

      {/* Order Details Dialog */}
      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedOrder && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <DialogTitle className="font-serif text-2xl">
                      Order Details: {selectedOrder.orderId}
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                      Placed on {new Date(selectedOrder.createdAt).toLocaleString("en-IN")}
                    </DialogDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShippingOrder(selectedOrder)}
                      className="border-accent/40 text-accent hover:bg-accent/10 text-xs flex items-center gap-1.5 h-7 cursor-pointer"
                    >
                      <Truck className="size-3.5" />
                      <span>Ship Courier</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setWaAlertOrder(selectedOrder)}
                      className="border-[#25D366]/40 text-[#25D366] hover:bg-[#25D366]/10 text-xs flex items-center gap-1.5 h-7 cursor-pointer"
                    >
                      <MessageCircle className="size-3.5" />
                      <span>WhatsApp Alert</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSlipOrder(selectedOrder)}
                      className="border-gold/40 text-gold hover:bg-gold/10 text-xs flex items-center gap-1.5 h-7 cursor-pointer"
                    >
                      <Printer className="size-3.5" />
                      <span>Print Packing Slip</span>
                    </Button>
                    <Badge
                      variant={
                        selectedOrder.payment.status === "SUCCESS" || selectedOrder.status === "PAID"
                          ? "default"
                          : "secondary"
                      }
                      className="uppercase tracking-wider text-xs"
                    >
                      Payment: {selectedOrder.payment.status}
                    </Badge>
                  </div>
                </div>
              </DialogHeader>

              {/* Customer and Delivery Info */}
              <div
                className={`grid grid-cols-1 gap-4 rounded-xs bg-muted/30 p-4 text-xs ${
                  selectedOrder.shippingDetails ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
                <div className="space-y-1">
                  <p className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
                    Customer
                  </p>
                  <p className="font-medium text-foreground">{selectedOrder.customer.fullName}</p>
                  <p className="text-muted-foreground">{selectedOrder.customer.email}</p>
                  <p className="font-mono text-muted-foreground flex items-center gap-1.5">
                    +91 {selectedOrder.customer.mobileNumber}
                    {selectedOrder.customer.phoneVerified && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded font-medium">
                        ✓ WhatsApp Verified
                      </span>
                    )}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="font-semibold text-foreground uppercase tracking-wider text-[11px]">
                    Delivery Destination
                  </p>
                  <p className="text-muted-foreground">{selectedOrder.customer.address}</p>
                  <p className="text-muted-foreground">
                    {selectedOrder.customer.city}, {selectedOrder.customer.state} —{" "}
                    {selectedOrder.customer.pincode}
                  </p>
                </div>

                {selectedOrder.shippingDetails && (
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <Truck className="size-3 text-gold" />
                      Courier Dispatch
                    </p>
                    <p className="font-medium text-foreground">
                      {selectedOrder.shippingDetails.courierName}
                    </p>
                    <p className="font-mono text-xs font-semibold text-gold">
                      AWB: {selectedOrder.shippingDetails.trackingNumber}
                    </p>
                    {selectedOrder.shippingDetails.estimatedDelivery && (
                      <p className="text-[11px] text-muted-foreground">
                        ETA: {selectedOrder.shippingDetails.estimatedDelivery}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Order Items */}
              <div className="space-y-3">
                <h4 className="font-serif text-base text-foreground">Ordered Pieces</h4>
                <div className="divide-y divide-border/60 border-y border-border/60">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.productId}
                      className="py-2.5 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="size-10 object-cover rounded-xs"
                          />
                        )}
                        <div>
                          <p className="font-medium text-foreground">{item.name}</p>
                          <p className="text-muted-foreground text-[11px]">
                            Qty: {item.quantity} {item.color ? `• Finish: ${item.color}` : ""} •
                            SKU: {item.sku}
                          </p>
                        </div>
                      </div>
                      <span className="font-medium">{formatPrice(item.subtotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1 text-xs pt-1">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatPrice(selectedOrder.subtotal)}</span>
                  </div>
                  {Boolean(selectedOrder.discountAmount && selectedOrder.discountAmount > 0) && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Voucher Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ""}</span>
                      <span>- {formatPrice(selectedOrder.discountAmount!)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span>
                      {selectedOrder.shippingAmount === 0
                        ? "Complimentary"
                        : formatPrice(selectedOrder.shippingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-sm pt-1 border-t border-border/60">
                    <span>Total</span>
                    <span className="text-gold">{formatPrice(selectedOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Cashfree Payment Gateway Details */}
              <div className="rounded-xs border border-border/80 p-3.5 text-xs space-y-1.5 bg-card">
                <p className="font-semibold text-foreground uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <CreditCard className="size-3.5 text-gold" />
                  Cashfree Gateway Transaction
                </p>
                <div className="grid grid-cols-2 gap-2 text-muted-foreground text-[11px]">
                  <div>
                    <span>Gateway: </span>
                    <strong className="text-foreground capitalize">
                      {selectedOrder.payment.gateway}
                    </strong>
                  </div>
                  <div>
                    <span>Payment ID: </span>
                    <span className="font-mono text-foreground">
                      {selectedOrder.payment.gatewayPaymentId || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span>Payment Method: </span>
                    <span className="text-foreground">
                      {selectedOrder.payment.method || "Online"}
                    </span>
                  </div>
                  <div>
                    <span>Paid At: </span>
                    <span className="text-foreground">
                      {selectedOrder.payment.paidAt
                        ? new Date(selectedOrder.payment.paidAt).toLocaleString("en-IN")
                        : "Awaiting"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Fulfillment Status Updater */}
              <div className="flex items-center justify-between gap-4 pt-2 border-t border-border/80">
                <span className="text-xs font-medium text-foreground">
                  Update Fulfillment State:
                </span>
                <Select
                  value={selectedOrder.status}
                  onValueChange={(val: OrderStatus) =>
                    handleUpdateStatus(selectedOrder.orderId, val)
                  }
                >
                  <SelectTrigger className="w-44 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAID">PAID</SelectItem>
                    <SelectItem value="PROCESSING">PROCESSING</SelectItem>
                    <SelectItem value="SHIPPED">SHIPPED</SelectItem>
                    <SelectItem value="DELIVERED">DELIVERED</SelectItem>
                    <SelectItem value="CANCELLED">CANCELLED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Luxury Packing Slip & Tax Invoice Printable Modal */}
      <OrderPackingSlip
        order={slipOrder}
        open={!!slipOrder}
        onOpenChange={(open) => {
          if (!open) setSlipOrder(null);
        }}
      />

      {/* WhatsApp Customer Notification Hub */}
      <WhatsAppNotificationDialog
        order={waAlertOrder}
        open={Boolean(waAlertOrder)}
        onOpenChange={(open) => {
          if (!open) setWaAlertOrder(null);
        }}
        onOrderUpdated={fetchAdminOrders}
      />

      {/* Courier Logistics & AWB Generation Modal */}
      <CourierDispatchDialog
        order={shippingOrder}
        open={Boolean(shippingOrder)}
        onOpenChange={(open) => {
          if (!open) setShippingOrder(null);
        }}
        onDispatched={fetchAdminOrders}
      />
    </div>
  );
}
