import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { vehicleSchema } from "@/lib/validators";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await query(
    `SELECT v.*, c.name AS category_name, c.vehicle_type
     FROM vehicles v
     JOIN service_categories c ON c.id = v.category_id
     ORDER BY v.id DESC`
  );
  return NextResponse.json({ data: res.rows });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = vehicleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const v = parsed.data;
  try {
    const created = await withTransaction(async (client) => {
      const catRes = await client.query<{ vehicle_type: "CAR" | "BUS" }>(
        `SELECT vehicle_type FROM service_categories WHERE id = $1`,
        [v.categoryId]
      );
      if (catRes.rows.length === 0) {
        throw new Error("Kategori tidak ditemukan");
      }

      const vRes = await client.query(
        `INSERT INTO vehicles (category_id, name, plate_number, brand, capacity, base_price, facilities, images, seat_layout_type, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10)
         RETURNING *`,
        [
          v.categoryId,
          v.name,
          v.plateNumber,
          v.brand,
          v.capacity,
          v.basePrice,
          JSON.stringify(v.facilities),
          JSON.stringify(v.images),
          v.seatLayoutType ?? (catRes.rows[0].vehicle_type === "BUS" ? "2-2" : null),
          v.status,
        ]
      );

      const newVehicle = vRes.rows[0];

      // Jika bus, otomatis buat daftar kursi berdasarkan kapasitas (layout 2-2)
      if (catRes.rows[0].vehicle_type === "BUS") {
        const cols = ["A", "B", "C", "D"];
        let count = 0;
        let row = 1;
        while (count < v.capacity) {
          for (let c = 0; c < cols.length && count < v.capacity; c++) {
            await client.query(
              `INSERT INTO vehicle_seats (vehicle_id, seat_number, row_index, col_index)
               VALUES ($1, $2, $3, $4)`,
              [newVehicle.id, `${row}${cols[c]}`, row, c + 1]
            );
            count++;
          }
          row++;
        }
      }

      return newVehicle;
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah kendaraan";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
