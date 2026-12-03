# Aamora — Cinematic 3D Mango Pickle Experience

A scroll-driven, 12-chapter WebGL film that takes visitors from a sun-lit mango
orchard to a jar on their dining table, and then sells it to them.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Three.js · React Three Fiber 9 · Drei 10 ·
@react-three/postprocessing · GSAP 3 (ScrollTrigger, ScrollTo) · Framer Motion · Tailwind CSS · Zustand · custom GLSL.

```bash
npm install
npm run dev     # http://localhost:4317
npm run build && npm start   # production on :4317
```

---

## 1. Architecture

```
┌──────────────────────────── page.tsx (Server Component) ─────────────────────────────┐
│ JSON-LD (Organization, Product, Offer, Review) · SSR'd semantic chapter copy (SEO)   │
│ └─ <Story/> (client)                                                                 │
│     ├─ <Experience/>  ← next/dynamic, ssr:false, code-split WebGL world               │
│     │    Canvas ─ Director (CameraRig · LightRig · Atmosphere · WorldClock)           │
│     │          ─ Stations: Orchard · Washing · Cutting · Spices · Oil · Creation ·     │
│     │                      Jars · Showcase(+Shop) · Stories · Finale                  │
│     │          ─ Environment light-box · PostFX (Bloom, ACES, Vignette, SMAA)         │
│     ├─ <Chapters/>   tall sticky HTML sections (copy, shop, testimonials, CTA)        │
│     ├─ useScrollDirector  native scroll → story progress → zustand (GSAP smoothing)  │
│     ├─ Nav · ProgressRail · Loader · CartDrawer · CheckoutModal · ContactModal        │
│     └─ AudioEngine (procedural Web Audio soundscape)                                  │
└──────────────────────────────────────────────────────────────────────────────────────┘
          API routes: /api/products · /api/orders · /api/contact  →  Repository (src/lib/db.ts)
```

### The film model
* `src/lib/scenes.ts` is the **single source of truth** for chapter lengths, copy,
  camera keyframes (with portrait overrides), station anchors and per-chapter atmosphere.
* All 3D stations live in **one world** along a −Z "production line". A centripetal
  Catmull-Rom spline camera flies between them, driven by scroll and critically damped.
* **One fixed light rig** (sun, hemisphere, spot, rim) is cross-faded between chapter
  presets. The light count never changes, so no shaders are recompiled mid-scroll.
* `useStation(first, last, tick)` hides stations that are off-camera and skips their per-frame
  logic. Materials stay compiled (`<Preload all/>`), so there are no hitches.
* Every animation is a **pure function of scroll progress** (e.g. the analytic
  bounce physics in `bounceFall`), so scrubbing backwards replays perfectly.
* `progress` updates ~60×/s and is read with `getState()` inside `useFrame`, so React never
  re-renders per frame. Only coarse state (active chapter, cart) is reactive.

### Chapter → implementation
| # | Chapter | Key techniques |
|---|---|---|
| I | Orchard | ~900 instanced trees in 2 LOD tiers, 18k wind-swept grass blades (GPU wind via `onBeforeCompile`), 3k foliage cards on hero tree, sky-dome shader, clouds, flapping birds (GPU), pollen, god rays |
| II | Harvest | Scroll-scrubbed bounce physics, procedural workers (walk cycle w/o foot sliding, bend, head-basket carry, cloth hems), mangoes arc into the basket |
| III | Washing | Conveyor w/ scrolling belt + rollers, water streams, ballistic splash particles, Fresnel/caustic water shader, wet clear-coat mangoes |
| IV | Cutting | 4-stroke knife choreography, slab separation, slow-motion burst, juice spray, settle into brass bowl |
| V | Spices | 16k-particle GPU vortex → artistic explosion, 6 floating brass bowls (chilli, turmeric, mustard, fenugreek, salt, Guntur chillies), orbiting chillies & leaves |
| VI | Oil | Tilting lota, pouring stream with flow-in, rising glossy oil disc (radius follows kadai profile), masala swirl-in, spice sprinkle |
| VII | Creation | 240 pieces drop → helical vortex choreography → coated mound; instance colour shift; ladle |
| VIII | Jars | Transmissive glass jars, fill level, gliding hopper, gold lids drop with overshoot, label wrap-reveal shader |
| IX | Showcase | Marble/gold pedestal, MeshReflectorMaterial floor, god rays, spotlight shadows, **Inspect mode** (OrbitControls + hotspots) |
| X | Shop | Glass-and-gold console, product/size/qty/subscription/combos. Selecting a product recolours the 3D jar cap; adding to cart makes the jar hop |
| XI | Stories | Spice galaxy backdrop; testimonial cards condense out of colour bursts and float |
| XII | Finale | ~2,800 mangoes fly into the wordmark (rasterised at runtime), golden root filigree grows (tube shader), dawn sun |

## 2. Folder structure
```
src/
  app/            layout (SEO metadata, self-hosted fonts) · page (JSON-LD) · robots · sitemap · manifest · icon
    api/          products · orders (server-side pricing, validation, rate-limit) · contact
    fonts/        Cormorant Garamond + Manrope (variable woff2, OFL)
  components/
    Story.tsx     client root (quality detection, WebGL fallback)
    AudioEngine.tsx
    experience/   Experience (Canvas, PostFX, env) · Director (camera, lights, atmosphere)
    three/
      objects/    geometries · materials · Jar · Worker · Basket · Atmosphere (sky, clouds, birds, pollen) · Effects (swirl, splash, stream, god ray)
      scenes/     Orchard · Washing · Cutting · Spices · Oil · Creation · Jars · Showcase · Stories · Finale
    ui/           Chapters · ShopPanel · Commerce (cart, checkout, contact) · Testimonials · Nav · Loader · SplitWords · MangoMark
  hooks/          useScrollDirector (GSAP) · useStation · useShader
  lib/            scenes (timeline) · store (zustand) · products (catalog + pricing) · db (repository) · textures · wind · math · scroll · gltf (Draco) · brand
  shaders/        common · particles · surfaces
prisma/schema.prisma   production database schema (PostgreSQL)
scripts/copy-draco.mjs copies the Draco decoder to /public/draco on install
```

## 3. GSAP timelines
`useScrollDirector` (1) maps native scroll to story progress **per section**, so the
DOM chapters and 3D chapters line up whatever their heights; (2) smooths it with
`gsap.quickTo` for cinematic inertia; (3) builds a scrubbed timeline per chapter:
the card rises, headline words lift out of masks (`SplitWords`), body text goes
from blurred to sharp, and everything dissolves as the camera leaves.
`scrollToScene()` uses ScrollToPlugin for chapter jumps (nav, progress rail, CTAs).

## 4. E-commerce flow
Product → size → one-time/subscribe (15% off, 1/2/3-month cadence) → quantity →
**Add to Cart** / **Buy Now** · combo packs → cart drawer (free-shipping meter,
persisted to localStorage) → checkout → `POST /api/orders`.
The server **re-prices everything from the catalog** (`priceCart` is shared but
authoritative on the server), validates input and rate-limits per IP.
UPI/card orders are created as `PENDING_PAYMENT`: plug in Razorpay or Stripe in
`src/app/api/orders/route.ts` and confirm via webhook. COD orders are `CONFIRMED`.

## 5. Database
`src/lib/db.ts` defines a `Repository` interface with a zero-setup in-memory adapter.
For production, implement it with Prisma against `prisma/schema.prisma`
(Products, Variants, Combos, Customers, Addresses, Orders/OrderItems with price
snapshots, Subscriptions, Reviews/success stories, ContactMessages; money stored as
integer paise).

## 6. Performance
* WebGL world is lazy-loaded and client-only. First-load JS for `/` is ~216 kB, and the 3D chunk streams after.
* **Zero model/texture downloads**: geometry and textures are procedural (canvas/GLSL).
  `useDracoGLTF` (local `/draco/` decoder) is ready for artist GLBs. Compress with
  `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp`.
* Instancing everywhere, 2-tier tree LOD, per-station visibility culling, fixed light count,
  shared materials/programs, `<Preload all/>` pre-compilation.
* Adaptive quality: device heuristics (coarse pointer, small screen, ≤4 cores,
  reduced-motion) pick `high`/`low`, and `PerformanceMonitor` downgrades at runtime
  (DPR, particle counts, grass, glass transmission → transparent, reflector floor,
  bloom/SMAA).
* Scroll progress is written to the DOM/GPU without React re-renders.

## 7. SEO & accessibility
SSR'd semantic headings for every chapter, OpenGraph/Twitter metadata, JSON-LD
(Organization, Product, Offer, AggregateRating, Review), robots, sitemap, web
manifest, self-hosted fonts (no layout shift), `aria-*` on all controls, focus-safe
modals with Escape-to-close, `prefers-reduced-motion` support, `<noscript>` and
no-WebGL fallbacks.

## 8. Deploying
Zero config on **Vercel**: import the repo and deploy.
Self-hosted: `npm ci && npm run build && npm start` (Node 18.18+).
Before going live:
1. Set `BRAND.domain` in `src/lib/brand.ts`.
2. Wire a real DB (Prisma) and a payment gateway.
3. Swap the in-memory rate limiter for Redis/Upstash.
4. Replace the testimonial initials with real customer photos.

## Customising
* Brand name, palette and contact details: `src/lib/brand.ts` (the jar label and finale logo follow automatically).
* Chapter copy, pacing (`length`), camera paths and atmosphere: `src/lib/scenes.ts`.
* Catalog, prices, combos and subscription discount: `src/lib/products.ts`.
