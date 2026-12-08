# FitSize — App Architecture & Technology Stack

## 1. Overview
**FitSize** is an embedded Shopify application for creating, managing, and displaying product size charts on Shopify storefronts. It combines a React Router v7 admin application, a PostgreSQL database via Prisma, and a Shopify Theme App Extension (`fitsize-size-guide`) that renders an interactive inline **Fit & Measurements** section on product pages.

---

## 2. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | React Router v7 (`@react-router/dev`, `@react-router/node`, `@react-router/fs-routes`) | File-system routing, SSR, loaders/actions |
| **UI & Styling** | Shopify Polaris Web Components (`@shopify/app-bridge-react`), Custom Editorial Atelier CSS (`app/styles/atelier.css`, `app/styles/atelier-admin.css`, `app/styles/atelier-overview.css`), Google Fonts (`Cormorant Garamond`, `DM Sans`) | Embedded Shopify Admin UI & luxury editorial styling |
| **Shopify Integration** | `@shopify/shopify-app-react-router`, `@shopify/shopify-app-session-storage-prisma`, Shopify CLI `5.2.0` | OAuth, embedded session handling, Admin GraphQL API, Billing API, App Proxy, Webhooks |
| **Database & ORM** | PostgreSQL (Neon) + Prisma (`@prisma/client` `6.19.3`, `prisma`) | Session storage, shop settings, size charts, product assignments, analytics events |
| **Build & Bundling** | Vite (`vite`), `@vercel/react-router`, `@rollup/wasm-node` | Client & SSR production bundling |
| **Storefront** | Shopify Theme App Extension (Liquid, Vanilla JS, CSS) | Inline **Fit & Measurements** size chart, CM/IN conversion, interactive variant selection |
| **Hosting & Package Manager** | Vercel + `pnpm` (`12.25.1`) | Serverless deployment & dependency management |

---

## 3. Project Structure (`fitsize/`)

```text
fitsize/
├── app/
│   ├── components/
│   │   ├── AtelierLogin.jsx        # Split-screen Shopify OAuth login UI
│   │   ├── ChartEditor.jsx         # Chart builder, templates, Design Studio, live preview
│   │   ├── ChartPreview.jsx        # Desktop/Mobile & CM/IN live preview
│   │   └── ChartTable.jsx          # Reusable measurement table renderer
│   ├── models/
│   │   ├── analytics.server.js     # Analytics queries (retained for data layer)
│   │   ├── assignment.server.js    # Product-to-chart assignment & metafield sync
│   │   ├── chart.server.js         # Size chart CRUD, plan limit enforcement
│   │   ├── serialize.server.js     # JSON serialization/parsing for chart columns, rows, style
│   │   ├── settings.server.js      # ShopSettings persistence
│   │   └── storefront.server.js    # Syncs active charts to $app:fitsize.chart metafield
│   ├── routes/
│   │   ├── _index/route.tsx        # Public landing / shop redirect
│   │   ├── auth.login/route.tsx    # Shopify OAuth login handler
│   │   ├── auth.$.tsx              # Shopify OAuth callback
│   │   ├── app.jsx                 # Embedded AppProvider & sidebar navigation
│   │   ├── app._index.jsx          # Overview dashboard (KPIs, quick actions, recent charts, setup)
│   │   ├── app.charts._index.jsx   # My Size Charts (search, filter, status, actions)
│   │   ├── app.charts.$id.jsx      # Create / Edit Size Chart
│   │   ├── app.templates.jsx       # Template browser
│   │   ├── app.assignments.jsx     # Product Assignments (Shopify Resource Picker)
│   │   ├── app.settings.jsx        # Storefront defaults, billing link, store info
│   │   ├── app.pricing.jsx         # Free / Basic / Pro Shopify Billing plans
│   │   ├── api.proxy.track.jsx     # App Proxy endpoint (/apps/fitsize/track)
│   │   └── webhooks.*.tsx / .jsx   # App lifecycle & GDPR compliance webhooks
│   ├── styles/                     # Editorial Atelier CSS files
│   ├── utils/                      # Billing, auth context, plans, style, templates, units, validation
│   ├── db.server.ts                # PrismaClient singleton
│   ├── root.tsx                    # HTML shell & Google Fonts
│   └── shopify.server.ts           # shopifyApp() configuration & billing plans
├── extensions/
│   └── fitsize-size-guide/
│       ├── assets/fitsize.css      # Storefront inline Size Chart & How to Measure styles
│       ├── assets/fitsize.js       # CM/IN toggle, interactive row selection, variant sync
│       ├── blocks/                 # Theme App Extension blocks (product block & app embed)
│       ├── locales/en.default.json # Extension locale file
│       └── snippets/fitsize-popup.liquid
├── prisma/
│   └── schema.prisma               # PostgreSQL schema (Session, ShopSettings, SizeChart, ChartAssignment, AnalyticsEvent)
├── react-router.config.ts          # @vercel/react-router preset
├── shopify.app.toml                # Shopify app config, scopes, app_proxy, webhooks
└── shopify.web.toml                # Shopify CLI dev command config
```

---

## 4. Data Flow & Key Integrations

1. **Authentication:** Handled by `@shopify/shopify-app-react-router` (`authenticate.admin(request)`) with sessions stored in PostgreSQL (`Session` model).
2. **Chart & Product Sync:** When a chart is saved/activated or assigned to products, `storefront.server.js` writes the serialized chart payload to the product's app-owned metafield (`namespace: "$app:fitsize"`, `key: "chart"`, `type: "json"`) via the Shopify Admin GraphQL API (`metafieldsSet`).
3. **Storefront Rendering:** `fitsize-popup.liquid` reads `product.metafields['$app:fitsize'].chart.value` and `product.variants`. `fitsize.js` renders the responsive table, converts `CM`/`IN` units, and syncs clicked size rows with the Shopify product form's variant `id` and `?variant=` URL parameter.
4. **Billing:** Shopify App Pricing owns the Free, Basic, and Pro plan definitions and approvals. The app redirects merchants to Shopify's hosted plan selector, reads the active and pending subscription through the Partner API, and schedules cancellations through the Partner API. Configure `SHOPIFY_PARTNER_ORG_ID`, `SHOPIFY_PARTNER_API_ACCESS_TOKEN`, and the `SHOPIFY_FREE_PLAN_HANDLE`, `SHOPIFY_BASIC_PLAN_HANDLE`, and `SHOPIFY_PRO_PLAN_HANDLE` values from Partner Dashboard. Set `SHOPIFY_APP_HANDLE` only if the authenticated Admin API doesn't return the app handle. The Partner API client needs Manage apps and View financials permissions.
