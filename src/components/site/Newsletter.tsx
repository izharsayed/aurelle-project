import { useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Reveal } from "./Reveal";
import { toast } from "sonner";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [voucherCode, setVoucherCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "footer_form" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage(data.message || "Thank you — you're on the list.");
        setVoucherCode(data.voucherCode || null);
        setEmail("");
        toast.success(data.alreadySubscribed ? "Already subscribed!" : "Welcome to Zarika!");
      } else {
        setError(data.message || data.error || "Unable to subscribe right now.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!voucherCode) return;
    try {
      await navigator.clipboard.writeText(voucherCode);
      setCopied(true);
      toast.success(`Copied "${voucherCode}"`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <section aria-labelledby="newsletter-title" className="bg-ink text-ink-foreground">
      <div className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8 sm:py-28">
        <Reveal>
          <p className="eyebrow text-gold-light">Newsletter</p>
          <h2 id="newsletter-title" className="display-xl mt-5 text-3xl text-balance sm:text-4xl">
            Stay In The Loop
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-foreground/70">
            Be the first to discover new Jaipur collections, private launches, and receive ₹100 off your first order.
          </p>

          <form
            className="mx-auto mt-10 flex max-w-md flex-col gap-3 sm:flex-row"
            onSubmit={handleSubmit}
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <Input
              id="newsletter-email"
              type="email"
              required
              disabled={submitting}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="your@email.com"
              className="h-12 rounded-none border-ink-foreground/25 bg-transparent text-ink-foreground placeholder:text-ink-foreground/40"
            />
            <Button type="submit" variant="gold" size="brand" disabled={submitting} className="sm:w-auto">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : "Subscribe"}
            </Button>
          </form>

          <div
            aria-live="polite"
            className="mt-5 flex min-h-6 flex-col items-center justify-center gap-2 text-xs"
          >
            {error ? <p className="text-red-300">{error}</p> : null}
            {message ? (
              <div className="flex flex-col items-center gap-2 text-gold-light">
                <p className="flex items-center gap-2">
                  <Check aria-hidden className="size-3.5 shrink-0" />
                  <span>{message}</span>
                </p>
                {voucherCode ? (
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-gold/40 bg-gold/10 px-3 py-1.5 font-mono text-xs font-semibold tracking-widest text-gold-light transition-colors hover:bg-gold/20"
                  >
                    <span>{voucherCode}</span>
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
