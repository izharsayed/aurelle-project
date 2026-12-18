import { useEffect, useState } from "react";
import { Download, Mail, RefreshCw, Search, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adminFetch } from "@/lib/admin-auth";
import { toast } from "sonner";

interface Subscriber {
  id: string;
  email: string;
  source: string;
  voucherCode: string;
  subscribedAt: string;
}

export function NewsletterManager() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  const fetchSubscribers = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/newsletter");
      if (res.ok) {
        const data = await res.json();
        setSubscribers(Array.isArray(data.subscribers) ? data.subscribers : []);
      }
    } catch {
      toast.error("Failed to load newsletter subscribers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const handleDelete = async (id: string, email: string) => {
    try {
      const res = await adminFetch(`/api/admin/newsletter/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSubscribers((prev) => prev.filter((s) => s.id !== id));
        toast.info(`Removed ${email}`);
      }
    } catch {
      toast.error("Failed to remove subscriber.");
    }
  };

  const handleExportCsv = () => {
    if (subscribers.length === 0) {
      toast.info("No subscribers to export.");
      return;
    }
    const header = "Email,Source,Voucher,Subscribed At\n";
    const rows = subscribers
      .map((s) => `"${s.email.replace(/"/g, '""')}","${s.source}","${s.voucherCode}","${s.subscribedAt}"`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zarika-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${subscribers.length} subscribers to CSV`);
  };

  const filtered = subscribers.filter(
    (s) => !query.trim() || s.email.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 font-serif text-xl font-normal">
            <Mail className="size-4 text-gold" />
            Newsletter Subscribers ({subscribers.length})
          </CardTitle>
          <CardDescription>
            Storefront signups synced to Cloud Firestore with welcome voucher tracking.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchSubscribers} disabled={loading}>
            <RefreshCw className={`size-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="size-3.5 mr-1.5" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search subscriber email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-muted-foreground">Loading subscribers...</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground">
            No newsletter subscribers yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Welcome Code</TableHead>
                  <TableHead>Subscribed</TableHead>
                  <TableHead className="w-16 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.email}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{s.source}</TableCell>
                    <TableCell>
                      <span className="rounded-sm bg-gold/10 px-2 py-0.5 font-mono text-xs text-gold">
                        {s.voucherCode}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(s.subscribedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(s.id, s.email)}
                        aria-label={`Delete ${s.email}`}
                      >
                        <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
