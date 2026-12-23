import crypto from "crypto";
import { NextResponse } from "next/server";
import { getServerSession, verifyDeliveryPin } from "@/lib/security";
import { db } from "@/lib/store";
import { ORDER_STATUS_META } from "@/lib/types";
import { updateOrderStatusSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const order = db.getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const isStaff = session.role === "admin" || session.role === "dispatcher";
  const isAssignedRider = session.role === "rider" && order.riderId === session.userId;

  if (!isStaff && !isAssignedRider) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateOrderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status payload" }, { status: 400 });
  }

  const { status, note, deliveryPin, forceAdminOverride } = parsed.data;

  // Enforce Proof-of-Delivery 4-digit PIN when rider marks an order delivered
  if (status === "delivered" && !(isStaff && forceAdminOverride)) {
    if (!deliveryPin) {
      return NextResponse.json(
        { error: "Recipient 4-digit Delivery PIN is required to complete delivery." },
        { status: 400 }
      );
    }
    const pinOk = verifyDeliveryPin(deliveryPin, order.deliveryPinHash);
    if (!pinOk) {
      return NextResponse.json(
        { error: "Incorrect Delivery PIN. Ask the recipient for their 4-digit code." },
        { status: 400 }
      );
    }
  }

  const now = new Date().toISOString();
  const defaultNote = ORDER_STATUS_META[status].description;
  const updated = db.updateOrder(order.id, (cur) => ({
    ...cur,
    status,
    paymentStatus: status === "delivered" ? "paid" : cur.paymentStatus,
    updatedAt: now,
    events: [
      ...cur.events,
      {
        id: crypto.randomUUID(),
        status,
        actorRole: session.role,
        actorName: session.name,
        note: note?.trim() || defaultNote,
        createdAt: now,
      },
    ],
  }));

  // Free rider when trip ends
  if (order.riderId && (status === "delivered" || status === "cancelled")) {
    db.updateRider(order.riderId, (r) => ({ ...r, status: "available" }));
  }

  return NextResponse.json({ ok: true, status: updated?.status });
}
