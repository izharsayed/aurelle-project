import { useEffect, useState } from "react";
import { Check, CheckCircle2, RefreshCw, Star, Trash2, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { adminFetch } from "@/lib/admin-auth";
import type { ProductReview, ReviewStatus } from "@/data/types";
import { toast } from "sonner";

export function ReviewsManager() {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | ReviewStatus>("all");

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/reviews");
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      }
    } catch {
      toast.error("Failed to load customer reviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleSetStatus = async (id: string, status: ReviewStatus) => {
    try {
      const res = await adminFetch(`/api/admin/reviews/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
        toast.success(`Review marked ${status}`);
      }
    } catch {
      toast.error("Failed to update review status.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        toast.info("Review deleted");
      }
    } catch {
      toast.error("Failed to delete review.");
    }
  };

  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const filtered = filter === "all" ? reviews : reviews.filter((r) => r.status === filter);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 font-serif text-xl font-normal">
            <Star className="size-4 text-gold" />
            Customer Reviews Moderation ({reviews.length})
            {pendingCount > 0 && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-600 text-[0.65rem]">
                {pendingCount} pending
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Approve authentic customer stories and heirloom photo reviews before they appear on product pages.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((key) => (
            <Button
              key={key}
              variant={filter === key ? "default" : "outline"}
              size="sm"
              className="capitalize text-xs"
              onClick={() => setFilter(key)}
            >
              {key}
            </Button>
          ))}
          <Button variant="outline" size="icon" onClick={fetchReviews} disabled={loading}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <p className="py-10 text-center text-xs text-muted-foreground">Loading reviews...</p>
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">No reviews in this queue.</p>
        ) : (
          filtered.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">{r.reviewerName}</span>
                  {r.verifiedBuyer && (
                    <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 text-[0.62rem] gap-1">
                      <CheckCircle2 className="size-2.5" /> Verified Buyer
                    </Badge>
                  )}
                  <Badge
                    variant="outline"
                    className={
                      r.status === "approved"
                        ? "border-emerald-500/40 text-emerald-600 text-[0.62rem]"
                        : r.status === "rejected"
                          ? "border-destructive/40 text-destructive text-[0.62rem]"
                          : "border-amber-500/40 text-amber-600 text-[0.62rem]"
                    }
                  >
                    {r.status}
                  </Badge>
                  <span className="text-xs text-gold font-mono">{"★".repeat(r.rating)}</span>
                </div>
                <p className="text-[0.72rem] text-muted-foreground">
                  Product: <strong className="text-foreground">{r.productName}</strong> •{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </p>
                <p className="text-sm font-medium">{r.title}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{r.body}</p>
                {r.photos && r.photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {r.photos.map((src, i) => (
                      <img
                        key={i}
                        src={src}
                        alt="Review photo"
                        className="size-14 rounded-sm border border-border object-cover"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {r.status !== "approved" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                    onClick={() => handleSetStatus(r.id, "approved")}
                  >
                    <Check className="size-3.5 mr-1" /> Approve
                  </Button>
                )}
                {r.status !== "rejected" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSetStatus(r.id, "rejected")}
                  >
                    <X className="size-3.5 mr-1" /> Reject
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDelete(r.id)}
                  aria-label="Delete review"
                >
                  <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
