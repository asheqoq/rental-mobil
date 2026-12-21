import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { verifyMidtransSignature } from "@/lib/payment";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      transaction_id,
    } = body;

    const validSig = verifyMidtransSignature({
      orderId: String(order_id || ""),
      statusCode: String(status_code || ""),
      grossAmount: String(gross_amount || ""),
      signatureKey: String(signature_key || ""),
    });

    if (!validSig) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }

    const isPaid = transaction_status === "capture" || transaction_status === "settlement";
    const isFailed =
      transaction_status === "deny" ||
      transaction_status === "cancel" ||
      transaction_status === "expire";

    await withTransaction(async (client) => {
      const bRes = await client.query<{ id: number }>(
        `SELECT id FROM bookings WHERE booking_code = $1`,
        [String(order_id)]
      );
      if (bRes.rows.length === 0) return;
      const bookingId = bRes.rows[0].id;

      if (isPaid) {
        await client.query(
          `UPDATE payments
           SET status = 'PAID', gateway_order_id = $1, gateway_ref = $2, paid_at = NOW()
           WHERE booking_id = $3`,
          [String(order_id), String(transaction_id || ""), bookingId]
        );
        await client.query(
          `UPDATE bookings SET booking_status = 'CONFIRMED' WHERE id = $1`,
          [bookingId]
        );
      } else if (isFailed) {
        const nextStatus = transaction_status === "expire" ? "EXPIRED" : "REJECTED";
        await client.query(
          `UPDATE payments SET status = $1 WHERE booking_id = $2`,
          [nextStatus, bookingId]
        );
        await client.query(
          `UPDATE bookings SET booking_status = $1 WHERE id = $2`,
          [nextStatus, bookingId]
        );
        // Lepas kursi bus agar bisa dipesan orang lain
        await client.query(
          `UPDATE booking_seats SET is_active = FALSE, lock_key = NULL WHERE booking_id = $1`,
          [bookingId]
        );
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
