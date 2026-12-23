# FIM Logistics — Project Progress

## Project Goal & Scope
Build a mobile-first logistics web platform for **FIM Logistics (Ibadan)** where customers can place dispatch rider requests (pickups, deliveries, drop-offs) and track delivery movements in real time, backed by a lightweight Rider Mobile PWA and an Admin/Dispatch Console.

## Tech Stack & Architectural Decisions
- **Frontend / Full-Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS + Lucide Icons
- **Interactive 3D & Motion:** GSAP (`gsap` + `ScrollTrigger`) for 60fps UI & scroll choreography + lazy-loaded **Three.js** procedural 3D Ibadan dispatch scene (`FimHero3DScene.tsx`) with drag-to-orbit, mouse parallax, Boost Rider toggle, DPR cap (max 2x), off-screen `IntersectionObserver` pause, and `prefers-reduced-motion` support
- **Maps:** Interactive Leaflet + keyless OpenStreetMap tiles (with Mapbox GL support via `NEXT_PUBLIC_MAPBOX_TOKEN`), centered on 14 curated Ibadan delivery zones
- **Database & Auth:** Production PostgreSQL + PostGIS + Row-Level Security schema in `supabase/schema.sql`, paired with a resilient local JSON store (`src/lib/store.ts`) for immediate end-to-end testing
- **Security & Hardening:** Non-enumerable Crockford Base32 tracking codes (`FIM-XXXX-XXXX`), bcrypt-hashed 4-digit Delivery PINs, HMAC-SHA256 signed `HttpOnly` session cookies, Zod input validation with Ibadan GPS bounding-box checks, sliding-window rate limiting, Cloudflare Turnstile hook, strict PII redaction on public tracking, scoped live-GPS cutoff on delivery, and strict HTTP security headers (HSTS, CSP, X-Frame-Options, nosniff)

## Task Checklist
- [x] Analyze client brief and brand graphic; sample exact brand colors (`#10513D`, `#D3BB82`, `#FDFEF8`, `#F9F7EA`)
- [x] Extract clean transparent PNG logos (`fim-logo-mark.png`, `fim-logo-lockup.png`) & generate PWA icons (`icon-192.png`, `icon-512.png`)
- [x] Phase 1–4: Full Customer Portal, Admin Dispatch Console, Rider Mobile PWA, Security Hardening, and Supabase PostGIS + RLS schema
- [x] Upgraded local Node.js to `v22.24.0` (LTS) and verified live pages in Chrome (fixed Carto watermark → OpenStreetMap tiles, fixed Image `sizes` warning)
- [x] Added optimized **GSAP + Three.js** interactive 3D motion design to landing hero and scroll sections
- [x] Verified live 3D scene, Boost Rider toggle, and GSAP ScrollTrigger reveals in Chrome (0 console/WebGL errors)
- [x] Initialized Git repo (`main`, commit `556e198`), pushed to https://github.com/Dexteristickx/fim-logistics, and deployed live to Vercel: https://fim-logistics.vercel.app
- [x] Built GPU-accelerated moving-rider splash screen (`FimSplashScreen.tsx`, +1 kB impact, zero-flash frame-0 render, coordinated GSAP handoff to landing page, once-per-session, `?splash=1` replay, Skip button, `prefers-reduced-motion`) — pushed (`78b651c`) & live on Vercel
- [x] Added Ibadan Standard vs. Express Direct dispatch tiers, itemized fee breakdown on `/request`, `/api/pricing` endpoint, and live Pricing & Zones Manager in `/admin`
- [x] Removed `Ibadan Dispatch` label beside FIM navbar logo and stripped AI-sounding copy, symbol clutter, and demo hint boxes across all pages

## Key Files & Recent Modifications
- `src/components/FimHero3DScene.tsx` — Procedural Three.js 3D Ibadan route, pulsing pickup/drop-off pins, animated FIM dispatch bike + gold box, drag-to-orbit, Boost Rider & Reset View controls
- `src/components/Hero3DLoader.tsx` — `next/dynamic(..., { ssr: false })` lazy-loader with branded skeleton
- `src/components/HomeMotionWrapper.tsx` — GSAP hero entrance & `ScrollTrigger` section reveals
- `src/app/page.tsx` — Integrated 3D hero stage + GSAP choreography

## Next Immediate Action
Confirm live 3D rendering and zero console/WebGL errors in Chrome, then connect production Supabase/Mapbox/Termii/Paystack keys when ready to deploy.
