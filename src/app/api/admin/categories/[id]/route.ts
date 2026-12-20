import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { categorySchema } from "@/lib/validators";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const { name, vehicleType, slug, isActive } = parsed.data;
  const res = await query(
    `UPDATE service_categories
     SET name = $1, vehicle_type = $2, slug = $3, is_active = $4
     WHERE id = $5 RETURNING *`,
    [name, vehicleType, slug, isActive, Number(id)]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Kategori tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ data: res.rows[0] });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  try {
    await query(`DELETE FROM service_categories WHERE id = $1`, [Number(id)]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Kategori masih digunakan oleh data kendaraan" },
      { status: 400 }
    );
  }
}
