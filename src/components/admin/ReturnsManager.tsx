import { useEffect, useState } from "react";
import { Check, MessageCircle, RefreshCw, RotateCcw, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { adminFetch } from "@/lib/admin-auth";
import type { ReturnRequest, ReturnRequestStatus } from "@/data/types";
import { toast } from "sonner";

export function ReturnsManager() {
  const [requests, setRequests] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReturns = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/returns");
      if (res.ok) {
        const data = await res.json();
        setRequests(Array.isArray(data.requests) ? data.requests : []);
      }
    } catch {
      toast.error("Failed to load return requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const handleUpdate = async (id: string, status: ReturnRequestStatus) => {
    try {
      const res = await adminFetch(`/api/admin/returns/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        toast.success(`Request marked ${status}`);
      }
    } catch {
      toast.error("Failed to update return request.");
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 font-serif text-xl font-normal">
            <RotateCcw className="size-4 text-gold" />
            Returns & Exchange Requests ({requests.length})
          </CardTitle>
          <CardDescription>
            Review customer return and exchange submissions from the /account portal.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={fetchReturns} disabled={loading}>
          <RefreshCw className={`size-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <p className="py-10 text-center text-xs text-muted-foreground">Loading requests...</p>
        ) : requests.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">
            No return or exchange requests yet.
          </p>
        ) : (
          requests.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-border p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{r.orderId}</span>
                  <Badge variant="outline" className="text-[0.62rem]">
                    {r.type}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={
                      r.status === "APPROVED" || r.status === "COMPLETED"
                        ? "border-emerald-500/40 text-emerald-600 text-[0.62rem]"
                        : r.status === "REJECTED"
                          ? "border-destructive/40 text-destructive text-[0.62rem]"
                          : "border-amber-500/40 text-amber-600 text-[0.62rem]"
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {r.customerName} • +91 {r.customerMobile} • {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </p>
                <p className="text-xs">
                  <strong>Reason:</strong> {r.reason}
                </p>
                {r.notes && <p className="text-xs text-muted-foreground italic">"{r.notes}"</p>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <a
                  href={`https://wa.me/91${r.customerMobile}?text=${encodeURIComponent(
                    `Namaste ${r.customerName}, regarding your ${r.type.toLowerCase()} request for order ${r.orderId}...`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-sm border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
                >
                  <MessageCircle className="size-3.5" /> Message
                </a>
                {r.status === "PENDING" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => handleUpdate(r.id, "APPROVED")}>
                      <Check className="size-3.5 mr-1" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleUpdate(r.id, "REJECTED")}>
                      <X className="size-3.5 mr-1" /> Reject
                    </Button>
                  </>
                )}
                {r.status === "APPROVED" && (
                  <Button size="sm" variant="outline" onClick={() => handleUpdate(r.id, "COMPLETED")}>
                    Complete
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
