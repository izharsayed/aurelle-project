import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Loader2, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Stars } from "@/components/site/Stars";
import { useCustomer } from "@/context/customer-context";
import { compressImage } from "@/lib/image-compressor";
import type { Product, ProductReview } from "@/data/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ReviewsApiResponse {
  reviews: ProductReview[];
  averageRating: number;
  totalCount: number;
  breakdown: Record<number, number>;
}

export function ProductReviewsSection({ product }: { product: Product }) {
  const { customer, token } = useCustomer();
  const [data, setData] = useState<ReviewsApiResponse>({
    reviews: [],
    averageRating: 0,
    totalCount: 0,
    breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [reviewerName, setReviewerName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (customer?.fullName && !reviewerName) {
      setReviewerName(customer.fullName);
    }
  }, [customer, reviewerName]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json && Array.isArray(json.reviews)) {
          setData(json);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [product.id]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 3 - photos.length;
    if (remaining <= 0) {
      toast.info("Maximum 3 photos per review.");
      return;
    }

    for (const file of files.slice(0, remaining)) {
      try {
        const compressed = await compressImage(file, {
          maxWidth: 800,
          maxHeight: 800,
          quality: 0.78,
        });
        setPhotos((prev) => [...prev.slice(0, 2), compressed.dataUrl]);
      } catch {
        toast.error(`Could not process ${file.name}`);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers,
        body: JSON.stringify({
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          reviewerName: reviewerName.trim(),
          rating,
          title: title.trim(),
          body: body.trim(),
          photos,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(json.message);
        setTitle("");
        setBody("");
        setPhotos([]);
        setRating(5);
        setFormOpen(false);
      } else {
        toast.error(json.message || json.error || "Unable to submit review.");
      }
    } catch {
      toast.error("Network error submitting review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="reviews-heading" className="mt-20 max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
        <div>
          <p className="eyebrow mb-2">Patron Impressions</p>
          <h2 id="reviews-heading" className="display-xl text-2xl sm:text-3xl">
            Customer Reviews
          </h2>
          {data.totalCount > 0 ? (
            <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
              <Stars rating={data.averageRating} />
              <span className="font-medium text-foreground">{data.averageRating.toFixed(1)}</span>
              <span>based on {data.totalCount} verified review{data.totalCount === 1 ? "" : "s"}</span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Share how this piece completed your look.
            </p>
          )}
        </div>

        <Button
          type="button"
          variant={formOpen ? "line" : "ink"}
          size="brandSm"
          onClick={() => setFormOpen((v) => !v)}
        >
          {formOpen ? "Close Form" : "Write a Review"}
        </Button>
      </div>

      {/* Rating Breakdown Bars */}
      {data.totalCount > 0 && (
        <div className="mt-6 grid gap-2 max-w-sm">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = data.breakdown[star] || 0;
            const pct = data.totalCount ? Math.round((count / data.totalCount) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-10 text-muted-foreground">{star} star</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-8 text-right font-mono text-muted-foreground">{count}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Submit Review Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-8 rounded-md border border-border bg-card p-6 space-y-4 shadow-xs"
        >
          <div className="space-y-1.5">
            <Label className="text-xs uppercase tracking-wider">Your Rating *</Label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5`}
                  className="cursor-pointer p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={cn(
                      "size-6",
                      value <= rating ? "fill-gold text-gold" : "text-muted-foreground/40",
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rev-name" className="text-xs uppercase tracking-wider">
                Your Name *
              </Label>
              <Input
                id="rev-name"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="e.g. Meera Kapoor"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-title" className="text-xs uppercase tracking-wider">
                Review Headline *
              </Label>
              <Input
                id="rev-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Stunning finish & royal sparkle"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rev-body" className="text-xs uppercase tracking-wider">
              Your Review *
            </Label>
            <Textarea
              id="rev-body"
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Tell others about the craftsmanship, comfort, and packaging..."
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider">Add Photos (Optional, max 3)</Label>
            <div className="flex flex-wrap items-center gap-3">
              {photos.map((src, i) => (
                <div key={i} className="relative size-16 overflow-hidden rounded-sm border border-border">
                  <img src={src} alt={`Review upload ${i + 1}`} className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-0.5 right-0.5 rounded-full bg-black/70 p-0.5 text-white cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
              {photos.length < 3 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex size-16 cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed border-border text-muted-foreground transition-colors hover:border-gold hover:text-gold"
                >
                  <Camera className="size-4" />
                  <span className="mt-1 text-[0.6rem] uppercase">Photo</span>
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </div>
            {customer?.phoneVerified && (
              <p className="text-[0.7rem] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="size-3" />
                Signed in — Verified Buyer badge will be added automatically if you purchased this piece.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="quiet" size="sm" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="gold" size="brandSm" disabled={submitting}>
              {submitting ? <Loader2 className="size-4 animate-spin mr-1.5" /> : null}
              Submit Review
            </Button>
          </div>
        </form>
      )}

      {/* Review List */}
      <div className="mt-8 divide-y divide-border">
        {loading ? (
          <p className="py-8 text-sm text-muted-foreground">Loading reviews...</p>
        ) : data.reviews.length === 0 ? (
          <p className="py-8 text-sm text-muted-foreground">
            No customer reviews published yet for this piece. Be the first to share your experience!
          </p>
        ) : (
          data.reviews.map((review) => (
            <article key={review.id} className="py-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand font-serif text-sm"
                  >
                    {review.initials}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{review.reviewerName}</p>
                      {review.verifiedBuyer && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="size-2.5" />
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <p className="text-[0.7rem] tracking-[0.12em] uppercase text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                <Stars rating={review.rating} />
              </div>

              <h3 className="mt-4 font-serif text-lg">{review.title}</h3>
              <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">
                {review.body}
              </p>

              {review.photos && review.photos.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {review.photos.map((photo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxUrl(photo)}
                      className="size-20 cursor-pointer overflow-hidden rounded-sm border border-border transition-opacity hover:opacity-85"
                    >
                      <img src={photo} alt={`Customer photo ${idx + 1}`} className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* Photo Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
            aria-label="Close image"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Customer review photo"
            className="max-h-[85vh] max-w-[90vw] rounded-md object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
