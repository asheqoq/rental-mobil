import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";

// Endpoint simulasi khusus mode sandbox / testing project sekolah
export async function POST(req: NextRequest) {
  if (process.env.MIDTRANS_IS_PRODUCTION === "true") {
    return NextResponse.json(
      { error: "Simulasi tidak tersedia di mode produksi" },
      { status: 403 }
    );
  }

  try {
    const { bookingCode } = await req.json();
    if (!bookingCode) {
      return NextResponse.json({ error: "Kode booking wajib diisi" }, { status: 400 });
    }

    await withTransaction(async (client) => {
      const bRes = await client.query<{
        id: number;
        booking_status: string;
        full_name: string;
        whatsapp_number: string;
      }>(
        `SELECT b.id, b.booking_status, c.full_name, c.whatsapp_number
         FROM bookings b
         JOIN customers c ON c.id = b.customer_id
         WHERE b.booking_code = $1`,
        [bookingCode]
      );

      if (bRes.rows.length === 0) {
        throw new Error("Kode booking tidak ditemukan");
      }
      const b = bRes.rows[0];
      if (!["PENDING_PAYMENT", "WAITING_VERIFICATION"].includes(b.booking_status)) {
        throw new Error("Pesanan sudah lunas atau dibatalkan");
      }

      await client.query(
        `UPDATE payments
         SET method = 'GATEWAY_SANDBOX', status = 'PAID', gateway_order_id = $1,
             gateway_ref = $2, paid_at = NOW(), verified_at = NOW()
         WHERE booking_id = $3`,
        [bookingCode, `SIM-${Date.now()}`, b.id]
      );
      await client.query(
        `UPDATE bookings SET booking_status = 'CONFIRMED' WHERE id = $1`,
        [b.id]
      );

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const waMsg = `Halo ${b.full_name}, pembayaran Sandbox untuk ${bookingCode} berhasil! Lihat E-Ticket Anda di: ${appUrl}/tiket/${bookingCode}`;
      await client.query(
        `INSERT INTO whatsapp_logs (booking_id, recipient_phone, template_code, message_body, status)
         VALUES ($1, $2, 'PAYMENT_VERIFIED', $3, 'SIMULATED')`,
        [b.id, b.whatsapp_number, waMsg]
      );
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memproses simulasi sandbox";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
