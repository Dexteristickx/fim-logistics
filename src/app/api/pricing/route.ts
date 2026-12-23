import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/security";
import { db } from "@/lib/store";
import { updatePricingSchema } from "@/lib/validation";

export async function GET() {
  const pricing = db.getPricing();
  return NextResponse.json(
    { pricing },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request) {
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

  const parsed = updatePricingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid pricing values", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updated = db.updatePricing(parsed.data);
  return NextResponse.json({ ok: true, pricing: updated });
}
