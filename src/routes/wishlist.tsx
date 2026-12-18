import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, HeartOff, Plus } from "lucide-react";
import { useState } from "react";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EmptyState } from "@/components/site/EmptyState";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/checkout/WhatsAppOtpDialog";
import { useStore } from "@/context/store-context";
import { useCustomer } from "@/context/customer-context";
import { toast } from "sonner";

interface WishlistSearch {
  items?: string;
}

export const Route = createFileRoute("/wishlist")({
  validateSearch: (search: Record<string, unknown>): WishlistSearch => ({
    items: typeof search["items"] === "string" ? search["items"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your Wishlist — Zarika" },
      {
        name: "description",
        content: "The Zarika pieces you've saved, synced to your account and shareable for gifting.",
      },
      { property: "og:title", content: "Your Wishlist — Zarika" },
      { property: "og:description", content: "Saved jewelry pieces, ready when you are." },
    ],
  }),
  component: WishlistPage,
});

function WishlistPage() {
  const { items } = Route.useSearch();
  const { wishlist, clearWishlist, setWishlistIds, products } = useStore();
  const { isLoggedIn } = useCustomer();
  const [copied, setCopied] = useState(false);

  const sharedIds = items
    ? Array.from(
        new Set(
          items
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      )
    : [];
  const isSharedView = sharedIds.length > 0;

  const activeIds = isSharedView ? sharedIds : wishlist;
  const saved = products.filter((p) => activeIds.includes(p.id) || activeIds.includes(p.slug));

  const getShareUrl = () => {
    if (typeof window === "undefined") return "";
    const idsParam = encodeURIComponent(wishlist.join(","));
    return `${window.location.origin}/wishlist?items=${idsParam}`;
  };

  const handleCopyShareLink = async () => {
    const url = getShareUrl();
    if (!url || !wishlist.length) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Shareable wishlist link copied!");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy link.");
    }
  };

  const handleShareWhatsApp = () => {
    const url = getShareUrl();
    if (!url || !wishlist.length) return;
    const text = `Here is my Zarika Fine Jewelry wishlist ✨ (${wishlist.length} piece${wishlist.length === 1 ? "" : "s"}):\n${url}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleSaveSharedAll = () => {
    const merged = Array.from(new Set([...wishlist, ...saved.map((p) => p.id)]));
    setWishlistIds(merged);
    toast.success(`Added ${saved.length} shared piece${saved.length === 1 ? "" : "s"} to your wishlist!`);
  };

  return (
    <div className="mx-auto max-w-[90rem] px-5 py-10 sm:px-8 sm:py-14">
      <Breadcrumbs items={[{ label: isSharedView ? "Shared Wishlist" : "Wishlist" }]} />
      <header className="mt-8 mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="eyebrow">{isSharedView ? "Curated Gift List" : "Saved For Later"}</p>
          <h1 className="display-xl mt-5 text-3xl text-balance sm:text-4xl lg:text-5xl">
            {isSharedView ? "Shared Wishlist" : "Your Wishlist"}
          </h1>
          <p className="mt-5 text-sm text-muted-foreground">
            {isSharedView ? (
              `${saved.length} piece${saved.length === 1 ? "" : "s"} shared with you.`
            ) : wishlist.length ? (
              <>
                {wishlist.length} piece{wishlist.length === 1 ? "" : "s"} saved
                {isLoggedIn ? " and synced to your Zarika account." : " on this device. "}
                {!isLoggedIn && (
                  <Link to="/login" search={{ redirect: "/wishlist" }} className="underline text-gold">
                    Sign in to sync across devices
                  </Link>
                )}
              </>
            ) : (
              "Nothing saved yet."
            )}
          </p>
        </div>

        {isSharedView && saved.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="gold" size="brandSm" onClick={handleSaveSharedAll}>
              <Plus className="size-3.5 mr-1.5" />
              Save All to My Wishlist
            </Button>
            <Button asChild variant="line" size="brandSm">
              <Link to="/wishlist">View My Wishlist</Link>
            </Button>
          </div>
        ) : wishlist.length ? (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="line" size="brandSm" onClick={handleCopyShareLink}>
              {copied ? <Check className="size-3.5 mr-1.5" /> : <Copy className="size-3.5 mr-1.5" />}
              {copied ? "Copied Link" : "Share Link"}
            </Button>
            <Button variant="line" size="brandSm" onClick={handleShareWhatsApp}>
              <WhatsAppIcon className="size-3.5 mr-1.5 fill-[#25D366]" />
              Share on WhatsApp
            </Button>
            <Button variant="quiet" size="brandSm" onClick={clearWishlist}>
              Clear all
            </Button>
          </div>
        ) : null}
      </header>

      {saved.length ? (
        <ProductGrid products={saved} />
      ) : (
        <EmptyState
          icon={HeartOff}
          title={isSharedView ? "No matching pieces found" : "Your wishlist is empty"}
          description="Tap the heart on any piece to keep it here while you decide."
          action={
            <Button asChild variant="ink" size="brand">
              <Link to="/shop">Browse the collection</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
