import { NextResponse } from "next/server";
import { checkRateLimit, getServerSession } from "@/lib/security";
import { db } from "@/lib/store";
import { ACTIVE_LIVE_GPS_STATUSES } from "@/lib/types";
import { gpsPingSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session || session.role !== "rider") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Throttle GPS pings per rider (max 1 ping every 2 seconds)
  const rl = checkRateLimit(`gps:${session.userId}`, 1, 2000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: true, throttled: true });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = gpsPingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Coordinates outside Ibadan service area or invalid." },
      { status: 400 }
    );
  }

  const order = db.getOrderById(parsed.data.orderId);
  if (!order || order.riderId !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!ACTIVE_LIVE_GPS_STATUSES.includes(order.status)) {
    return NextResponse.json(
      { error: "Live GPS sharing is only permitted during active trips." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const coords = { lat: parsed.data.lat, lng: parsed.data.lng };

  db.updateRider(session.userId, (r) => ({
    ...r,
    lastLocation: coords,
    lastHeading: parsed.data.heading ?? r.lastHeading,
    lastSeenAt: now,
  }));

  db.updateOrder(order.id, (o) => ({
    ...o,
    updatedAt: now,
    locationTrail: [...o.locationTrail.slice(-50), { ...coords, recordedAt: now }],
  }));

  return NextResponse.json({ ok: true, recordedAt: now });
}
