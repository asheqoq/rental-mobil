import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { scheduleSchema } from "@/lib/validators";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = scheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const s = parsed.data;
  const res = await query(
    `UPDATE schedules
     SET vehicle_id = $1, route_id = $2, departure_at = $3, arrival_at = $4, seat_price = $5, status = $6
     WHERE id = $7 RETURNING *`,
    [s.vehicleId, s.routeId, s.departureAt, s.arrivalAt, s.seatPrice, s.status, Number(id)]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Jadwal tidak ditemukan" }, { status: 404 });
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
    await query(`DELETE FROM schedules WHERE id = $1`, [Number(id)]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Jadwal masih memiliki pemesanan" }, { status: 400 });
  }
}
