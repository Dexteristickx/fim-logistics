import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, toPublicTrackingView } from "@/lib/security";
import { db } from "@/lib/store";
import { trackingCodeSchema } from "@/lib/validation";

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`track:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { code } = await context.params;
  const parsed = trackingCodeSchema.safeParse(code);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid tracking code format. Expected FIM-XXXX-XXXX." },
      { status: 400 }
    );
  }

  const order = db.getOrderByTrackingCode(parsed.data);
  if (!order) {
    return NextResponse.json(
      { error: "No delivery found for that tracking code." },
      { status: 404 }
    );
  }

  const rider = order.riderId ? db.getRiderById(order.riderId) ?? null : null;
  const publicView = toPublicTrackingView(order, rider);

  return NextResponse.json(
    { tracking: publicView },
    { headers: { "Cache-Control": "no-store" } }
  );
}
