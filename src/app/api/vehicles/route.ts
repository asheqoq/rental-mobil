import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const params: unknown[] = [];
  let where = `v.status = 'AVAILABLE'`;

  if (type === "CAR" || type === "BUS") {
    params.push(type);
    where += ` AND c.vehicle_type = $${params.length}`;
  }

  const res = await query(
    `SELECT v.*, c.name AS category_name, c.vehicle_type
     FROM vehicles v
     JOIN service_categories c ON c.id = v.category_id
     WHERE ${where}
     ORDER BY v.id ASC`,
    params
  );

  return NextResponse.json({ data: res.rows });
}
