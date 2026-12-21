import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getPaymentMode, isMidtransConfigured } from "@/lib/payment";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ bookingCode: string }> }
) {
  const { bookingCode } = await context.params;
  const res = await query(
    `SELECT b.id, b.booking_code, b.service_type, b.start_at, b.end_at,
            b.pickup_location, b.dropoff_location, b.total_amount,
            b.booking_status, b.expires_at,
            v.name AS vehicle_name, v.images,
            c.full_name,
            p.id AS payment_id, p.method, p.status AS payment_status, p.proof_image_url, p.paid_at,
            COALESCE(
              (SELECT array_agg(vs.seat_number ORDER BY vs.row_index, vs.col_index)
               FROM booking_seats bs
               JOIN vehicle_seats vs ON vs.id = bs.vehicle_seat_id
               WHERE bs.booking_id = b.id),
              ARRAY[]::text[]
            ) AS seat_numbers
     FROM bookings b
     JOIN vehicles v ON v.id = b.vehicle_id
     JOIN customers c ON c.id = b.customer_id
     LEFT JOIN payments p ON p.booking_id = b.id
     WHERE b.booking_code = $1
     LIMIT 1`,
    [bookingCode]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Kode booking tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({
    data: res.rows[0],
    config: {
      paymentMode: getPaymentMode(),
      midtransConfigured: isMidtransConfigured(),
      sandboxAllowed: process.env.MIDTRANS_IS_PRODUCTION !== "true",
    },
  });
}
