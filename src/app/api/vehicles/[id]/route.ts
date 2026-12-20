import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  const res = await query(
    `SELECT v.*, c.name AS category_name, c.vehicle_type
     FROM vehicles v
     JOIN service_categories c ON c.id = v.category_id
     WHERE v.id = $1 LIMIT 1`,
    [numId]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Kendaraan tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ data: res.rows[0] });
}
