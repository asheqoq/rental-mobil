import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const scheduleId = Number(id);
  if (!Number.isInteger(scheduleId) || scheduleId <= 0) {
    return NextResponse.json({ error: "ID jadwal tidak valid" }, { status: 400 });
  }

  const schedRes = await query(
    `SELECT s.*,
            v.name AS vehicle_name,
            v.brand,
            v.plate_number,
            v.capacity,
            v.facilities,
            v.images,
            v.seat_layout_type,
            r.origin,
            r.destination,
            r.estimated_minutes
     FROM schedules s
     JOIN vehicles v ON v.id = s.vehicle_id
     JOIN routes r ON r.id = s.route_id
     WHERE s.id = $1 LIMIT 1`,
    [scheduleId]
  );

  if (schedRes.rows.length === 0) {
    return NextResponse.json({ error: "Jadwal tidak ditemukan" }, { status: 404 });
  }

  const schedule = schedRes.rows[0];
  const seatsRes = await query(
    `SELECT vs.id, vs.seat_number, vs.row_index, vs.col_index, vs.is_aisle, vs.is_active,
            EXISTS (
              SELECT 1 FROM booking_seats bs
              WHERE bs.schedule_id = $1
                AND bs.vehicle_seat_id = vs.id
                AND bs.is_active = TRUE
            ) AS is_booked
     FROM vehicle_seats vs
     WHERE vs.vehicle_id = $2
     ORDER BY vs.row_index ASC, vs.col_index ASC`,
    [scheduleId, schedule.vehicle_id]
  );

  return NextResponse.json({
    schedule,
    seats: seatsRes.rows,
  });
}
