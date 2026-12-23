"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bike,
  CheckCircle2,
  Copy,
  MapPin,
  Navigation,
  Package,
  ShieldCheck,
  MessageCircle,
  ArrowRight,
  KeyRound,
  Zap,
  Clock,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LiveIbadanMap } from "@/components/LiveIbadanMap";
import {
  IBADAN_ZONES,
  calculateDeliveryQuote,
  formatNaira,
  getDefaultPricingConfig,
  getZoneById,
} from "@/lib/ibadan-zones";
import {
  Coordinates,
  DeliverySpeed,
  PackageSize,
  PaymentMethod,
  PricingConfig,
  ServiceType,
} from "@/lib/types";

interface BookingConfirmation {
  trackingCode: string;
  deliveryPin: string;
  quotedFeeNgn: number;
  estimatedDistanceKm: number;
  estimatedEtaMinutes: number;
}

export default function RequestRiderPage() {
  const [serviceType, setServiceType] = useState<ServiceType>("delivery");
  const [pickupZoneId, setPickupZoneId] = useState("bodija");
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupLandmark, setPickupLandmark] = useState("");
  const [pickupCoords, setPickupCoords] = useState<Coordinates | undefined>(undefined);

  const [dropoffZoneId, setDropoffZoneId] = useState("ring-road");
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [dropoffLandmark, setDropoffLandmark] = useState("");
  const [dropoffCoords, setDropoffCoords] = useState<Coordinates | undefined>(undefined);

  const [pinMode, setPinMode] = useState<"pickup" | "dropoff">("pickup");

  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [packageDescription, setPackageDescription] = useState("");
  const [packageSize, setPackageSize] = useState<PackageSize>("small");
  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pay_on_pickup");
  const [pricing, setPricing] = useState<PricingConfig>(() => getDefaultPricingConfig());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/pricing", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.pricing) setPricing(d.pricing as PricingConfig);
      })
      .catch(() => {
        // Keep default Ibadan pricing if offline
      });
  }, []);

  const effectivePickup = useMemo(() => {
    const z = getZoneById(pickupZoneId) ?? IBADAN_ZONES[0];
    return pickupCoords ?? { lat: z.lat, lng: z.lng };
  }, [pickupZoneId, pickupCoords]);

  const effectiveDropoff = useMemo(() => {
    const z = getZoneById(dropoffZoneId) ?? IBADAN_ZONES[5];
    return dropoffCoords ?? { lat: z.lat, lng: z.lng };
  }, [dropoffZoneId, dropoffCoords]);

  const quote = useMemo(
    () =>
      calculateDeliveryQuote({
        pickupZoneId,
        dropoffZoneId,
        pickupCoords: effectivePickup,
        dropoffCoords: effectiveDropoff,
        packageSize,
        serviceType,
        deliverySpeed,
        pricing,
      }),
    [
      pickupZoneId,
      dropoffZoneId,
      effectivePickup,
      effectiveDropoff,
      packageSize,
      serviceType,
      deliverySpeed,
      pricing,
    ]
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType,
          pickupZoneId,
          pickupAddress,
          pickupLandmark,
          pickupCoords: effectivePickup,
          dropoffZoneId,
          dropoffAddress,
          dropoffLandmark,
          dropoffCoords: effectiveDropoff,
          senderName,
          senderPhone,
          recipientName,
          recipientPhone,
          packageDescription,
          packageSize,
          deliverySpeed,
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const firstFieldError = data.details
          ? Object.values(data.details).flat()[0]
          : null;
        setError(String(firstFieldError || data.error || "Could not submit request."));
        setSubmitting(false);
        return;
      }

      setConfirmation(data as BookingConfirmation);
    } catch {
      setError("Network error. Please check your connection and retry.");
    } finally {
      setSubmitting(false);
    }
  }

  function copyTrackingCode(code: string) {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1 bg-fim-cream py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {confirmation ? (
            <div className="mx-auto max-w-2xl rounded-3xl border border-fim-border bg-white p-6 shadow-card sm:p-10">
              <div className="flex flex-col items-center text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-fim-forest-soft text-fim-forest">
                  <CheckCircle2 className="h-9 w-9" />
                </span>
                <h1 className="mt-4 text-2xl font-extrabold text-fim-ink sm:text-3xl">
                  Dispatch Request Placed!
                </h1>
                <p className="mt-2 text-sm text-fim-muted">
                  Our Ibadan dispatch hub has received your request and will assign a rider
                  shortly. Save your tracking code and recipient PIN below.
                </p>
              </div>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-fim-forest/25 bg-fim-forest-soft/60 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-fim-muted">
                    Tracking Code
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-xl font-extrabold text-fim-forest">
                      {confirmation.trackingCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyTrackingCode(confirmation.trackingCode)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-fim-forest border border-fim-border hover:bg-fim-cream"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-fim-gold/50 bg-fim-gold-soft p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-fim-gold-deep">
                    <KeyRound className="h-3.5 w-3.5" /> Recipient Delivery PIN
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-extrabold tracking-[0.25em] text-fim-ink">
                    {confirmation.deliveryPin}
                  </p>
                  <p className="mt-1 text-[11px] text-fim-muted">
                    Share this PIN only with the recipient to confirm handoff.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fim-border bg-fim-cream-alt px-4 py-3 text-sm">
                <span className="text-fim-muted">Estimated Fee</span>
                <span className="font-extrabold text-fim-forest">
                  {formatNaira(confirmation.quotedFeeNgn)} ({confirmation.estimatedDistanceKm} km · ~
                  {confirmation.estimatedEtaMinutes} mins)
                </span>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/track/${confirmation.trackingCode}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-fim-forest px-5 py-3.5 text-sm font-bold text-fim-cream hover:bg-fim-forest-dark transition"
                >
                  <Navigation className="h-4 w-4 text-fim-gold" />
                  Track Live Movement
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={`https://wa.me/${
                    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "2348000000000"
                  }?text=${encodeURIComponent(
                    `Hello FIM Logistics, I just placed dispatch request ${confirmation.trackingCode} (${formatNaira(
                      confirmation.quotedFeeNgn
                    )}).`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-fim-forest/30 bg-white px-5 py-3.5 text-sm font-bold text-fim-forest hover:bg-fim-forest-soft transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  Notify on WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-fim-forest-soft px-3 py-1 text-xs font-bold text-fim-forest">
                  <Bike className="h-3.5 w-3.5" /> Ibadan Instant Dispatch
                </span>
                <h1 className="mt-3 text-3xl font-extrabold text-fim-ink">
                  Request a Dispatch Rider
                </h1>
                <p className="mt-1.5 text-sm text-fim-muted">
                  No sign-up needed. Enter your pickup &amp; drop-off landmarks and track your
                  rider live.
                </p>
              </div>

              <div className="grid gap-8 lg:grid-cols-12">
                {/* Booking Form */}
                <form
                  onSubmit={handleSubmit}
                  className="space-y-6 rounded-3xl border border-fim-border bg-white p-6 shadow-card lg:col-span-7 sm:p-8"
                >
                  {/* Service Type */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-fim-muted">
                      Service Type
                    </label>
                    <div className="mt-2 grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: "pickup", label: "Pickup" },
                          { id: "delivery", label: "Delivery" },
                          { id: "dropoff", label: "Drop-off" },
                        ] as const
                      ).map((svc) => (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => setServiceType(svc.id)}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${
                            serviceType === svc.id
                              ? "border-fim-forest bg-fim-forest text-fim-cream"
                              : "border-fim-border bg-fim-cream text-fim-ink hover:border-fim-forest/40"
                          }`}
                        >
                          {svc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pickup Section */}
                  <div className="space-y-3 rounded-2xl border border-fim-border bg-fim-cream/60 p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-sm font-extrabold text-fim-forest">
                        <MapPin className="h-4 w-4" /> Pickup Location (Ibadan)
                      </h2>
                      <button
                        type="button"
                        onClick={() => setPinMode("pickup")}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          pinMode === "pickup"
                            ? "bg-fim-forest text-fim-cream"
                            : "bg-white text-fim-muted border border-fim-border"
                        }`}
                      >
                        {pinMode === "pickup" ? "Map Pin Active" : "Adjust on Map"}
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-fim-muted">
                          Pickup Zone *
                        </label>
                        <select
                          value={pickupZoneId}
                          onChange={(e) => {
                            setPickupZoneId(e.target.value);
                            setPickupCoords(undefined);
                          }}
                          className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm font-medium text-fim-ink focus:border-fim-forest focus:outline-none"
                        >
                          {IBADAN_ZONES.map((z) => (
                            <option key={z.id} value={z.id}>
                              {z.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-fim-muted">
                          Nearest Landmark / Bus-Stop *
                        </label>
                        <input
                          required
                          value={pickupLandmark}
                          onChange={(e) => setPickupLandmark(e.target.value)}
                          placeholder="e.g. Beside Bodija Market Gate"
                          className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm text-fim-ink focus:border-fim-forest focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Street / House Address *
                      </label>
                      <input
                        required
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        placeholder="e.g. 14 Awolowo Avenue, Old Bodija"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm text-fim-ink focus:border-fim-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Drop-off Section */}
                  <div className="space-y-3 rounded-2xl border border-fim-border bg-fim-gold-soft/50 p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-sm font-extrabold text-fim-gold-deep">
                        <MapPin className="h-4 w-4" /> Drop-off Location (Ibadan)
                      </h2>
                      <button
                        type="button"
                        onClick={() => setPinMode("dropoff")}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          pinMode === "dropoff"
                            ? "bg-fim-gold-deep text-white"
                            : "bg-white text-fim-muted border border-fim-border"
                        }`}
                      >
                        {pinMode === "dropoff" ? "Map Pin Active" : "Adjust on Map"}
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-fim-muted">
                          Drop-off Zone *
                        </label>
                        <select
                          value={dropoffZoneId}
                          onChange={(e) => {
                            setDropoffZoneId(e.target.value);
                            setDropoffCoords(undefined);
                          }}
                          className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm font-medium text-fim-ink focus:border-fim-forest focus:outline-none"
                        >
                          {IBADAN_ZONES.map((z) => (
                            <option key={z.id} value={z.id}>
                              {z.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-fim-muted">
                          Nearest Landmark / Bus-Stop *
                        </label>
                        <input
                          required
                          value={dropoffLandmark}
                          onChange={(e) => setDropoffLandmark(e.target.value)}
                          placeholder="e.g. Opposite Palms Mall, Ring Road"
                          className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm text-fim-ink focus:border-fim-forest focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Street / House Address *
                      </label>
                      <input
                        required
                        value={dropoffAddress}
                        onChange={(e) => setDropoffAddress(e.target.value)}
                        placeholder="e.g. 28 MKO Abiola Way, Ring Road"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm text-fim-ink focus:border-fim-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Sender Name *
                      </label>
                      <input
                        required
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Your full name"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/50 px-3 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Sender Phone (Nigeria) *
                      </label>
                      <input
                        required
                        type="tel"
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder="08031234567"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/50 px-3 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Recipient Name *
                      </label>
                      <input
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Receiver's name"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/50 px-3 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Recipient Phone (Nigeria) *
                      </label>
                      <input
                        required
                        type="tel"
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                        placeholder="08091234567"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/50 px-3 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Package & Payment */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        What are we moving? *
                      </label>
                      <input
                        required
                        value={packageDescription}
                        onChange={(e) => setPackageDescription(e.target.value)}
                        placeholder="e.g. Sealed food pack, documents, boutique parcel"
                        className="mt-1 w-full rounded-xl border border-fim-border bg-fim-cream/50 px-3 py-2.5 text-sm focus:border-fim-forest focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Delivery Speed: Standard vs Express */}
                    <div>
                      <label className="block text-xs font-semibold text-fim-muted">
                        Dispatch Speed Tier
                      </label>
                      <div className="mt-1.5 grid gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setDeliverySpeed("standard")}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                            deliverySpeed === "standard"
                              ? "border-fim-forest bg-fim-forest-soft/70"
                              : "border-fim-border bg-white hover:border-fim-forest/40"
                          }`}
                        >
                          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-fim-forest" />
                          <div>
                            <p className="text-xs font-extrabold text-fim-ink">
                              Standard Same-Day
                            </p>
                            <p className="text-[11px] text-fim-muted">
                              Affordable Ibadan dispatch · No extra fee
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeliverySpeed("express")}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                            deliverySpeed === "express"
                              ? "border-fim-forest bg-fim-gold-soft"
                              : "border-fim-border bg-white hover:border-fim-forest/40"
                          }`}
                        >
                          <Zap className="mt-0.5 h-4 w-4 shrink-0 text-fim-gold-deep" />
                          <div>
                            <p className="text-xs font-extrabold text-fim-ink">
                              Express Direct (+{formatNaira(pricing.expressSurchargeNgn)})
                            </p>
                            <p className="text-[11px] text-fim-muted">
                              Dedicated rider · Priority non-stop route
                            </p>
                          </div>
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-fim-muted">
                          Package Size
                        </label>
                        <select
                          value={packageSize}
                          onChange={(e) => setPackageSize(e.target.value as PackageSize)}
                          className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm font-medium focus:border-fim-forest focus:outline-none"
                        >
                          <option value="small">Small (Documents / Envelope / Pouch)</option>
                          <option value="medium">Medium (Shoebox / Food Pack / Bag)</option>
                          <option value="large">Large (Full Bike Dispatch Box)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-fim-muted">
                          Payment Option
                        </label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                          className="mt-1 w-full rounded-xl border border-fim-border bg-white px-3 py-2.5 text-sm font-medium focus:border-fim-forest focus:outline-none"
                        >
                          <option value="pay_on_pickup">Pay on Pickup (Cash / Transfer)</option>
                          <option value="pay_on_delivery">Pay on Delivery (Cash / Transfer)</option>
                          <option value="online_transfer">Bank Transfer / Paystack</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-fim-forest px-6 py-4 text-sm font-bold text-fim-cream shadow-md transition hover:bg-fim-forest-dark disabled:opacity-60"
                  >
                    <Package className="h-4 w-4 text-fim-gold" />
                    {submitting
                      ? "Creating Secure Dispatch Request..."
                      : `Confirm Rider Request · ${formatNaira(quote.quotedFeeNgn)}`}
                  </button>
                </form>

                {/* Live Route & Quote Sidebar */}
                <div className="space-y-5 lg:col-span-5">
                  <div className="rounded-3xl border border-fim-border bg-white p-5 shadow-card">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-sm font-extrabold text-fim-ink">
                        Ibadan Route Preview
                      </h2>
                      <span className="text-[11px] font-semibold text-fim-muted">
                        Tap map to fine-tune {pinMode} pin
                      </span>
                    </div>

                    <LiveIbadanMap
                      pickup={effectivePickup}
                      pickupLabel={getZoneById(pickupZoneId)?.name}
                      dropoff={effectiveDropoff}
                      dropoffLabel={getZoneById(dropoffZoneId)?.name}
                      heightClass="h-[300px]"
                      onSelectPoint={(coords) => {
                        if (pinMode === "pickup") setPickupCoords(coords);
                        else setDropoffCoords(coords);
                      }}
                    />

                    <div className="mt-4 space-y-2 rounded-2xl bg-fim-cream-alt p-4">
                      <div className="flex items-center justify-between text-xs text-fim-muted">
                        <span>Zone Base Fare (Ibadan)</span>
                        <span className="font-bold text-fim-ink">
                          {formatNaira(quote.baseFeeNgn)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-fim-muted">
                        <span>
                          Road Distance ({quote.estimatedDistanceKm} km · ~
                          {quote.estimatedEtaMinutes} mins)
                        </span>
                        <span className="font-bold text-fim-ink">
                          {quote.distanceFeeNgn > 0
                            ? `+${formatNaira(quote.distanceFeeNgn)}`
                            : "Included"}
                        </span>
                      </div>
                      {quote.sizeFeeNgn > 0 && (
                        <div className="flex items-center justify-between text-xs text-fim-muted">
                          <span>Package Size ({packageSize})</span>
                          <span className="font-bold text-fim-ink">
                            +{formatNaira(quote.sizeFeeNgn)}
                          </span>
                        </div>
                      )}
                      {quote.speedFeeNgn > 0 && (
                        <div className="flex items-center justify-between text-xs text-fim-muted">
                          <span>Express Direct Priority</span>
                          <span className="font-bold text-fim-gold-deep">
                            +{formatNaira(quote.speedFeeNgn)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between border-t border-fim-border pt-2.5">
                        <span className="text-sm font-bold text-fim-ink">Total Estimate</span>
                        <span className="text-xl font-extrabold text-fim-forest">
                          {formatNaira(quote.quotedFeeNgn)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-fim-border bg-white p-5">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-fim-forest" />
                      <div>
                        <h3 className="text-sm font-bold text-fim-ink">
                          Privacy &amp; Safety Built In
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-fim-muted">
                          Your full phone number and exact house address are never exposed on
                          public tracking links—only our dispatch hub and your assigned FIM
                          rider can view them.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
