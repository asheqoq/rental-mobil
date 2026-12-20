import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.searchParams.get("origin")?.trim() || "";
  const destination = req.nextUrl.searchParams.get("destination")?.trim() || "";
  const date = req.nextUrl.searchParams.get("date")?.trim() || "";

  const params: unknown[] = [];
  const clauses = [`s.status = 'SCHEDULED'`];

  if (origin) {
    params.push(`%${origin}%`);
    clauses.push(`r.origin ILIKE $${params.length}`);
  }
  if (destination) {
    params.push(`%${destination}%`);
    clauses.push(`r.destination ILIKE $${params.length}`);
  }
  if (date) {
    params.push(date);
    clauses.push(`DATE(s.departure_at) = $${params.length}::date`);
  }

  const res = await query(
    `SELECT s.*,
            v.name AS vehicle_name,
            v.brand,
            v.plate_number,
            v.capacity,
            v.facilities,
            v.images,
            r.origin,
            r.destination,
            r.estimated_minutes,
            (
              SELECT COUNT(*)::int FROM vehicle_seats vs
              WHERE vs.vehicle_id = v.id AND vs.is_active = TRUE
            ) - (
              SELECT COUNT(*)::int FROM booking_seats bs
              WHERE bs.schedule_id = s.id AND bs.is_active = TRUE
            ) AS available_seats
     FROM schedules s
     JOIN vehicles v ON v.id = s.vehicle_id
     JOIN routes r ON r.id = s.route_id
     WHERE ${clauses.join(" AND ")}
     ORDER BY s.departure_at ASC`,
    params
  );

  return NextResponse.json({ data: res.rows });
}