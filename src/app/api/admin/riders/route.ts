import crypto from "crypto";
import { NextResponse } from "next/server";
import { IBADAN_CENTER } from "@/lib/ibadan-zones";
import { getServerSession } from "@/lib/security";
import { db } from "@/lib/store";
import { RiderRecord } from "@/lib/types";
import { createRiderSchema } from "@/lib/validation";

export async function GET() {
  const session = await getServerSession();
  if (!session || (session.role !== "admin" && session.role !== "dispatcher")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const riders = db.getRiders().map(({ pinCode: _hidden, ...safe }) => safe);
  return NextResponse.json({ riders });
}

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createRiderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const existing = db.getRiderByPhone(parsed.data.phone);
  if (existing) {
    return NextResponse.json(
      { error: "A rider with this phone number already exists." },
      { status: 409 }
    );
  }

  const rider: RiderRecord = {
    id: `rider-${crypto.randomUUID().slice(0, 8)}`,
    fullName: parsed.data.fullName,
    firstName: parsed.data.fullName.split(" ")[0],
    phone: parsed.data.phone,
    pinCode: parsed.data.pinCode,
    vehicleType: parsed.data.vehicleType,
    plateNumber: parsed.data.plateNumber,
    status: "available",
    lastLocation: { ...IBADAN_CENTER },
    lastHeading: 0,
    lastSeenAt: new Date().toISOString(),
  };

  db.addRider(rider);
  const { pinCode: _hidden, ...safe } = rider;
  return NextResponse.json({ rider: safe }, { status: 201 });
}
