"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Search, ArrowRight } from "lucide-react";

export function TrackingLookupForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!/^FIM-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
      setError("Please enter a valid tracking code (e.g. FIM-7K9P-24XQ)");
      return;
    }
    setError("");
    router.push(`/track/${encodeURIComponent(normalized)}`);
  }

  return (
    <div className="w-full">
      <form
        onSubmit={handleSubmit}
        className={`flex flex-col gap-2 sm:flex-row ${
          compact ? "" : "rounded-2xl border border-fim-border bg-white p-2 shadow-card"
        }`}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fim-muted" />
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              if (error) setError("");
            }}
            placeholder="Enter your tracking code"
            className="w-full rounded-xl border border-fim-border bg-fim-cream py-3 pl-10 pr-4 text-sm font-semibold uppercase tracking-wider text-fim-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-fim-muted/70 focus:border-fim-forest focus:bg-white focus:outline-none focus:ring-2 focus:ring-fim-forest/15"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-fim-forest px-5 py-3 text-sm font-bold text-fim-cream transition hover:bg-fim-forest-dark"
        >
          Track Delivery
          <ArrowRight className="h-4 w-4 text-fim-gold" />
        </button>
      </form>

      {error && <p className="mt-2 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}
