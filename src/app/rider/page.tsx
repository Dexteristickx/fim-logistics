"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bike,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  Phone,
  Radio,
  RefreshCw,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { formatNaira } from "@/lib/ibadan-zones";
import {
  ACTIVE_LIVE_GPS_STATUSES,
  Coordinates,
  ORDER_STATUS_META,
  OrderStatus,
} from "@/lib/types";

interface RiderJob {
  id: string;
  trackingCode: string;
  pickupZoneName: string;
  pickupAddress: string;
  pickupLandmark: string;
  pickupCoords: Coordinates;
  dropoffZoneName: string;
  dropoffAddress: string;
  dropoffLandmark: string;
  dropoffCoords: Coordinates;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  packageDescription: string;
  quotedFeeNgn: number;
  paymentMethod: string;
  status: OrderStatus;
}

interface RiderProfile {
  id: string;
  fullName: string;
  plateNumber: string;
  status: string;
  lastLocation: Coordinates;
}

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; cta: string }>> = {
  assigned: { status: "en_route_pickup", cta: "Start Trip to Pickup" },
  en_route_pickup: { status: "picked_up", cta: "Confirm Package Picked Up" },
  picked_up: { status: "in_transit", cta: "Mark In Transit to Drop-off" },
  in_transit: { status: "delivered", cta: "Complete Delivery (Enter PIN)" },
};

export default function RiderPortalPage() {
  const [rider, setRider] = useState<RiderProfile | null>(null);
  const [jobs, setJobs] = useState<RiderJob[]>([]);
  const [loading, setLoading] = useState(true);

  // Login form
  const [phone, setPhone] = useState("08034561122");
  const [pinCode, setPinCode] = useState("");
  const [loginError, setLoginError] = useState("");

  // Action states
  const [actionMsg, setActionMsg] = useState("");
  const [actionErr, setActionErr] = useState("");
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [gpsOrderId, setGpsOrderId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const res = await fetch("/api/rider/jobs", { cache: "no-store" });
      if (res.status === 401) {
        setRider(null);
        setJobs([]);
        return;
      }
      const json = await res.json();
      setRider(json.rider || null);
      setJobs(json.jobs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined") {
        navigator.geolocation?.clearWatch(watchIdRef.current);
      }
    };
  }, [loadJobs]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/auth/rider", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, pinCode }),
    });
    const json = await res.json();
    if (!res.ok) {
      setLoginError(json.error || "Login failed");
      return;
    }
    setPinCode("");
    await loadJobs();
  }

  async function handleLogout() {
    stopGps();
    await fetch("/api/auth/admin", { method: "DELETE" });
    setRider(null);
    setJobs([]);
  }

  function stopGps() {
    if (watchIdRef.current !== null && typeof navigator !== "undefined") {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsOrderId(null);
  }

  function toggleLiveGps(orderId: string) {
    setActionErr("");
    if (gpsOrderId === orderId) {
      stopGps();
      setActionMsg("Live GPS streaming paused.");
      return;
    }

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setActionErr("Geolocation not supported on this device. Use Simulate Movement instead.");
      return;
    }

    stopGps();
    setGpsOrderId(orderId);
    setActionMsg("Live GPS active — sharing movement to customer tracking map.");

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        await fetch("/api/rider/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            heading: pos.coords.heading ?? 0,
          }),
        });
      },
      () => {
        setActionErr("Location permission denied or unavailable. You can still use Simulate Movement.");
        stopGps();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  async function simulateMovementStep(job: RiderJob) {
    if (!rider) return;
    setActionErr("");
    const target =
      job.status === "en_route_pickup" ? job.pickupCoords : job.dropoffCoords;
    const cur = rider.lastLocation;
    const nextLat = Number((cur.lat + (target.lat - cur.lat) * 0.25).toFixed(5));
    const nextLng = Number((cur.lng + (target.lng - cur.lng) * 0.25).toFixed(5));

    const res = await fetch("/api/rider/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: job.id, lat: nextLat, lng: nextLng }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionErr(json.error || "Could not send GPS ping.");
      return;
    }
    setActionMsg(
      `GPS updated (${nextLat}, ${nextLng}) — visible live on /track/${job.trackingCode}`
    );
    await loadJobs();
  }

  async function advanceStatus(job: RiderJob, nextStatus: OrderStatus) {
    setActionErr("");
    setActionMsg("");

    const deliveryPin = nextStatus === "delivered" ? pinInputs[job.id] || "" : undefined;
    const res = await fetch(`/api/orders/${job.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, deliveryPin }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionErr(json.error || "Status update failed.");
      return;
    }

    if (nextStatus === "delivered") {
      stopGps();
      setActionMsg(`Order ${job.trackingCode} delivered! Live GPS automatically closed.`);
    } else {
      setActionMsg(`Updated ${job.trackingCode} to ${ORDER_STATUS_META[nextStatus].label}.`);
    }
    await loadJobs();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-fim-cream">
        <Navbar />
        <div className="p-16 text-center text-sm text-fim-muted">Loading rider portal...</div>
      </div>
    );
  }

  if (!rider) {
    return (
      <div className="min-h-screen bg-fim-cream fim-route-bg">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-14">
          <div className="rounded-3xl border border-fim-border bg-white p-7 shadow-card">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-fim-forest text-fim-gold">
              <Bike className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-fim-ink">FIM Rider Portal</h1>
            <p className="mt-1 text-xs text-fim-muted">
              Sign in with your registered Ibadan rider phone number and 4-digit PIN.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-fim-muted">Rider Phone</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08034561122"
                  className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/60 px-3.5 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-fim-muted">4-Digit PIN</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="••••"
                  className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/60 px-3.5 py-2.5 text-sm tracking-[0.3em] focus:border-fim-forest focus:bg-white focus:outline-none"
                />
              </div>

              {loginError && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-fim-forest py-3 text-sm font-bold text-fim-cream hover:bg-fim-forest-dark transition"
              >
                Sign In to Rider App
              </button>
            </form>

            <div className="mt-5 rounded-xl bg-fim-cream-alt p-3 text-[11px] text-fim-muted">
              <strong>Demo Rider:</strong> Phone <code>08034561122</code> · PIN <code>1234</code>{" "}
              (assigned to live demo order <code>FIM-DEMO-2026</code>, Recipient Delivery PIN:{" "}
              <code>4829</code>).
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-fim-cream pb-16">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <div className="flex items-center justify-between rounded-2xl bg-fim-forest p-4 text-fim-cream shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-fim-gold">
              <Bike className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-base font-extrabold">{rider.fullName}</h1>
              <p className="font-mono text-xs text-fim-gold">{rider.plateNumber}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadJobs}
              className="rounded-lg bg-white/10 p-2 text-fim-cream hover:bg-white/20"
              aria-label="Refresh jobs"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-white/10 p-2 text-fim-cream hover:bg-red-600/80"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {actionMsg && (
          <div className="mt-4 rounded-xl border border-fim-forest/25 bg-fim-forest-soft px-4 py-2.5 text-xs font-bold text-fim-forest">
            {actionMsg}
          </div>
        )}
        {actionErr && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700">
            {actionErr}
          </div>
        )}

        <h2 className="mt-6 text-sm font-extrabold uppercase tracking-wider text-fim-muted">
          Assigned Jobs ({jobs.length})
        </h2>

        {jobs.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-fim-border bg-white p-8 text-center text-sm text-fim-muted">
            No active dispatch jobs assigned right now. Stay online—new Ibadan orders will appear
            here.
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            {jobs.map((job) => {
              const next = NEXT_STATUS[job.status];
              const canStreamGps = ACTIVE_LIVE_GPS_STATUSES.includes(job.status);

              return (
                <div
                  key={job.id}
                  className="rounded-3xl border border-fim-border bg-white p-5 shadow-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-extrabold text-fim-forest">
                        {job.trackingCode}
                      </span>
                      <span className="ml-2 rounded-full bg-fim-forest-soft px-2.5 py-0.5 text-[11px] font-bold text-fim-forest">
                        {ORDER_STATUS_META[job.status].label}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-fim-ink">
                      {formatNaira(job.quotedFeeNgn)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-fim-muted">{job.packageDescription}</p>

                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="rounded-xl bg-fim-cream p-3 border border-fim-border/70">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 font-bold text-fim-forest">
                          <MapPin className="h-3.5 w-3.5" /> Pickup · {job.pickupZoneName}
                        </span>
                        <a
                          href={`tel:${job.senderPhone}`}
                          className="inline-flex items-center gap-1 font-bold text-fim-forest underline"
                        >
                          <Phone className="h-3 w-3" /> {job.senderName}
                        </a>
                      </div>
                      <p className="mt-1 text-fim-ink">{job.pickupAddress}</p>
                      <p className="text-fim-muted">Landmark: {job.pickupLandmark}</p>
                    </div>

                    <div className="rounded-xl bg-fim-gold-soft/60 p-3 border border-fim-border/70">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 font-bold text-fim-gold-deep">
                          <MapPin className="h-3.5 w-3.5" /> Drop-off · {job.dropoffZoneName}
                        </span>
                        <a
                          href={`tel:${job.recipientPhone}`}
                          className="inline-flex items-center gap-1 font-bold text-fim-ink underline"
                        >
                          <Phone className="h-3 w-3" /> {job.recipientName}
                        </a>
                      </div>
                      <p className="mt-1 text-fim-ink">{job.dropoffAddress}</p>
                      <p className="text-fim-muted">Landmark: {job.dropoffLandmark}</p>
                    </div>
                  </div>

                  {/* Live GPS Controls */}
                  {canStreamGps && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-fim-cream-alt p-3">
                      <button
                        type="button"
                        onClick={() => toggleLiveGps(job.id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                          gpsOrderId === job.id
                            ? "bg-red-600 text-white"
                            : "bg-fim-forest text-fim-cream hover:bg-fim-forest-dark"
                        }`}
                      >
                        <Radio className="h-3.5 w-3.5" />
                        {gpsOrderId === job.id ? "Stop Live GPS" : "Stream Real GPS"}
                      </button>
                      <button
                        type="button"
                        onClick={() => simulateMovementStep(job)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-fim-forest/30 bg-white px-3 py-2 text-xs font-bold text-fim-forest hover:bg-fim-forest-soft"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Simulate Movement
                      </button>
                      <Link
                        href={`/track/${job.trackingCode}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-fim-muted hover:text-fim-forest"
                      >
                        Map <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  )}

                  {/* Status Progression + 4-Digit Delivery PIN */}
                  {next && (
                    <div className="mt-4 space-y-2.5 border-t border-fim-border pt-4">
                      {next.status === "delivered" && (
                        <div>
                          <label className="flex items-center gap-1.5 text-xs font-bold text-fim-ink">
                            <KeyRound className="h-3.5 w-3.5 text-fim-gold-deep" />
                            Recipient 4-Digit Delivery PIN
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={pinInputs[job.id] || ""}
                            onChange={(e) =>
                              setPinInputs((prev) => ({ ...prev, [job.id]: e.target.value }))
                            }
                            placeholder="Ask recipient for 4-digit PIN"
                            className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream px-3.5 py-2.5 font-mono text-sm tracking-[0.25em] focus:border-fim-forest focus:bg-white focus:outline-none"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => advanceStatus(job, next.status)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-fim-forest py-3 text-sm font-bold text-fim-cream hover:bg-fim-forest-dark transition"
                      >
                        <CheckCircle2 className="h-4 w-4 text-fim-gold" />
                        {next.cta}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
