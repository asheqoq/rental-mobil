import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

const ALLOWED_STATUS = new Set(["CONFIRMED", "ONGOING", "COMPLETED", "CANCELLED", "EXPIRED", "REJECTED"]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const bookingId = Number(id);
  const { status } = await req.json();

  if (!ALLOWED_STATUS.has(status)) {
    return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
  }

  await withTransaction(async (client) => {
    await client.query(`UPDATE bookings SET booking_status = $1 WHERE id = $2`, [status, bookingId]);

    if (["CANCELLED", "EXPIRED", "REJECTED"].includes(status)) {
      await client.query(
        `UPDATE booking_seats SET is_active = FALSE, lock_key = NULL WHERE booking_id = $1`,
        [bookingId]
      );
    }
  });

  return NextResponse.json({ ok: true });
}
