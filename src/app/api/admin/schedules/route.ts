import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { scheduleSchema } from "@/lib/validators";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await query(
    `SELECT s.*, v.name AS vehicle_name, v.plate_number, r.origin, r.destination
     FROM schedules s
     JOIN vehicles v ON v.id = s.vehicle_id
     JOIN routes r ON r.id = s.route_id
     ORDER BY s.departure_at DESC`
  );
  return NextResponse.json({ data: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = scheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const s = parsed.data;
  const res = await query(
    `INSERT INTO schedules (vehicle_id, route_id, departure_at, arrival_at, seat_price, status)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [s.vehicleId, s.routeId, s.departureAt, s.arrivalAt, s.seatPrice, s.status]
  );
  return NextResponse.json({ data: res.rows[0] }, { status: 201 });
}
