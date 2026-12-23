import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
  ACTIVE_LIVE_GPS_STATUSES,
  OrderRecord,
  PublicTrackingView,
  RiderRecord,
  SessionPayload,
} from "./types";

const SESSION_COOKIE = "fim_session";
const CROCKFORD = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function getSessionSecret(): string {
  return (
    process.env.FIM_SESSION_SECRET ||
    "fim-logistics-ibadan-dev-secret-change-me-in-production-64bytes"
  );
}

/**
 * Generates a cryptographically random, non-enumerable tracking code.
 * Example: FIM-7K9P-24XQ (never sequential!)
 */
export function generateTrackingCode(): string {
  const bytes = crypto.randomBytes(8);
  let chars = "";
  for (let i = 0; i < 8; i++) {
    chars += CROCKFORD[bytes[i] % CROCKFORD.length];
  }
  return `FIM-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

/**
 * Generates a 4-digit Proof-of-Delivery confirmation PIN and its bcrypt hash.
 */
export function generateDeliveryPin(): { pin: string; hash: string } {
  const num = crypto.randomInt(1000, 9999);
  const pin = String(num);
  const hash = bcrypt.hashSync(pin, 10);
  return { pin, hash };
}

export function verifyDeliveryPin(pin: string, hash: string): boolean {
  return bcrypt.compareSync(pin, hash);
}

export function maskPhone(phone: string): string {
  const cleaned = phone.replace(/\s+/g, "");
  if (cleaned.length < 7) return "****";
  return `${cleaned.slice(0, 4)}***${cleaned.slice(-3)}`;
}

/**
 * Produces a strictly minimized public view of an order:
 * - Redacts full phone numbers and exact house/street numbers
 * - Cuts off live rider GPS coordinates as soon as the trip is delivered or cancelled
 */
export function toPublicTrackingView(
  order: OrderRecord,
  rider: RiderRecord | null
): PublicTrackingView {
  const liveTrackingActive =
    Boolean(rider) && ACTIVE_LIVE_GPS_STATUSES.includes(order.status);

  return {
    trackingCode: order.trackingCode,
    serviceType: order.serviceType,
    status: order.status,
    pickupZoneName: order.pickupZoneName,
    pickupLandmark: order.pickupLandmark,
    pickupCoords: order.pickupCoords,
    dropoffZoneName: order.dropoffZoneName,
    dropoffLandmark: order.dropoffLandmark,
    dropoffCoords: order.dropoffCoords,
    senderMaskedPhone: maskPhone(order.senderPhone),
    recipientMaskedPhone: maskPhone(order.recipientPhone),
    packageSize: order.packageSize,
    estimatedDistanceKm: order.estimatedDistanceKm,
    estimatedEtaMinutes: order.estimatedEtaMinutes,
    quotedFeeNgn: order.quotedFeeNgn,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    liveTrackingActive,
    rider: rider
      ? {
          firstName: rider.firstName,
          plateNumber: rider.plateNumber,
          vehicleType: rider.vehicleType,
          maskedPhone: maskPhone(rider.phone),
          currentLocation: liveTrackingActive ? rider.lastLocation : null,
          lastSeenAt: liveTrackingActive ? rider.lastSeenAt : null,
        }
      : null,
    events: order.events.map((ev) => ({
      id: ev.id,
      status: ev.status,
      note: ev.note,
      createdAt: ev.createdAt,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

// ==============================================================================
// HMAC-SHA256 Signed HttpOnly Session Cookies (Admin & Rider RBAC)
// ==============================================================================
export function signSession(payload: Omit<SessionPayload, "exp">, ttlSeconds = 60 * 60 * 12): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieConfig(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

export function getClearSessionCookieConfig() {
  return {
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
}

// ==============================================================================
// Sliding-Window Rate Limiter (In-memory for single instance; swap to Upstash Redis in serverless prod)
// ==============================================================================
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = rateBuckets.get(key) ?? [];
  const valid = existing.filter((ts) => now - ts < windowMs);

  if (valid.length >= maxRequests) {
    const oldest = valid[0];
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, valid);
    return { allowed: false, retryAfterSec };
  }

  valid.push(now);
  rateBuckets.set(key, valid);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

// ==============================================================================
// Cloudflare Turnstile Verification (strict when TURNSTILE_SECRET_KEY is configured)
// ==============================================================================
export async function verifyTurnstileToken(token?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // Local/dev fallback when not configured
  if (!token) return false;

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secret);
    formData.set("response", token);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}
