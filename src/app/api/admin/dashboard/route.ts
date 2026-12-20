import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [vehiclesRes, bookingsRes, pendingRes, revenueRes] = await Promise.all([
    query<{ count: string }>(`SELECT COUNT(*) AS count FROM vehicles`),
    query<{ count: string }>(`SELECT COUNT(*) AS count FROM bookings`),
    query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM bookings WHERE booking_status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION')`
    ),
    query<{ total: string | null }>(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'PAID'`
    ),
  ]);

  return NextResponse.json({
    totalVehicles: Number(vehiclesRes.rows[0]?.count ?? 0),
    totalBookings: Number(bookingsRes.rows[0]?.count ?? 0),
    pendingVerification: Number(pendingRes.rows[0]?.count ?? 0),
    totalRevenue: Number(revenueRes.rows[0]?.total ?? 0),
  });
}
