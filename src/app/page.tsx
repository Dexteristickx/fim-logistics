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
                <p
                  data-gsap="hero-item"
                  className="text-xs font-bold uppercase tracking-widest text-fim-gold-deep"
                >
                  Pickups, Deliveries &amp; Drop-offs
                </p>

                <h1
                  data-gsap="hero-item"
                  className="mt-3 text-4xl font-extrabold tracking-tight text-fim-ink sm:text-5xl lg:text-[3.15rem] lg:leading-[1.1]"
                >
                  We&apos;re here to move{" "}
                  <span className="text-fim-forest">what matters.</span>
                </h1>

                <p
                  data-gsap="hero-item"
                  className="mt-4 max-w-xl text-base leading-relaxed text-fim-muted sm:text-lg"
                >
                  Book a dispatch rider anywhere in Ibadan and follow your package
                  live until it gets to the doorstep.
                </p>

                <div data-gsap="hero-item" className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/request"
                    className="inline-flex items-center gap-2.5 rounded-xl bg-fim-forest px-6 py-3.5 text-sm font-bold text-fim-cream shadow-md transition duration-200 hover:-translate-y-0.5 hover:bg-fim-forest-dark"
                  >
                    <Bike className="h-4 w-4 text-fim-gold" />
                    Request a Rider
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/track"
                    className="inline-flex items-center gap-2 rounded-xl border border-fim-border bg-white px-5 py-3.5 text-sm font-bold text-fim-forest transition duration-200 hover:-translate-y-0.5 hover:border-fim-forest/40 hover:bg-fim-forest-soft/50"
                  >
                    <Navigation className="h-4 w-4 text-fim-gold-deep" />
                    Track a Package
                  </Link>
                </div>

                {/* Instant Track Widget */}
                <div data-gsap="hero-item" className="mt-8 max-w-xl">
                  <p className="mb-2 text-xs font-semibold text-fim-muted">
                    Track your order
                  </p>
                  <TrackingLookupForm />
                </div>
              </div>

              {/* Interactive 3D Stage */}
              <div data-gsap="hero-stage" className="space-y-4 lg:col-span-6">
                <Hero3DLoader />

                {/* Compact Brand Highlights */}
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  <div className="flex min-w-0 flex-col items-start gap-1.5 rounded-2xl border border-fim-border bg-white px-2.5 py-2.5 shadow-sm sm:flex-row sm:items-center sm:gap-2 sm:px-3">
                    <Image
                      src="/brand/fim-logo-mark.png"
                      alt="FIM"
                      width={34}
                      height={18}
                      className="h-4 w-auto shrink-0 object-contain sm:h-5"
                    />
                    <span className="text-[10px] font-bold leading-snug text-fim-ink sm:text-[11px]">
                      Fast. Safe. Reliable.
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col items-start gap-1.5 rounded-2xl border border-fim-border bg-white px-2.5 py-2.5 shadow-sm sm:flex-row sm:items-center sm:gap-2 sm:px-3">
                    <Lock className="h-4 w-4 shrink-0 text-fim-gold-deep" />
                    <span className="text-[10px] font-bold leading-snug text-fim-ink sm:text-[11px]">
                      Delivery PIN Check
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col items-start gap-1.5 rounded-2xl border border-fim-border bg-white px-2.5 py-2.5 shadow-sm sm:flex-row sm:items-center sm:gap-2 sm:px-3">
                    <Clock className="h-4 w-4 shrink-0 text-fim-forest" />
                    <span className="text-[10px] font-bold leading-snug text-fim-ink sm:text-[11px]">
                      Same-Day Dispatch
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
                How It Works
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-fim-ink sm:text-3xl">
                Send a package in three simple steps.
              </h2>
            </div>

            <div data-gsap="reveal-group" className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: MapPin,
                  title: "Enter Pickup & Drop-off",
                  desc: "Select your areas in Ibadan, add the nearest bus stop or landmark, and see your delivery fee right away.",
                },
                {
                  step: "02",
                  icon: Bike,
                  title: "We Assign a Rider",
                  desc: "Our dispatch team sends the nearest available rider and gives you a tracking code and delivery PIN.",
                },
                {
                  step: "03",
                  icon: PackageCheck,
                  title: "Follow Live & Confirm",
                  desc: "Check your rider's movement on the map until arrival. Delivery closes once the recipient shares their PIN.",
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
                    Delivery Rates
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold text-fim-ink sm:text-3xl">
                    Areas We Cover in Ibadan
                  </h2>
                </div>
                <Link
                  href="/request"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-fim-forest hover:underline"
                >
                  Check your route price <ArrowRight className="h-4 w-4" />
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
                <h3 className="mt-4 text-xl font-extrabold">For FIM Riders</h3>
                <p className="mt-2 text-sm leading-relaxed text-fim-cream/80">
                  Sign in to view your assigned pickups, share live trip location, and
                  confirm drop-offs with the recipient&apos;s delivery PIN.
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
                  Dispatch Office
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-fim-muted">
                  Manage incoming customer requests, assign riders, update delivery rates,
                  and monitor active trips across the city.
                </p>
                <Link
                  href="/admin"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl border border-fim-forest bg-fim-forest-soft px-5 py-2.5 text-sm font-bold text-fim-forest transition hover:bg-fim-forest hover:text-fim-cream"
                >
                  Open Dispatch Console <ArrowRight className="h-4 w-4" />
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
