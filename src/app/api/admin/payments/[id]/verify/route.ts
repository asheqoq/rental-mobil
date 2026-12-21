import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const paymentId = Number(id);
  const { action } = await req.json(); // "APPROVE" | "REJECT"

  if (action !== "APPROVE" && action !== "REJECT") {
    return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
  }

  try {
    await withTransaction(async (client) => {
      const pRes = await client.query<{
        booking_id: number;
        booking_code: string;
        full_name: string;
        whatsapp_number: string;
      }>(
        `SELECT p.booking_id, b.booking_code, c.full_name, c.whatsapp_number
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         JOIN customers c ON c.id = b.customer_id
         WHERE p.id = $1`,
        [paymentId]
      );

      if (pRes.rows.length === 0) {
        throw new Error("Pembayaran tidak ditemukan");
      }

      const info = pRes.rows[0];
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

      if (action === "APPROVE") {
        await client.query(
          `UPDATE payments
           SET status = 'PAID', verified_by = $1, paid_at = COALESCE(paid_at, NOW()), verified_at = NOW()
           WHERE id = $2`,
          [session.id, paymentId]
        );
        await client.query(
          `UPDATE bookings SET booking_status = 'CONFIRMED' WHERE id = $1`,
          [info.booking_id]
        );

        const waMsg = `Halo ${info.full_name}, pembayaran untuk ${info.booking_code} sudah kami verifikasi! Lihat E-Ticket Anda di: ${appUrl}/tiket/${info.booking_code}`;
        await client.query(
          `INSERT INTO whatsapp_logs (booking_id, recipient_phone, template_code, message_body, status)
           VALUES ($1, $2, 'PAYMENT_VERIFIED', $3, 'SIMULATED')`,
          [info.booking_id, info.whatsapp_number, waMsg]
        );
      } else {
        await client.query(
          `UPDATE payments SET status = 'REJECTED', verified_by = $1, verified_at = NOW() WHERE id = $2`,
          [session.id, paymentId]
        );
        await client.query(
          `UPDATE bookings SET booking_status = 'REJECTED' WHERE id = $1`,
          [info.booking_id]
        );
        await client.query(
          `UPDATE booking_seats SET is_active = FALSE, lock_key = NULL WHERE booking_id = $1`,
          [info.booking_id]
        );

        const waMsg = `Halo ${info.full_name}, mohon maaf pesanan ${info.booking_code} belum dapat kami proses karena pembayaran ditolak. Silakan hubungi admin RentC.`;
        await client.query(
          `INSERT INTO whatsapp_logs (booking_id, recipient_phone, template_code, message_body, status)
           VALUES ($1, $2, 'BOOKING_REJECTED', $3, 'SIMULATED')`,
          [info.booking_id, info.whatsapp_number, waMsg]
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memverifikasi pembayaran";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
