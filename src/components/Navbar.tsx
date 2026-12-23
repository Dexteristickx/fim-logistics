"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Bike, MapPin, ShieldCheck } from "lucide-react";
import { useState } from "react";

const navLinks = [
  { href: "/request", label: "Request a Rider" },
  { href: "/track", label: "Track Delivery" },
  { href: "/rider", label: "Rider App" },
  { href: "/admin", label: "Dispatch Hub" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-fim-border/80 bg-fim-cream/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative h-9 w-16 shrink-0">
            <Image
              src="/brand/fim-logo-mark.png"
              alt="FIM Logistics Logo"
              fill
              sizes="64px"
              className="object-contain object-left"
              priority
            />
          </div>
          <div className="hidden sm:block leading-tight">
            <span className="block text-sm font-extrabold tracking-wide text-fim-forest">
              FIM LOGISTICS
            </span>
            <span className="flex items-center gap-1 text-[11px] font-medium text-fim-muted">
              <MapPin className="h-3 w-3 text-fim-gold-deep" /> Ibadan Dispatch
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-fim-forest-soft text-fim-forest"
                    : "text-fim-muted hover:bg-fim-cream-alt hover:text-fim-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/request"
            className="ml-3 inline-flex items-center gap-2 rounded-xl bg-fim-forest px-4 py-2.5 text-sm font-semibold text-fim-cream shadow-sm transition hover:bg-fim-forest-dark"
          >
            <Bike className="h-4 w-4 text-fim-gold" />
            Book Dispatch
          </Link>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg border border-fim-border bg-white p-2 text-fim-forest md:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-fim-border bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-fim-ink hover:bg-fim-forest-soft hover:text-fim-forest"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-2 rounded-xl bg-fim-cream-alt px-3.5 py-2.5 text-xs text-fim-muted">
              <ShieldCheck className="h-4 w-4 text-fim-forest shrink-0" />
              <span>Encrypted tracking &amp; PIN-verified deliveries across Ibadan.</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
