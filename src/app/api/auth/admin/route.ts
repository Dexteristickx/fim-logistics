import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  checkRateLimit,
  getClearSessionCookieConfig,
  getClientIp,
  getServerSession,
  getSessionCookieConfig,
  signSession,
} from "@/lib/security";
import { adminLoginSchema } from "@/lib/validation";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null });
  }
  return NextResponse.json({ authenticated: true, session });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
  }

  const expectedEmail = (process.env.FIM_ADMIN_EMAIL || "dispatch@fimlogistics.ng").toLowerCase();
  const expectedPassword = process.env.FIM_ADMIN_PASSWORD || "ChangeMe!Fim2026";

  const emailMatch = safeCompare(parsed.data.email.toLowerCase(), expectedEmail);
  const passMatch = safeCompare(parsed.data.password, expectedPassword);

  if (!emailMatch || !passMatch) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const token = signSession({
    userId: "admin-dispatch-01",
    role: "admin",
    name: "FIM Dispatch Hub",
  });

  const res = NextResponse.json({
    authenticated: true,
    user: { role: "admin", name: "FIM Dispatch Hub" },
  });
  res.cookies.set(getSessionCookieConfig(token));
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getClearSessionCookieConfig());
  return res;
}
