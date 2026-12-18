# Zarika Fine Jewelry — Project Memory & Agent Context

This document serves as the complete, chronological memory and technical reference of everything designed, built, customized, and configured in this project. Any AI agent reading this file will have full context to continue work without losing progress.

---

## 1. Project Overview & Brand Identity

- **Brand Name**: **Zarika Fine Jewelry** (formerly "Velora" / "Aurelle", completely rebranded across all code, metadata, routes, copy, and packages).
- **Domain & Category**: Luxury artificial jewelry storefront and catalog (Jaipur craftsmanship aesthetic, 18K anti-tarnish gold plating, hypoallergenic pieces).
- **GitHub Repository**: [https://github.com/izharsayed/aurelle-project.git](https://github.com/izharsayed/aurelle-project.git) (branch: `main`).
- **Local Dev Server**: Runs on `http://localhost:8080` via Vite (`npm run dev`).
- **Production Build**: `npm run build` (outputs to `.output/` with Nitro SSR server + static client assets).

---

## 2. Technology Stack & Frameworks

- **Framework**: [TanStack Start](https://tanstack.com/start) with Nitro SSR runtime.
- **Routing**: `@tanstack/react-router` (file-based routing in `src/routes/`).
- **React & Language**: React 19, TypeScript 5.8, Node `>=22.12.0` (enforced via `.nvmrc` and `.node-version`).
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) with custom OKLCH tokens in `src/styles.css`.
  - **Fonts**: _Cormorant Garamond_ (editorial serif headings) and _Jost_ (clean sans-serif body & uppercase tracking).
  - **Color Palette**: Luxury ivory canvas (`--background`), deep ink charcoal (`--foreground`), slate muted text (`--muted-foreground`), and rich warm gold accents (`--gold` / `--accent`).
- **UI Primitives & Animation**: Radix UI primitives, Lucide React icons, Sonner toast notifications, Motion (`motion/react`).
- **State Management**: React Context (`StoreProvider`) with `localStorage` persistence in `src/context/store-context.tsx`.

---

## 3. Work Completed & Key Implementations

### A. Complete Rebranding to "Zarika Fine Jewelry"

- Replaced all traces of legacy names across:
  - Header, footer, logo (`Logo.tsx`), mobile menu, admin portal, page metadata (`__root.tsx`, `index.tsx`, `about.tsx`, `contact.tsx`, `shop.tsx`, etc.).
  - Email updated to `concierge@zarikajewelry.com`.
  - Collections updated to "Zarika Signature".
  - `package.json` name updated to `zarika-fine-jewelry`.

### B. Custom Luxury Favicon & Lovable De-branding

- Removed all Lovable traces and default heart favicons.
- **`public/favicon.svg`**: Precision-crafted vector golden gemstone medallion with 18K metallic gradients and dark contrast ring.
- **`public/favicon.ico`**: Binary 32x32 golden diamond icon for legacy browsers and desktop bookmarks.
- Integrated into `src/routes/__root.tsx` `<head>` (`favicon.svg`, `favicon.ico`, and `apple-touch-icon`).

### C. Haute Joaillerie Navigation Bar (`Header.tsx`)

- **Centered Logo 3-Column Architecture**:
  - **Left**: Primary navigation links (_Shop, Collections, New Arrivals, Our Story_) with active gold underline indicators.
  - **Center**: Perfectly centered **ZARIKA** brand logo.
  - **Right**: Search trigger, Wishlist link with live gold count badge, Theme Toggle, and WhatsApp Concierge hotline pill.
- **Category Mega-Dropdown (`CategoryDropdown.tsx`)**:
  - Hovering over "Shop" reveals an editorial glassmorphic panel with direct links to all jewelry categories (_Earrings, Necklaces, Bracelets, Bangles, Rings, Sets_), signature collections, and a _Heirloom Bridal Suite_ spotlight card.
- **Top Announcement Bar**: Luxury dark ribbon with gold divider dots: _"Complimentary shipping on orders above ₹2,500 • WhatsApp Concierge Available"_.

### D. Morphing Hamburger & Luxury Mobile Menu (`MobileMenu.tsx`, `AnimatedHamburger.tsx`)

- **Animated Hamburger**: Staggered 3-line hairline geometry (20px, 16px, 14px) with smooth spring micro-animation that morphs into a gold symmetric 'X' when clicked.
- **Mobile Menu Drawer**:
  - Gem medallion header with dark/light theme switch.
  - Interactive collapsible _"Shop All Pieces"_ accordion with a 2-column category chip grid.
  - Curated navigation links with live wishlist heart counter and a "NEW" gold badge on New Arrivals.
  - Luxury WhatsApp concierge consultation box and occasion pills (_Wedding, Festive, Party, Everyday, Gifting_).

### E. Page Reload Loading Animation (`PagePreloader.tsx` & `LoadingScreen.tsx`)

- Automatic full-screen preloader that triggers on initial site visits and page reloads (F5).
- Features ambient gold radial glow, dual concentric gold orbit rings (continuous spin + counter-rotating dashed ring), pulsing gem medallion, editorial _"ZARIKA — FINE JEWELRY"_ typography, and a shimmering gold progress line.
- Plays for ~850ms, then smoothly dissolves with an exit crossfade (`opacity-0 pointer-events-none scale-[1.02] blur-[1px] transition-all duration-700 ease-out`) before unmounting from the DOM.
- Also wired as the global router `pendingComponent` in `src/routes/__root.tsx` and previewable at `/loading`.

### F. Dark & Light Theme System

- Global store theme state (`theme: "light" | "dark"`) with `localStorage` (`aurelle.theme`) and system preference fallback.
- Exported `useTheme()` hook.
- Zero-flash inline bootstrap script in `src/routes/__root.tsx` `<head>` to prevent white/dark flashes during SSR hydration.
- Animated Sun/Moon toggle button in `src/components/site/ThemeToggle.tsx`.

### G. Mobile 2-Column Product Grid & Card Polish

- **Product Card (`ProductCard.tsx`)**:
  - Equalized card heights across 2-column mobile rows (`h-full flex flex-col justify-between`).
  - Alternate angle image flip on hover.
  - Clean 14px circular finish swatches (Gold, Rose Gold, Silver, Emerald) without clumsy text wrap.
  - Streamlined bottom action row: Compact, elegant WhatsApp Order button (`bg-whatsapp`) + Quick View square icon button in a single 34px row.
- **Shop Refine Bar (`ProductBrowser.tsx`)**:
  - Search input and mobile "Filter" sheet button side-by-side with live piece counter and sort dropdown.
  - Progressive "Load More Pieces" pagination with piece counter and gold progress bar.

### H. 1-Click WhatsApp Direct Ordering & Lead Tracking

- Clicking **"Order"** on any product card, quick view, or product page immediately launches WhatsApp (`https://wa.me/...`) in a new tab or mobile app.
- Pre-fills rich order inquiry message:
  - Product Name, SKU, selected Finish, Quantity, Price, and direct link to the product page.
- Built-in fallback: If a browser popup blocker restricts redirection, the preview modal seamlessly opens.
- Every click is automatically logged in the **Admin Portal** under **"Inquiries & Leads"**.
- Default concierge phone hotline: `+91 9876543210` (editable anytime in Admin Settings).

### I. Integrated Admin Portal (`/admin`)

- Accessible at `/admin` (Default PIN: `1234`).
- **Product Management**: Add new pieces, live stock toggles, price updates, sale discounts.
- **Image Picker (`ImagePicker.tsx`)**: Pre-curated luxury jewelry image presets + custom image URL input.
- **Inquiry Lead Tracker**: View customer WhatsApp order requests with timestamps and details.
- **Concierge Settings**: Update store WhatsApp number anytime.

### J. Performance, Dependency Slimming & Cloudflare CI/CD

- Deleted 26 unused scaffolded UI components from `src/components/ui/`.
- Removed 67 redundant npm dependencies from `package.json`.
- Project source code size: **~1.86 MB**; production build: **~4.48 MB**.
- Synced `package-lock.json` with `lru-cache@11.5.2` for clean `npm ci` builds.
- Added `.nvmrc` and `.node-version` set to `22.12.0` for Cloudflare Workers / Pages build compatibility.

### K. Full E-Commerce Checkout with Cashfree & Firebase Cloud Firestore

- Replaced primary WhatsApp order CTA with a complete, luxury e-commerce bag and checkout system (`Customer -> Add to Bag -> Bag Drawer / Route -> Checkout -> Cashfree PG -> Webhook -> Server Verification -> Firebase -> Order Success & Confirmation Email`).
- WhatsApp concierge preserved as secondary advisory / styling consultation service.
- **Server-Side API Architecture**:
  - `POST /api/payments/create-order`: Validates Indian phone, email, and 6-digit pincode; strictly computes authoritative price server-side from catalog; creates `PENDING_PAYMENT` order in Firebase; initiates Cashfree payment session.
  - `POST /api/payments/cashfree/webhook`: Verifies HMAC-SHA256 signature with `CASHFREE_SECRET_KEY`; validates payment amounts; strictly idempotent; updates order to `PAID`; stores payment record; queues confirmation email.
  - `GET /api/payments/verify-order`: Polled by `/order/$orderId` status page for bank-confirmed payment status.
  - `GET /api/admin/orders` & `POST /api/admin/orders/status`: Live order management and fulfillment state transitions (`PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
- **Cloud Firestore**:
  - `orders/{orderId}`: Authoritative orders. Client writes strictly forbidden via `firestore.rules`.
  - `payments/{paymentId}`: Gateway audit records.
  - `products/{productId}`: Authoritative catalog.
  - `mail/{mailId}`: Transactional email queue compatible with Firebase Trigger Email extension.

### L. Live Firebase Cloud Firestore Integration & Catalog Seeding

- **Live Database Connection**: Connected to live Cloud Firestore project `velora-f972a` via service account REST client.
- **Environment Configuration**: Configured `.env` with `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.
- **Authoritative Data Seeding**: Seeded **30 luxury artificial jewelry products** into the live `products` collection in Firestore.

- **Storefront & Admin UI**:
  - `CartDrawer.tsx` & `/cart`: Sliding bag drawer + detailed cart page with quantity adjustments, free delivery threshold indicator (₹2,500), and subtotal breakdown.
  - `Header.tsx`: Added luxury Shopping Bag button with live item counter badge.
  - `ProductCard.tsx` & `ProductInfo.tsx`: "Add to Bag" & "Instant Checkout" primary CTAs.
  - `/checkout`: Comprehensive delivery address form with validation, order review, and Cashfree Web Checkout integration.
  - `/order/$orderId`: Order confirmation / polling status page with retry flow.
  - `/admin`: New **Orders** tab with search, status filters, fulfillment updater, and complete order detail drawer.

---

## 4. Key File Architecture & Directory Map

```text
aurelle-project/
├── .node-version                     # Pinned Node 22.12.0 for Cloudflare/CI
├── .nvmrc                            # Pinned Node 22.12.0
├── AGENTS.md                         # Agent instructions & guidelines
├── PROJECT_MEMORY.md                 # Complete project memory (this file)
├── package.json                      # Project metadata & slimmed dependencies
├── vite.config.ts                    # Vite + TanStack Start + Nitro SSR config
├── public/
│   ├── favicon.svg                   # Luxury Zarika golden gem vector icon
│   ├── favicon.ico                   # Binary Windows/browser icon
│   └── robots.txt                    # Search crawler rules
└── src/
    ├── routeTree.gen.ts              # Auto-generated TanStack router tree
    ├── router.tsx                    # Router initialization
    ├── server.ts                     # Nitro SSR server handler
    ├── start.ts                      # Client hydration entry
    ├── styles.css                    # Tailwind CSS v4 design tokens & fonts
    ├── context/
    │   └── store-context.tsx         # Global store (catalog, wishlist, inquiries, theme)
    ├── data/
    │   ├── categories.ts             # Categories, occasions & collections
    │   ├── products.ts               # Default seed catalog (jewelry items)
    │   └── types.ts                  # TypeScript models (Product, Inquiry, etc.)
    ├── lib/
    │   ├── format.ts                 # Currency & discount formatting
    │   ├── utils.ts                  # clsx + twMerge utility
    │   └── whatsapp.ts               # WhatsApp URL & order message generator
    ├── components/
    │   ├── admin/
    │   │   ├── AddProductDialog.tsx  # Product creation modal
    │   │   ├── AdminHeader.tsx       # Admin top navigation & theme toggle
    │   │   ├── ImagePicker.tsx       # Image gallery & URL uploader
    │   │   └── ProductEditDialog.tsx # Product editing modal
    │   ├── layout/
    │   │   ├── AnimatedHamburger.tsx # Morphing 3-bar to 'X' button
    │   │   ├── CategoryDropdown.tsx  # Desktop "Shop" mega-menu
    │   │   ├── Footer.tsx            # Brand footer & contact details
    │   │   ├── Header.tsx            # Haute Joaillerie 3-column header
    │   │   ├── MobileMenu.tsx        # Redesigned mobile drawer
    │   │   └── SearchOverlay.tsx     # Full-screen search modal
    │   ├── shop/
    │   │   ├── ProductBadge.tsx      # Sale / New / Bestseller tags
    │   │   ├── ProductBrowser.tsx    # Filter sidebar + grid + load more
    │   │   ├── ProductCard.tsx       # Minimalist luxury card with swatches
    │   │   ├── ProductFilters.tsx    # Category & price range filters
    │   │   ├── ProductGallery.tsx    # Image zoom & thumbnail gallery
    │   │   ├── ProductGrid.tsx       # Responsive 2-to-4 column grid
    │   │   ├── ProductInfo.tsx       # Product details & WhatsApp order CTA
    │   │   └── QuickViewModal.tsx    # 1-click preview modal
    │   ├── site/
    │   │   ├── LoadingScreen.tsx     # Router pending & standalone loader
    │   │   ├── Logo.tsx              # Zarika serif logo
    │   │   ├── PagePreloader.tsx     # Page reload luxury splash animation
    │   │   ├── ThemeToggle.tsx       # Sun/Moon animated theme switch
    │   │   └── WhatsAppButton.tsx    # WhatsApp order trigger button
    │   └── ui/                       # Curated, active Radix primitives
    └── routes/
        ├── __root.tsx                # Root layout, theme bootstrap, preloader
        ├── index.tsx                 # Homepage (Hero, Best Sellers, Artisans)
        ├── shop.tsx                  # Full jewelry collection browser
        ├── category.$slug.tsx        # Dynamic category page
        ├── collections.tsx           # Signature collections overview
        ├── new-arrivals.tsx          # New arrivals filter page
        ├── product.$slug.tsx         # Detailed product page
        ├── wishlist.tsx              # Saved pieces wishlist
        ├── about.tsx                 # Brand story & artisan craft
        ├── contact.tsx               # Concierge & WhatsApp contact
        ├── faq.tsx                   # Jewelry care & ordering FAQ
        ├── admin.tsx                 # Protected admin management portal
        └── loading.tsx               # Dedicated loading page preview
```

---

## 5. Local Storage Keys & Admin Passcodes

- **Admin PIN**: Default `1234` (stored in `window.localStorage["aurelle.admin.pin"]`).
- **Catalog Override**: `aurelle.catalog.v1` (custom/edited products).
- **Inquiries / Leads**: `aurelle.inquiries` (list of customer order requests).
- **Wishlist Items**: `aurelle.wishlist` (array of product IDs).
- **Theme**: `aurelle.theme` (`"light"` or `"dark"`).
- **WhatsApp Concierge Number**: `aurelle.whatsapp_number`.

---

## 6. Cloud Services & Storage Configuration

- **Database**: **Google Cloud Firestore** (`velora-f972a`)
  - Authoritative catalog synchronization (`/api/catalog/products`)
  - Order transactions and fulfillment status
  - Cashfree payment webhooks
- **Media & Catalog Storage**: **Supabase Storage**
  - Project URL: `https://zmwycmlxdgqghzxidcfw.supabase.co`
  - Bucket: `products` (Public: ON)
  - Endpoint: `POST /api/upload` handles multipart file uploads directly to Supabase Storage via REST API with bearer authentication and auto `x-upsert`.
  - Public URLs: `https://zmwycmlxdgqghzxidcfw.supabase.co/storage/v1/object/public/products/<filename>`
  - Image Picker: `src/components/admin/ImagePicker.tsx` seamlessly uploads selected product photos to Supabase and attaches public URLs to new/updated jewelry items.
  - Multi-Device Catalog Sync: `catalog.json` stored in Supabase Storage (`products/catalog.json`) ensures all phones, laptops, and devices across the world immediately see newly uploaded products in real-time.

---

## 7. WhatsApp Customer Login & OTP Verification Architecture

- **Server Implementation**: [`src/server/whatsapp.ts`](file:///d:/PROJECTS/aurelle-project/src/server/whatsapp.ts)
  - Endpoints:
    - `POST /api/auth/send-whatsapp-otp`: Generates cryptographically secure 6-digit OTP, enforces a 25-second resend cooldown and 5-minute expiry, caches in memory & Firestore (`otp_verifications` collection).
    - `POST /api/auth/verify-whatsapp-otp`: Validates the code. When verified, queries Firestore for saved customer profile (`customers` collection) and returns it for instant address auto-fill.
  - Providers supported:
    - **Meta WhatsApp Cloud API**: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`.
    - **Indian Gateway**: `WHATSAPP_GATEWAY_URL`, `WHATSAPP_API_KEY` (AiSensy, Gupshup, Fast2SMS, MSG91).
    - **Sandbox Mode (Active by default)**: When no API credentials are set, returns `sandbox: true` and `debugOtp`, also accepting `123456` for instant zero-config testing.
- **Client UI**:
  - [`src/components/checkout/WhatsAppOtpDialog.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/checkout/WhatsAppOtpDialog.tsx): Luxury modal with emerald WhatsApp branding, 6 individual digit inputs with auto-advance, backspace handling, paste support, 25s countdown timer, and a 1-click test code auto-fill button.
  - [`src/routes/checkout.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/checkout.tsx): Inline "Verify with WhatsApp OTP" button on the mobile number field, locks number upon verification, displays a green "✓ Verified" badge, and auto-fills returning customer delivery details.
- **Admin Integration**:
  - [`src/routes/admin.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/admin.tsx): Orders list and order details dialog display a green `✓ WhatsApp Verified` tag beside customer phone numbers.

---

---

## 8. Luxury Invoice & Packing Slip Generator (with 4x6 Thermal Label)

- **Component**: [`src/components/admin/OrderPackingSlip.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/OrderPackingSlip.tsx)
- **Features**:
  - **Dual Format Switcher**:
    - **Standard A4 Invoice**: Full-page luxury tax invoice & packing slip with itemized pieces table, thumbnails, pricing breakdown, Jaipur artisan authenticity guarantee, and jewelry care instructions.
    - **Thermal 4"x6" Label (100mm x 150mm)**: High-contrast dispatch sticker engineered for thermal courier label printers (Shiprocket, Delhivery, BlueDart, DTDC). Features high-contrast delivery destination box, large bold PIN code, simulated courier tracking barcode (`*ORDER_ID*`), parcel items manifest, return atelier address, and fragile jewelry handling disclaimer.
  - **Isolated Iframe Print Engine**: Replaces native `@media print` dialog queries with a hidden iframe DOM printer that clones application stylesheets. Eliminates all clipping, scroll-lock truncation, and height cutting caused by browser dialog wrappers.
- **Admin Integration**:
  - Accessible via a dedicated `Printer` icon button in the admin orders table and a **"Print Packing Slip"** button inside the Order Details dialog in [`src/routes/admin.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/admin.tsx).

---

## 9. OpenGraph SEO, WhatsApp Link Previews & Social Sharing

- **Asset**: `public/og-image.jpg` (1200x630px high-resolution luxury jewelry editorial image).
- **Global Metadata ([`src/routes/__root.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/__root.tsx))**:
  - Full OpenGraph (`og:title`, `og:description`, `og:image`, `og:site_name`, `og:type: website`, `og:locale: en_IN`).
  - Twitter Card `summary_large_image` tags.
  - Schema.org JSON-LD `JewelryStore` structured data for Google rich snippets.
- **Product-Specific OpenGraph ([`src/routes/product.$slug.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/product.$slug.tsx))**:
  - Dynamic `og:image` pointing to the exact jewelry piece's high-res photo.
  - Dynamic pricing and stock availability metadata.
  - Schema.org JSON-LD `Product` schema with pricing and in-stock offers.
- **1-Click WhatsApp Sharing ([`src/components/shop/ProductInfo.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/shop/ProductInfo.tsx))**:
  - Instant **"Share on WhatsApp"** button on every product page that generates a beautifully pre-formatted WhatsApp message with piece title, price, and direct link.

---

## 10. Store Analytics & Visitor Intelligence Engine

- **Architecture**: Lightweight, privacy-first first-party telemetry system with zero third-party cookies or scripts (₹0 cost).
- **Client Telemetry ([`src/lib/analytics.ts`](file:///d:/PROJECTS/aurelle-project/src/lib/analytics.ts))**:
  - Automatically captures `page_view` and `product_view` upon route navigation via [`src/routes/__root.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/__root.tsx).
  - Automatically captures `add_to_cart` via [`src/context/store-context.tsx`](file:///d:/PROJECTS/aurelle-project/src/context/store-context.tsx).
  - Automatically captures `checkout_start` via [`src/routes/checkout.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/checkout.tsx).
  - Excludes admin paths (`/admin`, `/api`) so store management does not skew customer traffic.
  - Generates anonymous `sessionStorage` session IDs and detects device types (`mobile` vs `desktop`).
  - Uses non-blocking `fetch` with `{ keepalive: true }` for zero impact on page load and browsing speed.
- **Server Aggregation ([`src/server/analytics.ts`](file:///d:/PROJECTS/aurelle-project/src/server/analytics.ts) & [`src/server/handler.ts`](file:///d:/PROJECTS/aurelle-project/src/server/handler.ts))**:
  - `POST /api/analytics/track`: Ingests telemetry events and updates daily counters.
  - `GET /api/admin/analytics`: Aggregates today's metrics, full conversion funnel, top viewed products, traffic sources (WhatsApp, Instagram, Direct, Google), device breakdown, and live activity stream.
  - Dual storage: High-speed in-memory buffer + Cloud Firestore `analytics_daily` persistence.
- **Admin Dashboard UI ([`src/components/admin/AnalyticsDashboard.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/AnalyticsDashboard.tsx))**:
  - Accessible via the **"Analytics"** tab in [`src/routes/admin.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/admin.tsx).
  - **KPI Cards**: Unique Visitors, Page Impressions, Add-to-Bag Actions, Sales Conversion Rate.
  - **Conversion Funnel**: Step-by-step visual progression (Store Visitors → Product Views → Added to Bag → Reached Checkout → Paid Orders).
  - **Top Viewed Pieces**: Ranked jewelry pieces with impression counters and view bars.
  - **Traffic Acquisition & Devices**: Visual distribution of traffic channels (WhatsApp, Instagram, Direct, Search) and Mobile vs Desktop split.
  - **Live Activity Stream**: Real-time ticker showing recent shopper actions with device and source tags.

---

## 11. Promotional Coupons & Discount Management System

- **Architecture**: Authoritative server-side discount validation engine coupled with Cloud Firestore persistence and client-side checkout redemption.
- **Server Engine ([`src/server/coupons.ts`](file:///d:/PROJECTS/aurelle-project/src/server/coupons.ts))**:
  - Supports both **Percentage (%)** discounts (with optional maximum rupee cap) and **Flat Rupee (₹)** discounts.
  - Enforces minimum order cart threshold (`minOrderValue`), usage limits (`usageLimit`), expiration dates, and active/pause toggles.
  - Automatically seeds starter luxury vouchers on boot:
    - `ZARIKA10`: 10% off on fine jewelry orders above ₹1,999 (Max discount ₹1,000).
    - `ROYAL500`: ₹500 flat off on regal choker & bridal orders above ₹3,000.
    - `WELCOME100`: ₹100 instant off on orders above ₹999.
  - Auto-increments redemption count upon verified order completion.
- **Authoritative Cashfree Integration ([`src/server/api/create-order.ts`](file:///d:/PROJECTS/aurelle-project/src/server/api/create-order.ts))**:
  - Re-validates coupon codes on the server before generating Cashfree order sessions.
  - Deducts verified discount from `order_amount` sent to Cashfree (preventing client-side price tampering).
  - Stores `couponCode` and `discountAmount` inside the order document in Firestore.
- **Customer Checkout UI ([`src/routes/checkout.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/checkout.tsx))**:
  - Dedicated luxury coupon input box in Order Review with 1-click apply, real-time validation, and instant savings feedback.
  - Clickable suggestion chips for available launch offers.
  - Live order summary reflecting pieces subtotal, voucher deduction, and updated grand total.
- **Admin Management Portal ([`src/components/admin/CouponsManager.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/CouponsManager.tsx))**:
  - Located under the **"Coupons"** tab in [`src/routes/admin.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/admin.tsx).
  - KPI cards tracking Active Coupons, Total Redemptions, and Launch Codes.
  - Complete CRUD modal to create/edit coupons, toggle active status with 1-click switches, set expiry dates, and delete codes.
- **Invoice & Packing Slip Display ([`src/components/admin/OrderPackingSlip.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/OrderPackingSlip.tsx))**:
  - Formatted luxury tax invoices and dispatch slips display applied coupon codes and discount deductions.

---

## 12. Automated WhatsApp Customer Alerts & Lifecycle Messaging

- **Architecture**: Dual-channel notification system featuring **1-Click Concierge Dispatch (₹0 free, zero setup)** and **Automated Cloud API Trigger** (Meta WhatsApp Cloud API / Twilio) when credentials are provided.
- **Templates Engine ([`src/lib/whatsapp-templates.ts`](file:///d:/PROJECTS/aurelle-project/src/lib/whatsapp-templates.ts))**:
  - **1. Order Confirmed & Payment Verified**:
    - Royal Jaipur greeting with piece breakdown, quantities, finishes, subtotal, luxury voucher deductions, and final paid amount.
    - Direct clickable live order tracking URL (`/order/:orderId`).
  - **2. Order Dispatched / Shipped**:
    - Features Courier Partner (Delhivery, BlueDart, DTDC, Shiprocket, India Post), AWB Tracking Number, auto-generated carrier tracking link, parcel manifest, and delivery destination.
  - **3. Order Delivered & Heirloom Care Card**:
    - Welcomes piece to the customer's jewelry collection, delivers the 4-step artisan care guide (avoiding perfumes/sprays, suede pouch storage), and invites photo reviews.
  - **Helper Utilities**: `sanitizePhoneNumber`, `getWhatsAppDirectUrl`, and `getCourierTrackingUrl` for instant direct dispatch.
- **Admin Concierge Modal ([`src/components/admin/WhatsAppNotificationDialog.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/WhatsAppNotificationDialog.tsx))**:
  - Accessible via a dedicated green WhatsApp button on every order row in the Admin Orders table and Order Details dialog.
  - Lifecycle stage switcher (Confirmed / Dispatched / Delivered) with courier & AWB inputs.
  - Live editable WhatsApp message preview.
  - **"Send via WhatsApp (1-Click Free)"**: Opens `wa.me` in a new tab directly to the customer's phone number without paying any third-party fees.
  - **"Auto Send via Cloud API"**: Dispatches directly via Meta Cloud API using [`src/server/whatsapp-alerts.ts`](file:///d:/PROJECTS/aurelle-project/src/server/whatsapp-alerts.ts).
- **Automated Server Dispatch ([`src/server/whatsapp-alerts.ts`](file:///d:/PROJECTS/aurelle-project/src/server/whatsapp-alerts.ts))**:
  - Dispatched via `/api/admin/orders/send-whatsapp` or automatically when order status is updated to SHIPPED / DELIVERED in `/api/admin/orders/status`.
  - Logs notification dispatch records in Cloud Firestore.

---

---

## 13. Multi-Courier Logistics Hub & Shiprocket Integration

- **Architecture**: Unified logistics dispatcher supporting automated Shiprocket API integration, high-fidelity Sandbox / Test Mode simulator, and quick manual carrier entry for Indian logistics partners (Delhivery, BlueDart, DTDC, India Post, etc.).
- **Logistics Engine ([`src/server/shipping.ts`](file:///d:/PROJECTS/aurelle-project/src/server/shipping.ts))**:
  - **Live Shiprocket REST API**: Authenticates with Shiprocket API (`/v1/external/auth/login`), pushes ad-hoc custom package manifests, requests courier assignment, and retrieves live AWB numbers.
  - **High-Fidelity Sandbox Simulator**: Runs when `SHIPROCKET_EMAIL` / `SHIPROCKET_PASSWORD` are not configured or when test mode is enabled. Generates carrier-accurate test AWBs (e.g. `DL...IN` for Delhivery, `BD...IN` for BlueDart, `DT...IN` for DTDC, `EM...IN` for Speed Post) and live direct tracking links.
  - **Manual Courier Dispatch**: Allows immediate entry of tracking numbers for offline or third-party shipments, auto-generating the appropriate carrier tracking URL (`getCourierTrackingUrl`).
  - Automatically transitions order status to `SHIPPED`, writes `shippingDetails` to Firestore, and optionally triggers customer WhatsApp dispatch.
- **Admin Dispatch Interface ([`src/components/admin/CourierDispatchDialog.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/CourierDispatchDialog.tsx))**:
  - Accessible via the **Truck** icon on any order row or header in [`src/routes/admin.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/admin.tsx).
  - **Tab 1: Automated Dispatch (Shiprocket / Sandbox)**: Pre-fills luxury jewelry box dimensions (15 x 12 x 6 cm, 0.25 kg), courier selector (Delhivery, BlueDart, DTDC, India Post, Shiprocket Auto), sandbox toggle, and optional auto-WhatsApp notification checkbox.
  - **Tab 2: Manual Carrier Dispatch**: Direct input for tracking AWB, carrier name, and estimated delivery timeline.
  - Displays generated AWB with 1-click copy, live carrier tracking link, and thermal label generation link.
- **Thermal & Invoice Integration ([`src/components/admin/OrderPackingSlip.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/OrderPackingSlip.tsx))**:
  - Thermal 4x6 dispatch label dynamically renders assigned courier partner badge and encodes live carrier AWB into the barcode for direct warehouse scanning.

---

## 14. Customer Authentication & Royal Account Vault System

- **Architecture**: Zero-password luxury customer authentication powered by **WhatsApp Mobile OTP**, HMAC-SHA256 signed session JWTs, and Cloud Firestore user data persistence (`customers` collection).
- **Customer Auth & Data Engine ([`src/server/customer.ts`](file:///d:/PROJECTS/aurelle-project/src/server/customer.ts))**:
  - `createCustomerAuthToken` / `verifyCustomerAuthToken`: Issues cryptographically signed, tamper-proof session tokens valid for 30 days using Web Crypto HMAC SHA-256.
  - `getCustomerProfile` / `saveOrUpdateCustomerProfile`: Persists comprehensive customer records in Firestore (`cust_${mobile}`), including Full Name, Email, Address, Saved Addresses array, Birthday/Anniversary dates, and WhatsApp verification badges.
  - `saveCustomerAddress` / `deleteCustomerAddress`: Multi-address management (Home, Office, Residence) with 1-click default destination switching.
  - `getCustomerOrders`: Automatically links past orders matching the verified mobile number or customer ID, sorted by recency.
- **Dedicated Luxury Login Page ([`src/routes/login.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/login.tsx))**:
  - Accessible via `/login` (supports `redirect` query parameter e.g. `/login?redirect=/checkout`).
  - High-end editorial layout: Left column features Jaipur royal heritage branding and member benefits (Live tracking, instant OTP, saved treasures). Right column presents an interactive 3-phase flow:
    1. **Mobile Entry**: 10-digit Indian phone validation (`+91`) with instant WhatsApp OTP dispatch and simulated sandbox test code banner.
    2. **6-Digit OTP Verification**: 6 individual numeric inputs with auto-advance, backspace navigation, paste support, and 25s resend cooldown.
    3. **New Patron Profile Setup**: Form for new shoppers to set legal name, email for invoices, and default palatial address.
- **Customer Portal & Dashboard ([`src/routes/account.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/account.tsx))**:
  - Accessible via `/account`. Unauthenticated visitors see an elegant royal sign-in prompt.
  - Monogram avatar, "Royal Patron" VIP badge, WhatsApp verified check, and Sign Out action.
  - 4 Interactive Tabs:
    1. **My Orders**: Complete order history, status pills, pieces breakdown, courier partner & live AWB tracking links, invoice buttons, and order-specific WhatsApp concierge triggers.
    2. **Profile Details**: Editable contact info, email, and celebratory anniversary/birth dates for royal vouchers.
    3. **Saved Addresses**: Delivery address cards with default labels and an interactive "Add / Edit Address" modal.
    4. **Saved Treasures**: Synced customer wishlist with 1-click "Move to Bag" integration.
- **Global Auth Context ([`src/context/customer-context.tsx`](file:///d:/PROJECTS/aurelle-project/src/context/customer-context.tsx))**:
  - Persists authenticated session in `localStorage` (`zarika.customer.auth`) with silent background server validation.
  - Provides `useCustomer()` hook across all client routes and components.
- **Storefront & Checkout Integration**:
  - **Header ([`src/components/layout/Header.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/layout/Header.tsx))**: User icon in top navigation indicates login status (green indicator dot for active session) and routes to `/account` or `/login`.
  - **Mobile Menu ([`src/components/layout/MobileMenu.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/layout/MobileMenu.tsx))**: Displays personalized "My Royal Account" / "Sign In" menu row.
  - **Checkout ([`src/routes/checkout.tsx`](file:///d:/PROJECTS/aurelle-project/src/routes/checkout.tsx))**: Auto-fills logged-in customer name, mobile, email, and default address; renders a saved address quick-picker chips bar for 1-click address switching.

---

## 15. Security Hardening, Storefront Polish & Growth Suite

- **Security & Auth Hardening ([`src/server/auth.ts`](file:///d:/PROJECTS/aurelle-project/src/server/auth.ts), [`src/lib/admin-auth.ts`](file:///d:/PROJECTS/aurelle-project/src/lib/admin-auth.ts))**:
  - All `/api/admin/*`, `POST/DELETE /api/catalog/products`, `POST /api/upload`, and `/api/debug/env` endpoints require server-verified HMAC-SHA256 admin JWT sessions (cookie + Bearer fallback).
  - Removed hardcoded `TOKEN_SECRET` from [`src/server/customer.ts`](file:///d:/PROJECTS/aurelle-project/src/server/customer.ts); reads `JWT_SECRET` (or derives from `FIREBASE_PRIVATE_KEY` in production, ephemeral CSPRNG in dev).
  - Gated the `123456` WhatsApp OTP bypass in [`src/server/whatsapp.ts`](file:///d:/PROJECTS/aurelle-project/src/server/whatsapp.ts) strictly to sandbox mode.
  - Replaced wildcard CORS `*` with strict origin checking and fixed missing `DELETE /api/admin/coupons/:code` route.
  - Replaced client-side `localStorage` Admin PIN with server-verified hashed PIN (`settings/admin` in Firestore, `ADMIN_PIN` env override, dev-only `"1234"` fallback).
- **Header Nav, Dynamic Config & Asset Resolver**:
  - Fixed header nav wrapping at `1280px` using `grid-cols-[1fr_auto_1fr]` and `whitespace-nowrap`.
  - Synced store WhatsApp concierge number to Firestore (`settings/store`) via `/api/settings/public` & `/api/admin/settings`.
  - Added `resolveAssetUrl` in [`src/data/images.ts`](file:///d:/PROJECTS/aurelle-project/src/data/images.ts) to remap hashed production `/assets/*.jpg` Firestore URLs to active Vite dev/build imports.
- **Newsletter, Real Reviews, Wishlist Sync & Returns**:
  - Firestore newsletter signup (`newsletter_subscribers`) with `WELCOME100` voucher display and Admin CSV manager ([`src/server/newsletter.ts`](file:///d:/PROJECTS/aurelle-project/src/server/newsletter.ts), [`src/components/admin/NewsletterManager.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/NewsletterManager.tsx)).
  - Firestore product reviews with star breakdowns, up to 3 compressed photos, automatic Verified Buyer badges, and Admin moderation queue ([`src/server/reviews.ts`](file:///d:/PROJECTS/aurelle-project/src/server/reviews.ts), [`src/components/shop/ProductReviewsSection.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/shop/ProductReviewsSection.tsx), [`src/components/admin/ReviewsManager.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/ReviewsManager.tsx)).
  - Two-way customer wishlist sync to Firestore + shareable `/wishlist?items=...` gift links.
  - Return/exchange request flow inside `/account` with Admin approval queue ([`src/server/returns.ts`](file:///d:/PROJECTS/aurelle-project/src/server/returns.ts), [`src/components/admin/ReturnsManager.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/ReturnsManager.tsx)).
- **Conversion, Inventory, CRM & SEO**:
  - Cart drawer "Complete The Look" upsells, product-page pincode ETA checker & Size Guide dialog, authoritative `₹99` Royal Gift Wrap + card message + hide-price gift receipt packing slip.
  - Optional numeric `stockQuantity` tracking with low-stock urgency badges and automatic decrement on paid orders.
  - Abandoned checkout capture (`/api/checkout/abandon`), Admin CRM & 1-click WhatsApp recovery ([`src/server/abandoned-carts.ts`](file:///d:/PROJECTS/aurelle-project/src/server/abandoned-carts.ts), [`src/components/admin/CustomersManager.tsx`](file:///d:/PROJECTS/aurelle-project/src/components/admin/CustomersManager.tsx)).
  - Dynamic `/sitemap.xml` and `/robots.txt` ([`src/server/seo.ts`](file:///d:/PROJECTS/aurelle-project/src/server/seo.ts)).

---

## 16. How To Prompt Any Future AI Agent

When giving this project to another AI agent, you can simply paste this prompt:

> _"Please read `PROJECT_MEMORY.md` and `AGENTS.md` before making any changes. This is **Zarika Fine Jewelry**, a luxury jewelry storefront built on TanStack Start (React 19, TypeScript, Tailwind CSS v4). Keep all design tokens, font pairings (Cormorant Garamond + Jost), and existing WhatsApp concierge/admin workflows strictly consistent."_






