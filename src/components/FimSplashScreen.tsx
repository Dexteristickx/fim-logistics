"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";

const SESSION_KEY = "fim_splash_seen_v1";

export function FimSplashScreen() {
  // Start visible on frame 0 so the landing page never flashes before the splash.
  // Returning visits in the same session are hidden pre-paint via html[data-fim-splash="done"].
  const [visible, setVisible] = useState(true);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const taglineRef = useRef<HTMLParagraphElement | null>(null);
  const riderTrackRef = useRef<HTMLDivElement | null>(null);
  const riderRef = useRef<HTMLDivElement | null>(null);
  const bikeBodyRef = useRef<SVGGElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  function finishSplash() {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.fimSplash = "done";
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("fim:splash-done"));
    }
    setVisible(false);
  }

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Pre-paint script already decided whether to skip for returning session navigations
    if (document.documentElement.dataset.fimSplash === "done") {
      setVisible(false);
      window.dispatchEvent(new Event("fim:splash-done"));
      return;
    }

    document.documentElement.dataset.fimSplash = "active";
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    if (!overlayRef.current) return;

    const ctx = gsap.context(() => {
      const wheels = overlayRef.current?.querySelectorAll(".fim-wheel");
      const streaks = overlayRef.current?.querySelectorAll(".fim-streak");

      // Continuous wheel rotation & gentle bike suspension bounce (GPU-only)
      if (wheels && wheels.length > 0) {
        gsap.to(wheels, {
          rotation: 360,
          transformOrigin: "50% 50%",
          duration: 0.42,
          repeat: -1,
          ease: "none",
        });
      }

      if (bikeBodyRef.current) {
        gsap.to(bikeBodyRef.current, {
          y: -2.2,
          duration: 0.16,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (streaks && streaks.length > 0) {
        gsap.to(streaks, {
          x: -14,
          opacity: 0.15,
          duration: 0.28,
          stagger: 0.08,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      const trackWidth = riderTrackRef.current?.clientWidth || 320;
      const riderWidth = 112;
      const travelX = Math.max(180, trackWidth - riderWidth + 16);

      const tl = gsap.timeline({
        onComplete: finishSplash,
      });
      tlRef.current = tl;

      tl.fromTo(
        logoRef.current,
        { opacity: 0, y: 14, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" },
        0
      )
        .fromTo(
          taglineRef.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" },
          0.18
        )
        .fromTo(
          riderRef.current,
          { x: -32, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.22, ease: "power2.out" },
          0.12
        )
        .to(
          riderRef.current,
          { x: travelX, duration: 1.55, ease: "power1.inOut" },
          0.28
        )
        .fromTo(
          progressRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 1.55, ease: "power1.inOut" },
          0.28
        )
        .to(
          overlayRef.current,
          {
            opacity: 0,
            yPercent: -4,
            duration: 0.42,
            ease: "power2.inOut",
          },
          1.88
        );
    }, overlayRef);

    return () => {
      ctx.revert();
    };
  }, []);

  function handleSkip() {
    tlRef.current?.kill();
    if (!overlayRef.current) {
      finishSplash();
      return;
    }
    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.22,
      ease: "power2.out",
      onComplete: finishSplash,
    });
  }

  if (!visible) return null;

  return (
    <div
      id="fim-splash-overlay"
      ref={overlayRef}
      role="status"
      aria-label="Loading FIM Logistics"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-fim-cream via-fim-cream to-fim-cream-alt fim-route-bg px-6"
    >
      {/* Skip Button */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute right-5 top-5 rounded-full border border-fim-border bg-white/90 px-3.5 py-1.5 text-xs font-bold text-fim-muted shadow-sm transition hover:border-fim-forest hover:text-fim-forest"
      >
        Skip →
      </button>

      {/* Brand Lockup */}
      <div ref={logoRef} className="flex flex-col items-center text-center">
        <div className="rounded-3xl border border-fim-border/80 bg-white px-7 py-4 shadow-card">
          <Image
            src="/brand/fim-logo-lockup.png"
            alt="FIM Logistics"
            width={220}
            height={92}
            className="h-16 w-auto object-contain sm:h-20"
            priority
          />
        </div>
        <p
          ref={taglineRef}
          className="mt-4 text-xs font-extrabold uppercase tracking-[0.2em] text-fim-forest"
        >
          We&apos;re Here To Move What Matters
        </p>
        <p className="mt-1 text-xs font-semibold text-fim-gold-deep">
          Pickups • Deliveries • Drop-offs · Ibadan
        </p>
      </div>

      {/* Animated Rider Road Track */}
      <div
        ref={riderTrackRef}
        className="relative mt-10 w-full max-w-md overflow-hidden pt-2 pb-5"
      >
        {/* Moving FIM Dispatch Rider SVG */}
        <div
          ref={riderRef}
          className="relative z-10 w-28 will-change-transform"
        >
          <svg
            viewBox="0 0 130 78"
            className="h-auto w-28 drop-shadow-sm"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Speed wind streaks */}
            <line
              className="fim-streak"
              x1="4"
              y1="30"
              x2="18"
              y2="30"
              stroke="#D3BB82"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              className="fim-streak"
              x1="0"
              y1="40"
              x2="14"
              y2="40"
              stroke="#10513D"
              strokeWidth="2"
              strokeLinecap="round"
              strokeOpacity="0.45"
            />

            {/* Bike & Rider Body (subtle bounce group) */}
            <g ref={bikeBodyRef}>
              {/* Champagne Gold Dispatch Box */}
              <rect
                x="22"
                y="26"
                width="26"
                height="22"
                rx="3.5"
                fill="#D3BB82"
                stroke="#10513D"
                strokeWidth="2.2"
              />
              <rect x="23" y="34" width="24" height="5" fill="#10513D" />

              {/* Rear Rack & Exhaust */}
              <path
                d="M32 52 L54 50 L62 56 L36 58 Z"
                fill="#E6E3D6"
                stroke="#10513D"
                strokeWidth="1.8"
              />

              {/* Motorcycle Frame */}
              <path
                d="M42 52 L60 39 L84 39 L98 54 L66 56 Z"
                fill="#10513D"
              />
              {/* Front Fairing & Windshield */}
              <path
                d="M82 32 L96 36 L104 48 L88 48 Z"
                fill="#0B3D2E"
              />
              {/* Headlight glow */}
              <ellipse cx="102" cy="40" rx="3" ry="4" fill="#FFF3C4" />
              <path d="M105 37 L122 33 L122 47 L105 43 Z" fill="#D3BB82" fillOpacity="0.24" />

              {/* Rider Torso (Forest Green Jacket) */}
              <path
                d="M55 24 C61 20 70 21 75 27 L86 33 L82 38 L70 34 L67 46 L54 46 Z"
                fill="#10513D"
                stroke="#0B3D2E"
                strokeWidth="1.5"
              />
              {/* Rider Gold Stripe */}
              <path d="M60 27 L67 36" stroke="#D3BB82" strokeWidth="2.2" strokeLinecap="round" />

              {/* Rider Leg & Boot */}
              <path
                d="M58 45 L71 48 L70 57 L64 57 L64 51 L55 50 Z"
                fill="#16211D"
              />

              {/* Rider Head & Cap */}
              <circle cx="68" cy="16" r="6.5" fill="#E8C7A0" stroke="#16211D" strokeWidth="1.5" />
              <path d="M61 14 C62 8 73 7 76 13 L81 14 L61 15 Z" fill="#10513D" />
            </g>

            {/* Rear Wheel */}
            <g className="fim-wheel">
              <circle cx="42" cy="60" r="12" fill="#16211D" stroke="#10513D" strokeWidth="2.5" />
              <circle cx="42" cy="60" r="5" fill="#FDFEF8" />
              <line x1="42" y1="50" x2="42" y2="70" stroke="#D3BB82" strokeWidth="1.6" />
              <line x1="32" y1="60" x2="52" y2="60" stroke="#D3BB82" strokeWidth="1.6" />
            </g>

            {/* Front Wheel */}
            <g className="fim-wheel">
              <circle cx="96" cy="60" r="12" fill="#16211D" stroke="#10513D" strokeWidth="2.5" />
              <circle cx="96" cy="60" r="5" fill="#FDFEF8" />
              <line x1="96" y1="50" x2="96" y2="70" stroke="#D3BB82" strokeWidth="1.6" />
              <line x1="86" y1="60" x2="106" y2="60" stroke="#D3BB82" strokeWidth="1.6" />
            </g>
          </svg>
        </div>

        {/* Road & Animated Route Progress Line */}
        <div className="relative -mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fim-border/80">
          <div
            ref={progressRef}
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-fim-forest via-fim-forest to-fim-gold will-change-transform"
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-fim-muted">
          <span className="inline-flex items-center gap-1 text-fim-forest">
            <span className="h-2 w-2 rounded-full bg-fim-forest" /> Pickup
          </span>
          <span className="tracking-wider uppercase text-[10px] text-fim-muted/80">
            Fast · Safe · Reliable
          </span>
          <span className="inline-flex items-center gap-1 text-fim-gold-deep">
            Drop-off <span className="h-2 w-2 rounded-full bg-fim-gold-deep" />
          </span>
        </div>
      </div>
    </div>
  );
}
