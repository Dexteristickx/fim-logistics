import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TrackingLookupForm } from "@/components/TrackingLookupForm";
import { Navigation, ShieldCheck } from "lucide-react";

export default function TrackIndexPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-fim-cream fim-route-bg py-16">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <div className="rounded-3xl border border-fim-border bg-white p-7 shadow-card sm:p-10">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-fim-forest-soft text-fim-forest">
              <Navigation className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-fim-ink sm:text-3xl">
              Track Your Delivery Movement
            </h1>
            <p className="mt-2 text-sm text-fim-muted">
              Enter your FIM Logistics tracking code to view live rider GPS movement and
              timestamped delivery milestones.
            </p>

            <div className="mt-6">
              <TrackingLookupForm compact />
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-2xl bg-fim-cream-alt p-4 text-xs text-fim-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fim-forest" />
              <span>
                Tracking links use non-guessable codes and mask customer phone numbers &amp;
                exact street numbers for your privacy.
              </span>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
