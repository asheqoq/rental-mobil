import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const bookingId = Number(id);
  const res = await query(
    `SELECT b.*,
            c.full_name, c.ktp_number, c.whatsapp_number, c.email,
            v.name AS vehicle_name, v.plate_number, v.images,
            p.id AS payment_id, p.method, p.status AS payment_status,
            p.proof_image_url, p.gateway_ref, p.paid_at, p.verified_at,
            COALESCE(
              (SELECT array_agg(vs.seat_number ORDER BY vs.row_index, vs.col_index)
               FROM booking_seats bs
               JOIN vehicle_seats vs ON vs.id = bs.vehicle_seat_id
               WHERE bs.booking_id = b.id),
              ARRAY[]::text[]
            ) AS seat_numbers
     FROM bookings b
     JOIN customers c ON c.id = b.customer_id
     JOIN vehicles v ON v.id = b.vehicle_id
     LEFT JOIN payments p ON p.booking_id = b.id
     WHERE b.id = $1
     LIMIT 1`,
    [bookingId]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  }

  const logsRes = await query(
    `SELECT * FROM whatsapp_logs WHERE booking_id = $1 ORDER BY sent_at DESC`,
    [bookingId]
  );

  return NextResponse.json({
    data: res.rows[0],
    whatsappLogs: logsRes.rows,
  });
}
