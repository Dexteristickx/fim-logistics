import crypto from "crypto";
import { NextResponse } from "next/server";
import { calculateDeliveryQuote, getZoneById } from "@/lib/ibadan-zones";
import {
  checkRateLimit,
  generateDeliveryPin,
  generateTrackingCode,
  getClientIp,
  getServerSession,
  verifyTurnstileToken,
} from "@/lib/security";
import { db } from "@/lib/store";
import { OrderRecord } from "@/lib/types";
import { createOrderSchema } from "@/lib/validation";

export async function GET() {
  const session = await getServerSession();
  if (!session || (session.role !== "admin" && session.role !== "dispatcher")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = db.getOrders().map((order) => {
    const rider = order.riderId ? db.getRiderById(order.riderId) : null;
    // Never leak bcrypt pin hash even to admin UI
    const { deliveryPinHash: _hidden, ...safeOrder } = order;
    return {
      ...safeOrder,
      riderName: rider?.fullName ?? null,
      riderPlate: rider?.plateNumber ?? null,
    };
  });

  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`book:${ip}`, 8, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.retryAfterSec}s before placing another booking.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const humanOk = await verifyTurnstileToken(data.turnstileToken);
  if (!humanOk) {
    return NextResponse.json(
      { error: "Bot verification failed. Please retry." },
      { status: 403 }
    );
  }

  const pickupZone = getZoneById(data.pickupZoneId)!;
  const dropoffZone = getZoneById(data.dropoffZoneId)!;
  const pickupCoords = data.pickupCoords ?? { lat: pickupZone.lat, lng: pickupZone.lng };
  const dropoffCoords = data.dropoffCoords ?? { lat: dropoffZone.lat, lng: dropoffZone.lng };

  const pricing = db.getPricing();
  const quote = calculateDeliveryQuote({
    pickupZoneId: data.pickupZoneId,
    dropoffZoneId: data.dropoffZoneId,
    pickupCoords,
    dropoffCoords,
    packageSize: data.packageSize,
    serviceType: data.serviceType,
    deliverySpeed: data.deliverySpeed,
    pricing,
  });

  const trackingCode = generateTrackingCode();
  const { pin, hash } = generateDeliveryPin();
  const now = new Date().toISOString();

  const order: OrderRecord = {
    id: `ord-${crypto.randomUUID().slice(0, 8)}`,
    trackingCode,
    serviceType: data.serviceType,
    pickupZoneId: pickupZone.id,
    pickupZoneName: pickupZone.name,
    pickupAddress: data.pickupAddress,
    pickupLandmark: data.pickupLandmark,
    pickupCoords,
    dropoffZoneId: dropoffZone.id,
    dropoffZoneName: dropoffZone.name,
    dropoffAddress: data.dropoffAddress,
    dropoffLandmark: data.dropoffLandmark,
    dropoffCoords,
    senderName: data.senderName,
    senderPhone: data.senderPhone,
    recipientName: data.recipientName,
    recipientPhone: data.recipientPhone,
    packageDescription: data.packageDescription,
    packageSize: data.packageSize,
    deliverySpeed: data.deliverySpeed,
    estimatedDistanceKm: quote.estimatedDistanceKm,
    estimatedEtaMinutes: quote.estimatedEtaMinutes,
    quotedFeeNgn: quote.quotedFeeNgn,
    paymentMethod: data.paymentMethod,
    paymentStatus: "unpaid",
    riderId: null,
    status: "pending",
    deliveryPinHash: hash,
    events: [
      {
        id: crypto.randomUUID(),
        status: "pending",
        actorRole: "customer",
        actorName: data.senderName,
        note: `Dispatch request placed (${pickupZone.name} → ${dropoffZone.name}).`,
        createdAt: now,
      },
    ],
    locationTrail: [],
    createdAt: now,
    updatedAt: now,
  };

  db.addOrder(order);

  // Return tracking code & one-time Delivery PIN for the customer to share with recipient
  return NextResponse.json(
    {
      trackingCode: order.trackingCode,
      deliveryPin: pin,
      quotedFeeNgn: order.quotedFeeNgn,
      estimatedDistanceKm: order.estimatedDistanceKm,
      estimatedEtaMinutes: order.estimatedEtaMinutes,
      status: order.status,
    },
    { status: 201 }
  );
}
