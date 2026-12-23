import crypto from "crypto";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/security";
import { db } from "@/lib/store";
import { assignRiderSchema } from "@/lib/validation";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session || (session.role !== "admin" && session.role !== "dispatcher")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = assignRiderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid rider ID" }, { status: 400 });
  }

  const rider = db.getRiderById(parsed.data.riderId);
  if (!rider) {
    return NextResponse.json({ error: "Rider not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const updated = db.updateOrder(id, (order) => ({
    ...order,
    riderId: rider.id,
    status: order.status === "pending" ? "assigned" : order.status,
    updatedAt: now,
    events: [
      ...order.events,
      {
        id: crypto.randomUUID(),
        status: order.status === "pending" ? "assigned" : order.status,
        actorRole: session.role,
        actorName: session.name,
        note: `Assigned to rider ${rider.firstName} (${rider.plateNumber}).`,
        createdAt: now,
      },
    ],
  }));

  if (!updated) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  db.updateRider(rider.id, (r) => ({ ...r, status: "on_trip" }));

  return NextResponse.json({ ok: true, orderId: updated.id, riderId: rider.id, status: updated.status });
}
