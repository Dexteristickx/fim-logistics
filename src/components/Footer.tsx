import Image from "next/image";
import Link from "next/link";
import { MapPin, ShieldCheck, Clock } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-fim-border bg-fim-forest-dark text-fim-cream">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <div className="inline-flex rounded-2xl bg-fim-cream px-4 py-2.5">
              <Image
                src="/brand/fim-logo-lockup.png"
                alt="FIM Logistics"
                width={150}
                height={62}
                className="h-11 w-auto object-contain"
              />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-fim-cream/80">
              We&apos;re here to move what matters. Fast, safe, and reliable pickups,
              deliveries, and drop-offs across every major zone in Ibadan.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-fim-gold">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-fim-cream/85">
              <li>
                <Link href="/request" className="hover:text-fim-gold transition">
                  Request a Rider
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-fim-gold transition">
                  Track a Delivery
                </Link>
              </li>
              <li>
                <Link href="/rider" className="hover:text-fim-gold transition">
                  Rider Portal
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-fim-gold transition">
                  Dispatch Console
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-fim-gold">
              Service Areas &amp; Hours
            </h3>
            <ul className="mt-3 space-y-3 text-sm text-fim-cream/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-fim-gold" />
                <span>Bodija, Ring Road, Akobo, UI, Challenge, Jericho, Dugbe, Oluyole &amp; across Ibadan.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-fim-gold" />
                <span>Mon to Sat, 7:30 AM to 7:30 PM</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fim-gold" />
                <span>PIN-confirmed handoff on every delivery.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-fim-cream/65 sm:flex-row">
          <p>© {new Date().getFullYear()} FIM Logistics. All rights reserved.</p>
          <p>Fast. Safe. Reliable.</p>
        </div>
      </div>
    </footer>
  );
}
