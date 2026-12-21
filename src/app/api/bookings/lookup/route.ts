import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { checkRateLimit } from "@/lib/security";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`lookup:${ip}`, 15, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan cek booking. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const { bookingCode, whatsappNumber } = await req.json();
  const code = String(bookingCode || "").trim().toUpperCase();
  const wa = String(whatsappNumber || "").replace(/\D/g, "");

  if (!code || wa.length < 6) {
    return NextResponse.json(
      { error: "Masukkan Kode Booking dan Nomor WhatsApp yang valid" },
      { status: 400 }
    );
  }

  const res = await query(
    `SELECT b.booking_code, b.service_type, b.start_at, b.end_at,
            b.pickup_location, b.dropoff_location, b.total_amount,
            b.booking_status, b.expires_at,
            v.name AS vehicle_name,
            c.full_name, c.whatsapp_number, c.ktp_number,
            p.status AS payment_status,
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
     WHERE UPPER(b.booking_code) = $1
     LIMIT 1`,
    [code]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Data booking tidak ditemukan" }, { status: 404 });
  }

  const row = res.rows[0];
  const storedWa = String(row.whatsapp_number || "").replace(/\D/g, "");
  // Cocokkan nomor WA penuh atau 4+ digit terakhir setelah verifikasi
  if (storedWa !== wa && !storedWa.endsWith(wa)) {
    return NextResponse.json(
      { error: "Kode booking atau nomor WhatsApp tidak cocok" },
      { status: 403 }
    );
  }

  const ktp = String(row.ktp_number || "");
  const maskedKtp = ktp.length >= 8 ? `${ktp.slice(0, 4)}********${ktp.slice(-4)}` : "****";

  return NextResponse.json({
    data: {
      ...row,
      ktp_number: maskedKtp,
    },
  });
}
