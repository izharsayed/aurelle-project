import { useEffect, useState } from "react";
import { Download, MessageCircle, RefreshCw, Search, ShoppingCart, Trash2, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adminFetch } from "@/lib/admin-auth";
import { formatPrice } from "@/lib/format";
import type { AbandonedCart } from "@/data/types";
import { toast } from "sonner";

interface CustomerCrm {
  id: string;
  mobileNumber: string;
  fullName: string;
  email: string;
  city?: string;
  state?: string;
  dateOfBirth?: string;
  anniversary?: string;
  wishlist?: string[];
  orderCount: number;
  paidOrderCount: number;
  totalSpent: number;
  lastOrderAt?: string;
  lastLoginAt?: string;
}

export function CustomersManager() {
  const [customers, setCustomers] = useState<CustomerCrm[]>([]);
  const [abandoned, setAbandoned] = useState<AbandonedCart[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"patrons" | "abandoned">("patrons");

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [custRes, cartRes] = await Promise.all([
        adminFetch("/api/admin/customers"),
        adminFetch("/api/admin/abandoned-carts"),
      ]);
      if (custRes.ok) {
        const d = await custRes.json();
        setCustomers(Array.isArray(d.customers) ? d.customers : []);
      }
      if (cartRes.ok) {
        const d = await cartRes.json();
        setAbandoned(Array.isArray(d.carts) ? d.carts : []);
      }
    } catch {
      toast.error("Failed to load CRM data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleDeleteCart = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/abandoned-carts/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setAbandoned((prev) => prev.filter((c) => c.id !== id));
        toast.info("Abandoned cart dismissed");
      }
    } catch {
      toast.error("Failed to dismiss cart");
    }
  };

  const handleExportCsv = () => {
    if (!customers.length) {
      toast.info("No patrons to export.");
      return;
    }
    const header = "Name,Mobile,Email,City,State,Orders,Lifetime Spend,DOB,Anniversary\n";
    const rows = customers
      .map(
        (c) =>
          `"${(c.fullName || "").replace(/"/g, '""')}","+91${c.mobileNumber}","${c.email}","${c.city || ""}","${c.state || ""}",${c.paidOrderCount},${c.totalSpent},"${c.dateOfBirth || ""}","${c.anniversary || ""}"`,
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zarika-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${customers.length} customers`);
  };

  const repeatBuyers = customers.filter((c) => c.paidOrderCount > 1).length;
  const filteredCustomers = customers.filter(
    (c) =>
      !query.trim() ||
      c.fullName.toLowerCase().includes(query.toLowerCase()) ||
      c.email.toLowerCase().includes(query.toLowerCase()) ||
      c.mobileNumber.includes(query),
  );

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Registered Patrons</CardDescription>
            <CardTitle className="font-serif text-3xl font-normal">{customers.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Repeat Buyers</CardDescription>
            <CardTitle className="font-serif text-3xl font-normal text-gold">{repeatBuyers}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Abandoned Checkouts</CardDescription>
            <CardTitle className="font-serif text-3xl font-normal text-amber-600">{abandoned.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 font-serif text-xl font-normal">
              {view === "patrons" ? <Users className="size-4 text-gold" /> : <ShoppingCart className="size-4 text-gold" />}
              {view === "patrons" ? "Customer CRM & Royal Patrons" : "Abandoned Cart Recovery"}
            </CardTitle>
            <CardDescription>
              {view === "patrons"
                ? "Verified customers from WhatsApp login and checkout with lifetime spend."
                : "Shoppers who entered checkout contact details without completing payment."}
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={view === "patrons" ? "default" : "outline"}
              onClick={() => setView("patrons")}
            >
              Patrons ({customers.length})
            </Button>
            <Button
              size="sm"
              variant={view === "abandoned" ? "default" : "outline"}
              onClick={() => setView("abandoned")}
            >
              Abandoned ({abandoned.length})
            </Button>
            {view === "patrons" && (
              <Button size="sm" variant="outline" onClick={handleExportCsv}>
                <Download className="size-3.5 mr-1.5" /> CSV
              </Button>
            )}
            <Button size="icon" variant="outline" onClick={fetchAll} disabled={loading}>
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {view === "patrons" ? (
            <>
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Search name, phone, or email..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {loading ? (
                <p className="py-10 text-center text-xs text-muted-foreground">Loading patrons...</p>
              ) : filteredCustomers.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">No registered customers yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-md border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Patron</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>City</TableHead>
                        <TableHead className="text-center">Orders</TableHead>
                        <TableHead className="text-right">Lifetime Spend</TableHead>
                        <TableHead className="text-center">Occasions</TableHead>
                        <TableHead className="text-right">Connect</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCustomers.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-medium">
                            {c.fullName || "Unnamed Patron"}
                            {c.wishlist && c.wishlist.length > 0 && (
                              <span className="ml-2 text-[0.65rem] text-muted-foreground">
                                ♥ {c.wishlist.length}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="font-mono">+91 {c.mobileNumber}</div>
                            <div className="text-muted-foreground">{c.email || "—"}</div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{c.city || "—"}</TableCell>
                          <TableCell className="text-center font-mono text-xs">{c.paidOrderCount}</TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold">
                            {formatPrice(c.totalSpent)}
                          </TableCell>
                          <TableCell className="text-center text-[0.68rem]">
                            {c.dateOfBirth && <Badge variant="outline" className="mr-1 text-[0.6rem]">🎂 {c.dateOfBirth}</Badge>}
                            {c.anniversary && <Badge variant="outline" className="text-[0.6rem]">💍 {c.anniversary}</Badge>}
                            {!c.dateOfBirth && !c.anniversary && "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <a
                              href={`https://wa.me/91${c.mobileNumber}?text=${encodeURIComponent(
                                `Namaste ${c.fullName || ""}! Warm greetings from Zarika Fine Jewelry Jaipur ✨`,
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-sm border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[0.7rem] font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
                            >
                              <MessageCircle className="size-3" /> WhatsApp
                            </a>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </>
          ) : loading ? (
            <p className="py-10 text-center text-xs text-muted-foreground">Loading abandoned carts...</p>
          ) : abandoned.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              No abandoned checkouts right now — great!
            </p>
          ) : (
            <div className="space-y-3">
              {abandoned.map((cart) => {
                const itemList = cart.items.map((i) => `${i.name} (x${i.quantity})`).join(", ");
                const recoveryMsg = `Namaste ${cart.customerName || "there"}! ✨ We noticed you left your hand-finished Zarika piece(s) waiting: ${itemList} (Subtotal: ${formatPrice(cart.subtotal)}). Use code *WELCOME100* for ₹100 off and complete your order here: ${typeof window !== "undefined" ? window.location.origin : ""}/checkout`;
                return (
                  <div
                    key={cart.id}
                    className="rounded-lg border border-border p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold">
                        {cart.customerName || "Guest Shopper"}{" "}
                        <span className="font-mono text-xs font-normal text-muted-foreground">
                          +91 {cart.mobileNumber}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{itemList}</p>
                      <p className="text-xs">
                        <strong className="text-gold">{formatPrice(cart.subtotal)}</strong> • Updated{" "}
                        {new Date(cart.updatedAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`https://wa.me/91${cart.mobileNumber}?text=${encodeURIComponent(recoveryMsg)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-sm bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <MessageCircle className="size-3.5" />
                        Recover on WhatsApp
                      </a>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDeleteCart(cart.id)}
                        aria-label="Dismiss abandoned cart"
                      >
                        <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
