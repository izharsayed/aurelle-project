import { categories } from "@/data/categories";
import { handleGetCatalogProducts } from "./api/catalog-api";
import type { Product } from "@/data/types";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function handleSeoRoutes(request: Request, env?: any): Promise<Response | null> {
  const url = new URL(request.url);
  const { pathname, origin } = url;

  if (pathname === "/robots.txt" && request.method === "GET") {
    const body = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /api/",
      "Disallow: /checkout",
      "Disallow: /account",
      "Disallow: /login",
      "",
      `Sitemap: ${origin}/sitemap.xml`,
      "",
    ].join("\n");
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (pathname === "/sitemap.xml" && request.method === "GET") {
    const nowDate = new Date().toISOString().slice(0, 10);
    const staticPaths = [
      { path: "/", priority: "1.0", changefreq: "daily" },
      { path: "/shop", priority: "0.9", changefreq: "daily" },
      { path: "/collections", priority: "0.8", changefreq: "weekly" },
      { path: "/new-arrivals", priority: "0.8", changefreq: "daily" },
      { path: "/about", priority: "0.6", changefreq: "monthly" },
      { path: "/contact", priority: "0.6", changefreq: "monthly" },
      { path: "/faq", priority: "0.6", changefreq: "monthly" },
    ];

    let catalogProducts: Product[] = [];
    try {
      const res = await handleGetCatalogProducts(env);
      if (Array.isArray(res.body.products)) {
        catalogProducts = res.body.products as Product[];
      }
    } catch {
      /* fallback empty */
    }

    const entries: string[] = [];

    for (const s of staticPaths) {
      entries.push(
        `  <url><loc>${escapeXml(`${origin}${s.path}`)}</loc><lastmod>${nowDate}</lastmod><changefreq>${s.changefreq}</changefreq><priority>${s.priority}</priority></url>`,
      );
    }

    for (const c of categories) {
      entries.push(
        `  <url><loc>${escapeXml(`${origin}/category/${c.slug}`)}</loc><lastmod>${nowDate}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      );
    }

    for (const p of catalogProducts) {
      if (!p.slug) continue;
      entries.push(
        `  <url><loc>${escapeXml(`${origin}/product/${p.slug}`)}</loc><lastmod>${nowDate}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
      );
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return null;
}
