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

    const ctx = gsap.context(() => {
      // 1. Staggered Hero Entrance
      gsap.from("[data-gsap='hero-item']", {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      // 2. 3D Stage Entrance
      gsap.from("[data-gsap='hero-stage']", {
        y: 26,
        opacity: 0,
        scale: 0.96,
        duration: 0.85,
        delay: 0.18,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });

      // 3. Scroll-Triggered Section Card Reveals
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

    return () => ctx.revert();
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
