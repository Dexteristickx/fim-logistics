"use client";

import { ReactNode, useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function HomeMotionWrapper({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    const splashActive = document.documentElement.dataset.fimSplash === "active";
    let heroTimeline: gsap.core.Timeline | null = null;
    let fallbackTimer: number | null = null;

    const ctx = gsap.context(() => {
      // 1. Staggered Hero Entrance (waits for splash handoff if splash is active)
      heroTimeline = gsap.timeline({ paused: splashActive });
      heroTimeline
        .from("[data-gsap='hero-item']", {
          y: 22,
          opacity: 0,
          duration: 0.7,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform,opacity",
        })
        .from(
          "[data-gsap='hero-stage']",
          {
            y: 26,
            opacity: 0,
            scale: 0.96,
            duration: 0.85,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
          0.18
        );

      // 2. Scroll-Triggered Section Card Reveals
      const groups = gsap.utils.toArray<HTMLElement>("[data-gsap='reveal-group']");
      groups.forEach((group) => {
        const cards = group.querySelectorAll("[data-gsap='reveal-card']");
        if (cards.length === 0) return;

        gsap.from(cards, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: group,
            start: "top 84%",
            once: true,
          },
        });
      });
    }, root);

    const onSplashDone = () => {
      heroTimeline?.play();
    };

    if (splashActive) {
      window.addEventListener("fim:splash-done", onSplashDone, { once: true });
      fallbackTimer = window.setTimeout(onSplashDone, 3200);
    }

    return () => {
      window.removeEventListener("fim:splash-done", onSplashDone);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      ctx.revert();
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
