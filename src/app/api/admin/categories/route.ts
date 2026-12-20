import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { categorySchema } from "@/lib/validators";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await query(`SELECT * FROM service_categories ORDER BY id ASC`);
  return NextResponse.json({ data: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const { name, vehicleType, slug, isActive } = parsed.data;
  try {
    const res = await query(
      `INSERT INTO service_categories (name, vehicle_type, slug, is_active)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, vehicleType, slug, isActive]
    );
    return NextResponse.json({ data: res.rows[0] }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan kategori";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
