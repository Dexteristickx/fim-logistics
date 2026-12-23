import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/security";
import { db } from "@/lib/store";

export async function GET() {
  const session = await getServerSession();
  if (!session || session.role !== "rider") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rider = db.getRiderById(session.userId);
  if (!rider) {
    return NextResponse.json({ error: "Rider profile not found" }, { status: 404 });
  }

  // Strictly scoped: riders ONLY receive orders assigned to them
  const jobs = db
    .getOrders()
    .filter((o) => o.riderId === rider.id && o.status !== "cancelled")
    .map(({ deliveryPinHash: _hidden, ...safe }) => safe);

  const { pinCode: _pinHidden, ...safeRider } = rider;
  return NextResponse.json({ rider: safeRider, jobs });
}
