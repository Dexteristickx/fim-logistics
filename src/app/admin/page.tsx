"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bike,
  CheckCircle2,
  Clock,
  ExternalLink,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { LiveIbadanMap } from "@/components/LiveIbadanMap";
import { formatNaira } from "@/lib/ibadan-zones";
import { ORDER_STATUS_META, OrderStatus, Coordinates } from "@/lib/types";

interface AdminOrder {
  id: string;
  trackingCode: string;
  serviceType: string;
  pickupZoneName: string;
  pickupAddress: string;
  pickupLandmark: string;
  dropoffZoneName: string;
  dropoffAddress: string;
  dropoffLandmark: string;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  packageDescription: string;
  quotedFeeNgn: number;
  paymentMethod: string;
  riderId: string | null;
  riderName: string | null;
  riderPlate: string | null;
  status: OrderStatus;
  createdAt: string;
}

interface AdminRider {
  id: string;
  fullName: string;
  firstName: string;
  phone: string;
  plateNumber: string;
  vehicleType: "bike" | "van";
  status: "offline" | "available" | "on_trip";
  lastLocation: Coordinates;
  lastSeenAt: string;
}

export default function AdminDashboardPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState("dispatch@fimlogistics.ng");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [riders, setRiders] = useState<AdminRider[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  // Add rider form
  const [showAddRider, setShowAddRider] = useState(false);
  const [newRiderName, setNewRiderName] = useState("");
  const [newRiderPhone, setNewRiderPhone] = useState("");
  const [newRiderPin, setNewRiderPin] = useState("");
  const [newRiderPlate, setNewRiderPlate] = useState("");

  const loadDashboard = useCallback(async () => {
    const [oRes, rRes] = await Promise.all([
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/admin/riders", { cache: "no-store" }),
    ]);
    if (oRes.status === 401 || rRes.status === 401) {
      setAuthenticated(false);
      return;
    }
    const oJson = await oRes.json();
    const rJson = await rRes.json();
    setOrders(oJson.orders || []);
    setRiders(rJson.riders || []);
  }, []);

  useEffect(() => {
    async function check() {
      try {
        const res = await fetch("/api/auth/admin", { cache: "no-store" });
        const json = await res.json();
        if (json.authenticated && (json.session?.role === "admin" || json.session?.role === "dispatcher")) {
          setAuthenticated(true);
          await loadDashboard();
        }
      } finally {
        setCheckingAuth(false);
      }
    }
    check();
  }, [loadDashboard]);

  useEffect(() => {
    if (!authenticated) return;
    const t = setInterval(loadDashboard, 6000);
    return () => clearInterval(t);
  }, [authenticated, loadDashboard]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/auth/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) {
      setLoginError(json.error || "Login failed");
      return;
    }
    setAuthenticated(true);
    setPassword("");
    await loadDashboard();
  }

  async function handleLogout() {
    await fetch("/api/auth/admin", { method: "DELETE" });
    setAuthenticated(false);
    setOrders([]);
    setRiders([]);
  }

  async function assignRider(orderId: string, riderId: string) {
    if (!riderId) return;
    setBusyId(orderId);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ riderId }),
      });
      if (res.ok) {
        setFeedback("Rider assigned and logged in audit trail.");
        await loadDashboard();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    setBusyId(orderId);
    setFeedback("");
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, forceAdminOverride: true }),
      });
      if (res.ok) {
        setFeedback(`Order status updated to ${ORDER_STATUS_META[status].label}.`);
        await loadDashboard();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddRider(e: FormEvent) {
    e.preventDefault();
    setFeedback("");
    const res = await fetch("/api/admin/riders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: newRiderName,
        phone: newRiderPhone,
        pinCode: newRiderPin,
        plateNumber: newRiderPlate,
        vehicleType: "bike",
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || "Could not add rider.");
      return;
    }
    setNewRiderName("");
    setNewRiderPhone("");
    setNewRiderPin("");
    setNewRiderPlate("");
    setShowAddRider(false);
    setFeedback("New FIM rider added to fleet.");
    await loadDashboard();
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-fim-cream">
        <Navbar />
        <div className="p-16 text-center text-sm text-fim-muted">Checking dispatch session...</div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-fim-cream fim-route-bg">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="rounded-3xl border border-fim-border bg-white p-8 shadow-card">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-fim-forest text-fim-gold">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-fim-ink">
              FIM Dispatch Hub Login
            </h1>
            <p className="mt-1.5 text-xs text-fim-muted">
              Protected operations console for Ibadan dispatchers &amp; administrators.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-fim-muted">Admin Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/60 px-3.5 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-fim-muted">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/60 px-3.5 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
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
                Sign In to Dispatch Console
              </button>
            </form>

            <div className="mt-5 rounded-xl bg-fim-cream-alt p-3 text-[11px] text-fim-muted">
              <strong>Local Demo Default:</strong> <code>dispatch@fimlogistics.ng</code> /{" "}
              <code>ChangeMe!Fim2026</code> (override via <code>.env.local</code> in production).
            </div>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const activeCount = orders.filter((o) =>
    ["assigned", "en_route_pickup", "picked_up", "in_transit"].includes(o.status)
  ).length;
  const deliveredCount = orders.filter((o) => o.status === "delivered").length;
  const availableRiders = riders.filter((r) => r.status === "available").length;

  return (
    <div className="min-h-screen bg-fim-cream">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-fim-ink">Ibadan Dispatch Console</h1>
            <p className="text-xs text-fim-muted">
              Assign riders, monitor live fleet positions, and manage deliveries.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-fim-border bg-white px-3.5 py-2 text-xs font-bold text-fim-forest hover:bg-fim-forest-soft"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowAddRider((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-fim-forest px-3.5 py-2 text-xs font-bold text-fim-cream hover:bg-fim-forest-dark"
            >
              <Plus className="h-3.5 w-3.5 text-fim-gold" /> Add Rider
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-fim-border bg-white px-3.5 py-2 text-xs font-bold text-fim-muted hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mt-4 rounded-xl border border-fim-forest/25 bg-fim-forest-soft px-4 py-2.5 text-xs font-bold text-fim-forest">
            {feedback}
          </div>
        )}

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Pending Queue", value: pendingCount, icon: Clock, accent: "text-fim-gold-deep" },
            { label: "Active Trips", value: activeCount, icon: Bike, accent: "text-fim-forest" },
            { label: "Delivered", value: deliveredCount, icon: CheckCircle2, accent: "text-emerald-700" },
            { label: "Available Riders", value: `${availableRiders}/${riders.length}`, icon: UserCheck, accent: "text-fim-forest" },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-2xl border border-fim-border bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-fim-muted">{kpi.label}</span>
                <kpi.icon className={`h-4 w-4 ${kpi.accent}`} />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-fim-ink">{kpi.value}</p>
            </div>
          ))}
        </div>

        {/* Add Rider Drawer */}
        {showAddRider && (
          <form
            onSubmit={handleAddRider}
            className="mt-5 grid gap-3 rounded-2xl border border-fim-border bg-white p-5 shadow-card sm:grid-cols-5"
          >
            <input
              required
              value={newRiderName}
              onChange={(e) => setNewRiderName(e.target.value)}
              placeholder="Rider Full Name"
              className="rounded-xl border border-fim-border px-3 py-2 text-sm"
            />
            <input
              required
              value={newRiderPhone}
              onChange={(e) => setNewRiderPhone(e.target.value)}
              placeholder="Phone (0803...)"
              className="rounded-xl border border-fim-border px-3 py-2 text-sm"
            />
            <input
              required
              value={newRiderPlate}
              onChange={(e) => setNewRiderPlate(e.target.value.toUpperCase())}
              placeholder="Plate (OYO-123-FIM)"
              className="rounded-xl border border-fim-border px-3 py-2 text-sm uppercase"
            />
            <input
              required
              maxLength={4}
              value={newRiderPin}
              onChange={(e) => setNewRiderPin(e.target.value)}
              placeholder="4-Digit PIN"
              className="rounded-xl border border-fim-border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-fim-forest px-4 py-2 text-sm font-bold text-fim-cream hover:bg-fim-forest-dark"
            >
              Save Rider
            </button>
          </form>
        )}

        {/* Fleet Map */}
        <div className="mt-6 rounded-3xl border border-fim-border bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-fim-ink">
              <MapPin className="h-4 w-4 text-fim-forest" /> Live Ibadan Fleet Map
            </h2>
            <span className="text-xs text-fim-muted">{riders.length} registered riders</span>
          </div>
          <LiveIbadanMap
            fleetPins={riders.map((r) => ({
              id: r.id,
              label: `${r.fullName} (${r.plateNumber})`,
              status: r.status,
              coords: r.lastLocation,
            }))}
            heightClass="h-[290px]"
          />
        </div>

        {/* Orders List */}
        <div className="mt-8 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-fim-ink">
            <Package className="h-4 w-4 text-fim-forest" /> Dispatch Orders ({orders.length})
          </h2>

          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-fim-border bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-fim-forest">
                      {order.trackingCode}
                    </span>
                    <span className="rounded-full bg-fim-forest-soft px-2.5 py-0.5 text-[11px] font-bold text-fim-forest">
                      {ORDER_STATUS_META[order.status].label}
                    </span>
                    <span className="text-xs font-bold text-fim-ink">
                      {formatNaira(order.quotedFeeNgn)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-fim-muted">
                    {order.packageDescription} · Placed{" "}
                    {new Date(order.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <Link
                  href={`/track/${order.trackingCode}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-bold text-fim-forest hover:underline"
                >
                  Public Tracking <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-fim-cream p-3 border border-fim-border/60">
                  <p className="font-bold text-fim-forest">
                    Pickup: {order.pickupZoneName} ({order.pickupLandmark})
                  </p>
                  <p className="mt-0.5 text-fim-muted">{order.pickupAddress}</p>
                  <p className="mt-1 font-semibold text-fim-ink">
                    Sender: {order.senderName} · {order.senderPhone}
                  </p>
                </div>
                <div className="rounded-xl bg-fim-gold-soft/50 p-3 border border-fim-border/60">
                  <p className="font-bold text-fim-gold-deep">
                    Drop-off: {order.dropoffZoneName} ({order.dropoffLandmark})
                  </p>
                  <p className="mt-0.5 text-fim-muted">{order.dropoffAddress}</p>
                  <p className="mt-1 font-semibold text-fim-ink">
                    Recipient: {order.recipientName} · {order.recipientPhone}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-fim-border pt-3.5">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-fim-muted">Assign Rider:</label>
                  <select
                    disabled={busyId === order.id}
                    value={order.riderId ?? ""}
                    onChange={(e) => assignRider(order.id, e.target.value)}
                    className="rounded-lg border border-fim-border bg-fim-cream px-2.5 py-1.5 text-xs font-semibold text-fim-ink"
                  >
                    <option value="">Unassigned</option>
                    {riders.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.fullName} ({r.plateNumber}) · {r.status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(["en_route_pickup", "picked_up", "in_transit", "delivered", "cancelled"] as OrderStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={busyId === order.id || order.status === st}
                        onClick={() => updateStatus(order.id, st)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          order.status === st
                            ? "bg-fim-forest text-fim-cream"
                            : "border border-fim-border bg-white text-fim-muted hover:border-fim-forest hover:text-fim-forest"
                        }`}
                      >
                        {ORDER_STATUS_META[st].shortLabel}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
