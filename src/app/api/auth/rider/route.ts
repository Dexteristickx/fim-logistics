import { NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  getSessionCookieConfig,
  signSession,
} from "@/lib/security";
import { db } from "@/lib/store";
import { riderLoginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`rider-login:${ip}`, 12, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again shortly." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = riderLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid Nigerian phone number and 4-digit rider PIN." },
      { status: 400 }
    );
  }

  const rider = db.getRiderByPhone(parsed.data.phone);
  if (!rider || rider.pinCode !== parsed.data.pinCode) {
    return NextResponse.json({ error: "Invalid phone number or PIN." }, { status: 401 });
  }

  const token = signSession({
    userId: rider.id,
    role: "rider",
    name: rider.fullName,
  });

  const res = NextResponse.json({
    authenticated: true,
    rider: {
      id: rider.id,
      fullName: rider.fullName,
      plateNumber: rider.plateNumber,
      status: rider.status,
    },
  });
  res.cookies.set(getSessionCookieConfig(token));
  return res;
}
