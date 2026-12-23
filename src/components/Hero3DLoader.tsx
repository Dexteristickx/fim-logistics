"use client";

import dynamic from "next/dynamic";
import Image from "next/image";

const FimHero3DScene = dynamic(
  () => import("./FimHero3DScene").then((m) => m.FimHero3DScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[370px] flex-col items-center justify-center rounded-3xl border border-fim-border bg-gradient-to-b from-white via-fim-cream to-fim-cream-alt p-8 shadow-card sm:h-[420px]">
        <Image
          src="/brand/fim-logo-lockup.png"
          alt="FIM Logistics"
          width={200}
          height={82}
          className="h-16 w-auto animate-pulse object-contain"
          priority
        />
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-fim-muted">
          Loading Interactive 3D Route...
        </p>
      </div>
    ),
  }
);

export function Hero3DLoader() {
  return <FimHero3DScene />;
}
