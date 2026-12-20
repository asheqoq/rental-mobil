import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { routeSchema } from "@/lib/validators";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = routeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const r = parsed.data;
  const res = await query(
    `UPDATE routes
     SET origin = $1, destination = $2, distance_km = $3, estimated_minutes = $4, base_fare = $5, is_active = $6
     WHERE id = $7 RETURNING *`,
    [r.origin, r.destination, r.distanceKm ?? null, r.estimatedMinutes ?? null, r.baseFare, r.isActive, Number(id)]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Rute tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ data: res.rows[0] });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    await query(`DELETE FROM routes WHERE id = $1`, [Number(id)]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Rute masih digunakan oleh jadwal bus" }, { status: 400 });
  }
}
