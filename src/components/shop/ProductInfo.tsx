import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, MapPin, Minus, Plus, Ruler, Share2, ShoppingBag, Truck } from "lucide-react";
import { WhatsAppButton } from "@/components/site/WhatsAppButton";
import { WhatsAppIcon } from "@/components/checkout/WhatsAppOtpDialog";
import { ProductBadge } from "./ProductBadge";
import { Stars } from "@/components/site/Stars";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStore } from "@/context/store-context";
import type { Product } from "@/data/types";
import { discountPercent, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ProductInfo({ product }: { product: Product }) {
  const { isWishlisted, toggleWishlist, addToCart } = useStore();
  const navigate = useNavigate();
  const [color, setColor] = useState(product.colors[0]?.name ?? "Gold");
  const [quantity, setQuantity] = useState(1);
  const [shared, setShared] = useState(false);
  const [pincode, setPincode] = useState("");
  const [etaResult, setEtaResult] = useState<{ ok: boolean; text: string } | null>(null);

  const checkDeliveryEta = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.replace(/\D/g, "");
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setEtaResult({ ok: false, text: "Please enter a valid 6-digit Indian pincode." });
      return;
    }
    let windowText = "4–6 business days";
    let zone = "Standard Insured Air";
    if (cleaned.startsWith("302")) {
      windowText = "1–2 business days";
      zone = "Jaipur Atelier Express";
    } else if (/^3[0-4]/.test(cleaned)) {
      windowText = "2–3 business days";
      zone = "Rajasthan Priority";
    } else if (/^(11|12|20|38|40|41|50|56|60|70)/.test(cleaned)) {
      windowText = "3–4 business days";
      zone = "Metro Priority Air";
    }
    setEtaResult({
      ok: true,
      text: `Estimated delivery in ${windowText} (${zone}). Dispatched from Jaipur within 24–48 hrs.`,
    });
  };

  const lowStock =
    product.inStock &&
    typeof product.stockQuantity === "number" &&
    product.stockQuantity > 0 &&
    product.stockQuantity <= 5;
  const maxQty =
    typeof product.stockQuantity === "number" && product.stockQuantity > 0
      ? Math.min(10, product.stockQuantity)
      : 10;

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        window.setTimeout(() => setShared(false), 2000);
      }
    } catch {
      /* dismissed */
    }
  };

  const shareOnWhatsApp = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const price = product.salePrice ? formatPrice(product.salePrice) : formatPrice(product.price);
    const text = `Look at this stunning piece from Zarika Fine Jewelry!\n\n✨ *${product.name}* (${price})\n${url}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <p className="eyebrow">{product.collection}</p>
        {product.salePrice ? (
          <ProductBadge tone="sale">
            {`${discountPercent(product.price, product.salePrice)}% off`}
          </ProductBadge>
        ) : null}
        {product.bestSeller ? <ProductBadge tone="best">Bestseller</ProductBadge> : null}
      </div>

      <h1 className="display-xl text-3xl sm:text-4xl lg:text-[2.75rem]">{product.name}</h1>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <Stars rating={product.rating} />
          {product.rating.toFixed(1)} · {product.reviewCount} reviews
        </span>
        <span>SKU {product.sku}</span>
      </div>

      <div className="flex items-baseline gap-3">
        <span className="font-serif text-3xl">
          {formatPrice(product.salePrice ?? product.price)}
        </span>
        {product.salePrice ? (
          <>
            <span className="text-base text-muted-foreground line-through">
              {formatPrice(product.price)}
            </span>
            <span className="text-xs tracking-[0.16em] uppercase text-gold">
              Save {formatPrice(product.price - product.salePrice)}
            </span>
          </>
        ) : null}
      </div>

      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
        {product.longDescription}
      </p>

      <div className="border-t border-border pt-6">
        <p className="eyebrow mb-3">Finish — {color}</p>
        <div className="flex flex-wrap gap-2">
          {product.colors.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setColor(c.name)}
              aria-pressed={color === c.name}
              className={cn(
                "flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs transition-colors",
                color === c.name
                  ? "border-gold text-foreground"
                  : "border-border text-muted-foreground hover:border-gold/50",
              )}
            >
              <span
                aria-hidden
                className="size-3.5 rounded-full ring-1 ring-border"
                style={{ backgroundColor: c.hex }}
              />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <div>
          <p className="eyebrow mb-3">Quantity</p>
          <div className="flex items-center border border-border">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex size-10 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <Minus aria-hidden className="size-3.5" strokeWidth={1.5} />
            </button>
            <span aria-live="polite" className="w-10 text-center text-sm">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              className="flex size-10 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <Plus aria-hidden className="size-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <div>
          <p className="eyebrow mb-3">Availability</p>
          <p
            className={cn(
              "flex items-center gap-2 text-sm",
              product.inStock ? "text-foreground" : "text-muted-foreground",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "size-1.5 rounded-full",
                product.inStock ? "bg-whatsapp" : "bg-muted-foreground",
              )}
            />
            {product.inStock
              ? lowStock
                ? `Only ${product.stockQuantity} left in atelier`
                : "In stock — ready to dispatch"
              : "Currently out of stock"}
          </p>
        </div>
      </div>

      {/* Size Guide Trigger */}
      <Dialog>
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-muted-foreground underline underline-offset-4 transition-colors hover:text-gold"
          >
            <Ruler className="size-3.5" />
            <span>Size & Fit Guide</span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-normal">Jewelry Size Guide</DialogTitle>
            <DialogDescription>
              Reference measurements for Zarika rings, bangles, and necklaces.
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue={product.category === "bangles" ? "bangles" : product.category === "rings" ? "rings" : "necklaces"}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="rings">Rings</TabsTrigger>
              <TabsTrigger value="bangles">Bangles</TabsTrigger>
              <TabsTrigger value="necklaces">Necklaces</TabsTrigger>
            </TabsList>
            <TabsContent value="rings" className="pt-3 text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2">India Size</th>
                    <th className="py-2">US Size</th>
                    <th className="py-2">Inner Diameter</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  <tr><td className="py-2">10</td><td>5.5</td><td>15.9 mm</td></tr>
                  <tr><td className="py-2">12</td><td>6</td><td>16.5 mm</td></tr>
                  <tr><td className="py-2">14</td><td>7</td><td>17.3 mm</td></tr>
                  <tr><td className="py-2">16</td><td>7.5</td><td>17.8 mm</td></tr>
                  <tr><td className="py-2">18</td><td>8.5</td><td>18.5 mm</td></tr>
                </tbody>
              </table>
            </TabsContent>
            <TabsContent value="bangles" className="pt-3 text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground uppercase">
                    <th className="py-2">Size</th>
                    <th className="py-2">Inner Diameter</th>
                    <th className="py-2">Circumference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  <tr><td className="py-2">2-2 (XS)</td><td>54.0 mm</td><td>17.0 cm</td></tr>
                  <tr><td className="py-2">2-4 (S/M)</td><td>57.2 mm</td><td>18.0 cm</td></tr>
                  <tr><td className="py-2">2-6 (M/L)</td><td>60.3 mm</td><td>19.0 cm</td></tr>
                  <tr><td className="py-2">2-8 (XL)</td><td>63.5 mm</td><td>20.0 cm</td></tr>
                </tbody>
              </table>
            </TabsContent>
            <TabsContent value="necklaces" className="pt-3 text-xs space-y-2 text-muted-foreground">
              <p><strong className="text-foreground">Choker (14–16"):</strong> Sits gracefully at the base of the neck (adjustable dori included).</p>
              <p><strong className="text-foreground">Princess (17–19"):</strong> Falls cleanly along the collarbone — ideal for V-necks and sarees.</p>
              <p><strong className="text-foreground">Rani Haar (22–28"):</strong> Layered bridal drop sitting over the bust for lehenga pairings.</p>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <div className="flex flex-col gap-3">
        {/* Primary Checkout Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Button
            variant="gold"
            size="brand"
            disabled={!product.inStock}
            onClick={() => addToCart(product, color, quantity)}
            className="w-full flex items-center justify-center gap-2 text-xs uppercase tracking-widest font-semibold"
          >
            <ShoppingBag className="size-4" strokeWidth={1.5} />
            <span>{product.inStock ? "Add to Bag" : "Out of Stock"}</span>
          </Button>

          <Button
            variant="default"
            size="brand"
            disabled={!product.inStock}
            onClick={() => {
              addToCart(product, color, quantity);
              navigate({ to: "/checkout" });
            }}
            className="w-full text-xs uppercase tracking-widest font-semibold bg-ink text-ink-foreground hover:bg-gold hover:text-white transition-colors"
          >
            <span>Instant Checkout</span>
          </Button>
        </div>

        {/* Secondary Actions: Wishlist, Share & WhatsApp Advice */}
        <div className="flex items-center gap-3">
          <Button
            variant="line"
            size="brand"
            className="flex-1 text-xs uppercase tracking-wider"
            aria-pressed={isWishlisted(product.id)}
            onClick={() => toggleWishlist(product)}
          >
            {isWishlisted(product.id) ? "Saved to wishlist" : "Add to wishlist"}
          </Button>
          <Button
            variant="line"
            size="brand"
            onClick={shareOnWhatsApp}
            aria-label="Share on WhatsApp"
            title="Share with friends on WhatsApp"
            className="hover:border-emerald-500/50 hover:text-[#25D366] transition-colors"
          >
            <WhatsAppIcon className="size-4 fill-current" />
          </Button>
          <Button variant="line" size="brand" onClick={share} aria-label="Share this product" title="Copy link / share">
            {shared ? <Check aria-hidden /> : <Share2 aria-hidden strokeWidth={1.5} />}
          </Button>
        </div>

        {/* WhatsApp Styling Consultation */}
        <WhatsAppButton
          product={product}
          color={color}
          quantity={quantity}
          size="brandSm"
          className="w-full bg-muted/40 hover:bg-whatsapp/10 hover:text-whatsapp text-muted-foreground border border-border/80 text-[0.7rem] uppercase tracking-wider"
        />
      </div>

      {/* Delivery Pincode ETA Checker */}
      <div className="border-t border-border pt-6 space-y-3">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Truck aria-hidden className="size-4 text-gold" strokeWidth={1.25} />
          Free insured shipping on orders above {formatPrice(2500)} · dispatched in 24–48 hours
        </p>
        <form onSubmit={checkDeliveryEta} className="flex gap-2 max-w-xs">
          <div className="relative flex-1">
            <MapPin className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => {
                setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
                setEtaResult(null);
              }}
              placeholder="Enter 6-digit pincode"
              className="h-9 pl-8 text-xs font-mono"
            />
          </div>
          <Button type="submit" variant="outline" size="sm" className="h-9 text-xs uppercase tracking-wider">
            Check
          </Button>
        </form>
        {etaResult && (
          <p
            className={cn(
              "text-xs",
              etaResult.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive",
            )}
          >
            {etaResult.text}
          </p>
        )}
      </div>
    </div>
  );
}
