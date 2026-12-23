"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LiveIbadanMap } from "@/components/LiveIbadanMap";
import { formatNaira } from "@/lib/ibadan-zones";
import { ORDER_STATUS_META, OrderStatus, PublicTrackingView } from "@/lib/types";

const STEPPER_ORDER: OrderStatus[] = [
  "pending",
  "assigned",
  "en_route_pickup",
  "picked_up",
  "in_transit",
  "delivered",
];

export default function LiveTrackingPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code || "").toUpperCase();

  const [data, setData] = useState<PublicTrackingView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState<string>("");

  const fetchTracking = useCallback(async () => {
    if (!code) return;
    try {
      const res = await fetch(`/api/track/${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Delivery not found.");
        setData(null);
      } else {
        setData(json.tracking as PublicTrackingView);
        setError("");
        setLastRefreshed(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      }
    } catch {
      setError("Could not reach tracking server. Retrying...");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    fetchTracking();
    const timer = setInterval(fetchTracking, 4000);
    return () => clearInterval(timer);
  }, [fetchTracking]);

  const currentStepIdx = data ? ORDER_STATUS_META[data.status].stepIndex : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1 bg-fim-cream py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/track"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-fim-muted hover:text-fim-forest"
            >
              <ArrowLeft className="h-4 w-4" /> Track another delivery
            </Link>
            <button
              type="button"
              onClick={fetchTracking}
              className="inline-flex items-center gap-1.5 rounded-lg border border-fim-border bg-white px-3 py-1.5 text-xs font-bold text-fim-forest hover:bg-fim-forest-soft"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {lastRefreshed ? `Updated ${lastRefreshed}` : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="rounded-3xl border border-fim-border bg-white p-12 text-center text-sm text-fim-muted">
              Loading live tracking for <strong className="font-mono text-fim-ink">{code}</strong>...
            </div>
          ) : error || !data ? (
            <div className="mx-auto max-w-lg rounded-3xl border border-red-200 bg-white p-8 text-center shadow-card">
              <AlertTriangle className="mx-auto h-10 w-10 text-red-600" />
              <h1 className="mt-3 text-xl font-extrabold text-fim-ink">Tracking Not Found</h1>
              <p className="mt-2 text-sm text-fim-muted">{error}</p>
              <Link
                href="/track"
                className="mt-5 inline-flex items-center rounded-xl bg-fim-forest px-5 py-2.5 text-sm font-bold text-fim-cream"
              >
                Try Another Code
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left: Live Map + Rider Banner */}
              <div className="space-y-5 lg:col-span-7">
                <div className="rounded-3xl border border-fim-border bg-white p-5 shadow-card">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-fim-muted">
                        {data.trackingCode}
                      </span>
                      <h1 className="text-xl font-extrabold text-fim-ink sm:text-2xl">
                        {ORDER_STATUS_META[data.status].label}
                      </h1>
                    </div>
                    {data.liveTrackingActive ? (
                      <span className="inline-flex items-center gap-2 rounded-full bg-fim-forest px-3.5 py-1.5 text-xs font-bold text-fim-cream">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-fim-gold" />
                        Live GPS Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-fim-cream-alt border border-fim-border px-3 py-1.5 text-xs font-bold text-fim-muted">
                        {data.status === "delivered"
                          ? "Trip Completed · GPS Closed"
                          : "Awaiting Rider Departure"}
                      </span>
                    )}
                  </div>

                  <LiveIbadanMap
                    pickup={data.pickupCoords}
                    pickupLabel={`${data.pickupZoneName} (${data.pickupLandmark})`}
                    dropoff={data.dropoffCoords}
                    dropoffLabel={`${data.dropoffZoneName} (${data.dropoffLandmark})`}
                    riderLocation={data.rider?.currentLocation ?? null}
                    riderLabel={
                      data.rider
                        ? `${data.rider.firstName} · ${data.rider.plateNumber}`
                        : "FIM Rider"
                    }
                    heightClass="h-[380px]"
                  />

                  {/* Route Summary */}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-fim-border bg-fim-cream/70 p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-fim-forest">
                        <MapPin className="h-3.5 w-3.5" /> Pickup Area
                      </p>
                      <p className="mt-1 text-sm font-bold text-fim-ink">{data.pickupZoneName}</p>
                      <p className="text-xs text-fim-muted">{data.pickupLandmark}</p>
                    </div>
                    <div className="rounded-2xl border border-fim-border bg-fim-gold-soft/60 p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-fim-gold-deep">
                        <MapPin className="h-3.5 w-3.5" /> Drop-off Area
                      </p>
                      <p className="mt-1 text-sm font-bold text-fim-ink">{data.dropoffZoneName}</p>
                      <p className="text-xs text-fim-muted">{data.dropoffLandmark}</p>
                    </div>
                  </div>
                </div>

                {/* Rider Info Card */}
                {data.rider && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-fim-border bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fim-forest text-fim-gold">
                        <Bike className="h-6 w-6" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-fim-muted">Assigned FIM Rider</p>
                        <p className="text-base font-extrabold text-fim-ink">
                          {data.rider.firstName} ·{" "}
                          <span className="font-mono text-sm text-fim-forest">
                            {data.rider.plateNumber}
                          </span>
                        </p>
                        <p className="text-xs text-fim-muted">
                          Verified Dispatch {data.rider.vehicleType === "bike" ? "Bike" : "Van"} ·{" "}
                          {data.rider.maskedPhone}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-fim-muted">Quoted Fee</p>
                      <p className="text-lg font-extrabold text-fim-forest">
                        {formatNaira(data.quotedFeeNgn)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Milestone Stepper & Audit Timeline */}
              <div className="space-y-5 lg:col-span-5">
                <div className="rounded-3xl border border-fim-border bg-white p-6 shadow-card">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-fim-ink">
                    <Navigation className="h-4 w-4 text-fim-forest" /> Delivery Progress
                  </h2>
                  <p className="mt-1 text-xs text-fim-muted">
                    {ORDER_STATUS_META[data.status].description}
                  </p>

                  <ol className="mt-6 space-y-4">
                    {STEPPER_ORDER.map((step, idx) => {
                      const done = currentStepIdx >= idx && data.status !== "cancelled";
                      const active = currentStepIdx === idx && data.status !== "cancelled";
                      const ev = [...data.events].reverse().find((e) => e.status === step);
                      return (
                        <li key={step} className="flex items-start gap-3.5">
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              done
                                ? "bg-fim-forest text-fim-cream"
                                : "border border-fim-border bg-fim-cream text-fim-muted"
                            } ${active ? "ring-4 ring-fim-forest/20" : ""}`}
                          >
                            {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                          </span>
                          <div className="flex-1">
                            <p
                              className={`text-sm font-bold ${
                                done ? "text-fim-ink" : "text-fim-muted"
                              }`}
                            >
                              {ORDER_STATUS_META[step].label}
                            </p>
                            {ev && (
                              <p className="mt-0.5 text-xs text-fim-muted">
                                {ev.note} ·{" "}
                                <span className="font-medium">
                                  {new Date(ev.createdAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* Privacy Notice */}
                <div className="rounded-2xl border border-fim-border bg-fim-cream-alt p-4 text-xs text-fim-muted">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-fim-forest" />
                    <div>
                      <p className="font-bold text-fim-ink">Privacy-Protected View</p>
                      <p className="mt-0.5 leading-relaxed">
                        Sender ({data.senderMaskedPhone}) &amp; Recipient (
                        {data.recipientMaskedPhone}) phone numbers and exact house numbers are
                        masked. Live GPS automatically disconnects upon delivery.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-fim-border bg-white px-4 py-3 text-xs text-fim-muted">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-fim-gold-deep" /> Est. Distance:{" "}
                    <strong className="text-fim-ink">{data.estimatedDistanceKm} km</strong>
                  </span>
                  <span>
                    ETA: <strong className="text-fim-ink">~{data.estimatedEtaMinutes} mins</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
