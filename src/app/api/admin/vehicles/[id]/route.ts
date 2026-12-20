import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { vehicleSchema } from "@/lib/validators";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();
  const parsed = vehicleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const v = parsed.data;
  const res = await query(
    `UPDATE vehicles
     SET category_id = $1, name = $2, plate_number = $3, brand = $4, capacity = $5,
         base_price = $6, facilities = $7::jsonb, images = $8::jsonb, seat_layout_type = $9, status = $10
     WHERE id = $11 RETURNING *`,
    [
      v.categoryId,
      v.name,
      v.plateNumber,
      v.brand,
      v.capacity,
      v.basePrice,
      JSON.stringify(v.facilities),
      JSON.stringify(v.images),
      v.seatLayoutType ?? null,
      v.status,
      Number(id),
    ]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Kendaraan tidak ditemukan" }, { status: 404 });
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
    await query(`DELETE FROM vehicles WHERE id = $1`, [Number(id)]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Kendaraan tidak bisa dihapus karena sudah memiliki jadwal/transaksi" },
      { status: 400 }
    );
  }
}
