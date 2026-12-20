import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { routeSchema } from "@/lib/validators";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await query(`SELECT * FROM routes ORDER BY id DESC`);
  return NextResponse.json({ data: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = routeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const r = parsed.data;
  const res = await query(
    `INSERT INTO routes (origin, destination, distance_km, estimated_minutes, base_fare, is_active)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [r.origin, r.destination, r.distanceKm ?? null, r.estimatedMinutes ?? null, r.baseFare, r.isActive]
  );
  return NextResponse.json({ data: res.rows[0] }, { status: 201 });
}
