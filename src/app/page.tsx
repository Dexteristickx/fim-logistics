import Image from "next/image";
import Link from "next/link";
import {
  Bike,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Clock,
  Navigation,
  ArrowRight,
  Lock,
  Smartphone,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TrackingLookupForm } from "@/components/TrackingLookupForm";
import { Hero3DLoader } from "@/components/Hero3DLoader";
import { HomeMotionWrapper } from "@/components/HomeMotionWrapper";
import { IBADAN_ZONES, formatNaira } from "@/lib/ibadan-zones";

export default function HomePage() {
  const featuredZones = IBADAN_ZONES.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <HomeMotionWrapper>
        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative overflow-hidden border-b border-fim-border bg-gradient-to-br from-fim-cream via-fim-cream to-fim-cream-alt fim-route-bg">
            <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
              <div className="lg:col-span-6">
                <div
                  data-gsap="hero-item"
                  className="inline-flex items-center gap-2 rounded-full border border-fim-gold/50 bg-fim-gold-soft px-3.5 py-1.5 text-xs font-bold text-fim-forest"
                >
                  <MapPin className="h-3.5 w-3.5 text-fim-gold-deep" />
                  Serving All Major Zones in Ibadan
                </div>

                <h1
                  data-gsap="hero-item"
                  className="mt-5 text-4xl font-extrabold tracking-tight text-fim-ink sm:text-5xl lg:text-[3.15rem] lg:leading-[1.1]"
                >
                  We&apos;re here to move{" "}
                  <span className="text-fim-forest">what matters.</span>
                </h1>

                <p
                  data-gsap="hero-item"
                  className="mt-4 max-w-xl text-base leading-relaxed text-fim-muted sm:text-lg"
                >
                  Request a verified dispatch rider in under 45 seconds for{" "}
                  <strong className="text-fim-ink">
                    Pickups, Deliveries &amp; Drop-offs
                  </strong>{" "}
                  across Ibadan—and watch every movement live from pickup to doorstep.
                </p>

                <div data-gsap="hero-item" className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/request"
                    className="inline-flex items-center gap-2.5 rounded-xl bg-fim-forest px-6 py-3.5 text-sm font-bold text-fim-cream shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-fim-forest-dark"
                  >
                    <Bike className="h-4 w-4 text-fim-gold" />
                    Request a Rider Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/track/FIM-DEMO-2026"
                    className="inline-flex items-center gap-2 rounded-xl border border-fim-border bg-white px-5 py-3.5 text-sm font-bold text-fim-forest transition duration-200 hover:-translate-y-0.5 hover:border-fim-forest/40 hover:bg-fim-forest-soft/50"
                  >
                    <Navigation className="h-4 w-4 text-fim-gold-deep" />
                    View Live Demo Tracking
                  </Link>
                </div>

                {/* Instant Track Widget */}
                <div data-gsap="hero-item" className="mt-8 max-w-xl">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-fim-muted">
                    Already have a tracking code?
                  </p>
                  <TrackingLookupForm />
                </div>
              </div>

              {/* Interactive 3D Three.js + GSAP Stage */}
              <div data-gsap="hero-stage" className="space-y-4 lg:col-span-6">
                <Hero3DLoader />

                {/* Compact Brand Trust Bar */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="flex items-center gap-2 rounded-2xl border border-fim-border bg-white px-3 py-2.5 shadow-sm">
                    <Image
                      src="/brand/fim-logo-mark.png"
                      alt="FIM"
                      width={34}
                      height={18}
                      className="h-5 w-auto shrink-0 object-contain"
                    />
                    <span className="text-[11px] font-bold leading-tight text-fim-ink">
                      Fast. Safe. Reliable.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-fim-border bg-white px-3 py-2.5 shadow-sm">
                    <Lock className="h-4 w-4 shrink-0 text-fim-gold-deep" />
                    <span className="text-[11px] font-bold leading-tight text-fim-ink">
                      4-Digit PIN Handoff
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl border border-fim-border bg-white px-3 py-2.5 shadow-sm">
                    <Clock className="h-4 w-4 shrink-0 text-fim-forest" />
                    <span className="text-[11px] font-bold leading-tight text-fim-ink">
                      45s Guest Booking
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* How It Works */}
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-fim-gold-deep">
                Simple 3-Step Dispatch
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-fim-ink sm:text-3xl">
                From request to doorstep—tracked every kilometer.
              </h2>
            </div>

            <div data-gsap="reveal-group" className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: MapPin,
                  title: "Set Pickup & Drop-off",
                  desc: "Choose your Ibadan zones, add the nearest bus-stop or landmark, and see your transparent delivery fee upfront.",
                },
                {
                  step: "02",
                  icon: Bike,
                  title: "Rider Assigned Instantly",
                  desc: "Our dispatch hub assigns the nearest available FIM rider and gives you an unguessable tracking link + 4-digit PIN.",
                },
                {
                  step: "03",
                  icon: PackageCheck,
                  title: "Track Live & Confirm",
                  desc: "Watch your rider move on the Ibadan map with milestone timestamps. Delivery completes only with the recipient's PIN.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  data-gsap="reveal-card"
                  className="rounded-2xl border border-fim-border bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-fim-forest/40 hover:shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-fim-forest-soft text-fim-forest">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-sm font-extrabold text-fim-gold-deep">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-fim-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-fim-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Ibadan Coverage Zones */}
          <section className="border-y border-fim-border bg-fim-cream-alt/70 py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-fim-gold-deep">
                    Ibadan Coverage &amp; Transparent Rates
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold text-fim-ink sm:text-3xl">
                    Popular Dispatch Zones
                  </h2>
                </div>
                <Link
                  href="/request"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-fim-forest hover:underline"
                >
                  Calculate exact route fee <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div data-gsap="reveal-group" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredZones.map((zone) => (
                  <div
                    key={zone.id}
                    data-gsap="reveal-card"
                    className="rounded-2xl border border-fim-border bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-fim-forest/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-fim-ink">{zone.name}</h3>
                      <span className="rounded-lg bg-fim-forest-soft px-2 py-0.5 text-xs font-bold text-fim-forest">
                        From {formatNaira(zone.baseFeeNgn)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-fim-muted">{zone.areaHint}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Portals Banner */}
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div data-gsap="reveal-group" className="grid gap-6 md:grid-cols-2">
              <div
                data-gsap="reveal-card"
                className="rounded-3xl bg-fim-forest p-8 text-fim-cream transition duration-200 hover:-translate-y-1"
              >
                <Smartphone className="h-8 w-8 text-fim-gold" />
                <h3 className="mt-4 text-xl font-extrabold">FIM Rider Mobile Portal</h3>
                <p className="mt-2 text-sm leading-relaxed text-fim-cream/80">
                  Built as an installable PWA for Android &amp; iOS. Riders view assigned
                  pickups, stream live GPS movement during active trips, and verify drop-offs
                  with the recipient&apos;s 4-digit PIN.
                </p>
                <Link
                  href="/rider"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-fim-gold px-5 py-2.5 text-sm font-bold text-fim-ink transition hover:bg-fim-gold/90"
                >
                  Open Rider Portal <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div
                data-gsap="reveal-card"
                className="rounded-3xl border border-fim-border bg-white p-8 shadow-card transition duration-200 hover:-translate-y-1"
              >
                <ShieldCheck className="h-8 w-8 text-fim-forest" />
                <h3 className="mt-4 text-xl font-extrabold text-fim-ink">
                  Dispatch Operations Hub
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-fim-muted">
                  Protected admin console for FIM dispatchers to monitor incoming requests,
                  assign riders on a live Ibadan fleet map, and inspect immutable delivery
                  audit trails.
                </p>
                <Link
                  href="/admin"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-fim-forest bg-fim-forest-soft px-5 py-2.5 text-sm font-bold text-fim-forest transition hover:bg-fim-forest hover:text-fim-cream"
                >
                  Open Dispatch Hub <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        </main>
      </HomeMotionWrapper>

      <Footer />
    </div>
  );
}
