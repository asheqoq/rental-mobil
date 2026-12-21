import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const status = req.nextUrl.searchParams.get("status") || "";
  const params: unknown[] = [];
  let where = "1=1";
  if (status) {
    params.push(status);
    where += ` AND b.booking_status = $${params.length}`;
  }

  const res = await query(
    `SELECT b.id, b.booking_code, b.service_type, b.start_at, b.end_at,
            b.total_amount, b.booking_status, b.created_at,
            c.full_name, c.whatsapp_number,
            v.name AS vehicle_name,
            p.id AS payment_id, p.method, p.status AS payment_status, p.proof_image_url
     FROM bookings b
     JOIN customers c ON c.id = b.customer_id
     JOIN vehicles v ON v.id = b.vehicle_id
     LEFT JOIN payments p ON p.booking_id = b.id
     WHERE ${where}
     ORDER BY b.created_at DESC`,
    params
  );

  return NextResponse.json({ data: res.rows });
}
