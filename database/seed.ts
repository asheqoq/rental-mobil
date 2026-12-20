import "dotenv/config";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { pool } from "../src/lib/db";

async function seed() {
  console.log("Menyiapkan tabel dari database/schema.sql...");
  const schemaPath = path.join(__dirname, "schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf-8");
  await pool.query(schemaSql);

  console.log("Mulai mengisi data awal (seeding) RentC ke PostgreSQL...");

  // 1. Admin Demo
  const passwordHash = await bcrypt.hash("admin123", 10);
  await pool.query(
    `INSERT INTO admin_users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING`,
    ["Admin RentC", "admin@rentc.id", passwordHash, "SUPER_ADMIN"]
  );

  // 2. Kategori Layanan
  const categories = [
    ["Mobil Lepas Kunci", "CAR", "mobil-lepas-kunci"],
    ["Mobil + Sopir", "CAR", "mobil-dengan-sopir"],
    ["Bus AKAP", "BUS", "bus-akap"],
    ["Bus Pariwisata", "BUS", "bus-pariwisata"],
  ];

  for (const [name, type, slug] of categories) {
    await pool.query(
      `INSERT INTO service_categories (name, vehicle_type, slug)
       VALUES ($1, $2, $3)
       ON CONFLICT (slug) DO NOTHING`,
      [name, type, slug]
    );
  }

  const catRes = await pool.query(`SELECT id, slug FROM service_categories`);
  const catMap = Object.fromEntries(catRes.rows.map((r) => [r.slug, r.id]));

  // 3. Armada Mobil & Bus
  await pool.query(
    `INSERT INTO vehicles (category_id, name, plate_number, brand, capacity, base_price, facilities, images, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, 'AVAILABLE')
     ON CONFLICT (plate_number) DO NOTHING`,
    [
      catMap["mobil-lepas-kunci"],
      "Toyota Avanza Veloz",
      "B 1234 RTC",
      "Toyota",
      7,
      350000,
      JSON.stringify(["AC Double Blower", "Audio Bluetooth", "Airbag", "USB Charger"]),
      JSON.stringify(["/images/avanza.jpg"]),
    ]
  );

  await pool.query(
    `INSERT INTO vehicles (category_id, name, plate_number, brand, capacity, base_price, facilities, images, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, 'AVAILABLE')
     ON CONFLICT (plate_number) DO NOTHING`,
    [
      catMap["mobil-dengan-sopir"],
      "Toyota Innova Zenix",
      "B 5678 RTC",
      "Toyota",
      7,
      650000,
      JSON.stringify(["AC", "Captain Seat", "Sopir Berpengalaman", "WiFi"]),
      JSON.stringify(["/images/innova.jpg"]),
    ]
  );

  await pool.query(
    `INSERT INTO vehicles (category_id, name, plate_number, brand, capacity, base_price, facilities, images, seat_layout_type, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, '2-2', 'AVAILABLE')
     ON CONFLICT (plate_number) DO NOTHING`,
    [
      catMap["bus-akap"],
      "RentC Executive Bus",
      "B 9001 BUS",
      "Mercedes-Benz",
      16,
      150000,
      JSON.stringify(["AC", "Reclining Seat", "USB Port", "WiFi", "Bagasi Luas"]),
      JSON.stringify(["/images/bus.jpg"]),
    ]
  );

  const busRes = await pool.query(`SELECT id FROM vehicles WHERE plate_number = 'B 9001 BUS'`);
  const busId = busRes.rows[0]?.id;

  if (busId) {
    const cols = ["A", "B", "C", "D"];
    for (let row = 1; row <= 4; row++) {
      for (let colIdx = 0; colIdx < cols.length; colIdx++) {
        await pool.query(
          `INSERT INTO vehicle_seats (vehicle_id, seat_number, row_index, col_index)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (vehicle_id, seat_number) DO NOTHING`,
          [busId, `${row}${cols[colIdx]}`, row, colIdx + 1]
        );
      }
    }

    // 4. Rute & Jadwal Bus
    let routeRes = await pool.query(
      `SELECT id FROM routes WHERE origin = 'Jakarta' AND destination = 'Bandung' LIMIT 1`
    );
    if (routeRes.rows.length === 0) {
      routeRes = await pool.query(
        `INSERT INTO routes (origin, destination, distance_km, estimated_minutes, base_fare)
         VALUES ('Jakarta', 'Bandung', 150, 180, 150000)
         RETURNING id`
      );
    }
    const routeId = routeRes.rows[0].id;

    const schedCheck = await pool.query(
      `SELECT id FROM schedules WHERE vehicle_id = $1 AND route_id = $2 LIMIT 1`,
      [busId, routeId]
    );
    if (schedCheck.rows.length === 0) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(8, 0, 0, 0);
      const arrival = new Date(tomorrow);
      arrival.setHours(11, 0, 0, 0);

      await pool.query(
        `INSERT INTO schedules (vehicle_id, route_id, departure_at, arrival_at, seat_price, status)
         VALUES ($1, $2, $3, $4, 150000, 'SCHEDULED')`,
        [busId, routeId, tomorrow, arrival]
      );
    }
  }

  // 5. Template WhatsApp
  const templates = [
    [
      "BOOKING_CREATED",
      "Pesanan Dibuat",
      "Halo {{nama}}, pesanan *{{kode_booking}}* di RentC berhasil dibuat. Total pembayaran: Rp {{total}}. Silakan selesaikan pembayaran sebelum batas waktu.",
    ],
    [
      "PAYMENT_VERIFIED",
      "Pembayaran Terverifikasi",
      "Halo {{nama}}, pembayaran untuk *{{kode_booking}}* sudah kami verifikasi! Lihat E-Ticket Anda di: {{link_tiket}}",
    ],
    [
      "BOOKING_REJECTED",
      "Pesanan Ditolak",
      "Halo {{nama}}, mohon maaf pesanan *{{kode_booking}}* belum dapat kami proses. Silakan hubungi admin RentC untuk informasi lebih lanjut.",
    ],
  ];

  for (const [code, title, body] of templates) {
    await pool.query(
      `INSERT INTO whatsapp_templates (code, title, body)
       VALUES ($1, $2, $3)
       ON CONFLICT (code) DO NOTHING`,
      [code, title, body]
    );
  }

  console.log("Seeding selesai! Login admin demo: admin@rentc.id / admin123");
}

seed()
  .catch((err) => {
    console.error("Gagal seeding:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
