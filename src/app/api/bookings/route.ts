import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import { bookingSchema } from "@/lib/validators";
import { checkRateLimit, generateBookingCode, generateTicketToken } from "@/lib/security";
import { verifyTurnstile } from "@/lib/turnstile";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`booking:${ip}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan pemesanan. Coba lagi beberapa menit lagi." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pemesanan tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const captchaOk = await verifyTurnstile(data.captchaToken);
    if (!captchaOk) {
      return NextResponse.json(
        { error: "Verifikasi anti-bot (CAPTCHA) gagal. Silakan coba lagi." },
        { status: 400 }
      );
    }

    const startDate = new Date(data.startAt);
    const endDate = new Date(data.endAt);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate <= startDate) {
      return NextResponse.json(
        { error: "Tanggal selesai harus lebih besar dari tanggal mulai" },
        { status: 400 }
      );
    }

    const result = await withTransaction(async (client) => {
      const vehRes = await client.query<{
        id: number;
        name: string;
        base_price: string;
        status: string;
      }>(`SELECT id, name, base_price, status FROM vehicles WHERE id = $1`, [data.vehicleId]);

      if (vehRes.rows.length === 0 || vehRes.rows[0].status !== "AVAILABLE") {
        throw new Error("Kendaraan tidak tersedia");
      }

      let subtotal = 0;

      if (data.serviceType === "BUS") {
        if (!data.scheduleId) {
          throw new Error("Jadwal bus wajib dipilih");
        }
        if (data.seatIds.length === 0) {
          throw new Error("Pilih minimal 1 nomor kursi bus");
        }

        const schedRes = await client.query<{
          id: number;
          vehicle_id: number;
          seat_price: string;
          status: string;
        }>(
          `SELECT id, vehicle_id, seat_price, status FROM schedules WHERE id = $1`,
          [data.scheduleId]
        );

        if (schedRes.rows.length === 0 || schedRes.rows[0].status !== "SCHEDULED") {
          throw new Error("Jadwal bus tidak tersedia");
        }

        const sched = schedRes.rows[0];
        if (sched.vehicle_id !== data.vehicleId) {
          throw new Error("Kendaraan tidak sesuai dengan jadwal yang dipilih");
        }

        // Cek apakah ada kursi yang sudah terisi aktif
        const uniqueSeatIds = [...new Set(data.seatIds)];
        const conflictSeats = await client.query<{ seat_number: string }>(
          `SELECT vs.seat_number
           FROM booking_seats bs
           JOIN vehicle_seats vs ON vs.id = bs.vehicle_seat_id
           WHERE bs.schedule_id = $1
             AND bs.vehicle_seat_id = ANY($2::int[])
             AND bs.is_active = TRUE`,
          [data.scheduleId, uniqueSeatIds]
        );

        if (conflictSeats.rows.length > 0) {
          const list = conflictSeats.rows.map((r) => r.seat_number).join(", ");
          throw new Error(`Kursi ${list} sudah dipesan pelanggan lain. Silakan pilih kursi lain.`);
        }

        subtotal = Number(sched.seat_price) * uniqueSeatIds.length;
      } else {
        // CAR: Cek bentrok rentang tanggal
        const conflictCar = await client.query(
          `SELECT id FROM bookings
           WHERE vehicle_id = $1
             AND service_type = 'CAR'
             AND booking_status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED', 'ONGOING')
             AND start_at < $3
             AND end_at > $2
           LIMIT 1`,
          [data.vehicleId, startDate.toISOString(), endDate.toISOString()]
        );

        if (conflictCar.rows.length > 0) {
          throw new Error(
            "Mobil sudah dipesan pada tanggal tersebut. Silakan pilih tanggal atau armada lain."
          );
        }

        const diffMs = endDate.getTime() - startDate.getTime();
        const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        subtotal = Number(vehRes.rows[0].base_price) * days;
      }

      // Simpan customer
      const custRes = await client.query<{ id: number }>(
        `INSERT INTO customers (full_name, ktp_number, whatsapp_number, email, address)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          data.fullName,
          data.ktpNumber,
          data.whatsappNumber,
          data.email || null,
          data.address || null,
        ]
      );

      const bookingCode = generateBookingCode();
      const ticketToken = generateTicketToken();
      const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 jam

      const bookingRes = await client.query<{ id: number }>(
        `INSERT INTO bookings (
           booking_code, customer_id, vehicle_id, schedule_id, service_type,
           start_at, end_at, pickup_location, dropoff_location,
           subtotal, discount_amount, total_amount, booking_status,
           customer_notes, ticket_token, expires_at
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, $9,
           $10, 0, $10, 'PENDING_PAYMENT',
           $11, $12, $13
         ) RETURNING id`,
        [
          bookingCode,
          custRes.rows[0].id,
          data.vehicleId,
          data.serviceType === "BUS" ? data.scheduleId : null,
          data.serviceType,
          startDate.toISOString(),
          endDate.toISOString(),
          data.pickupLocation,
          data.dropoffLocation,
          subtotal,
          data.customerNotes || null,
          ticketToken,
          expiresAt.toISOString(),
        ]
      );

      const bookingId = bookingRes.rows[0].id;

      // Kunci kursi bus menggunakan lock_key UNIQUE
      if (data.serviceType === "BUS" && data.scheduleId) {
        const uniqueSeatIds = [...new Set(data.seatIds)];
        for (const seatId of uniqueSeatIds) {
          await client.query(
            `INSERT INTO booking_seats (booking_id, schedule_id, vehicle_seat_id, passenger_name, is_active, lock_key)
             VALUES ($1, $2, $3, $4, TRUE, $5)`,
            [bookingId, data.scheduleId, seatId, data.fullName, `${data.scheduleId}-${seatId}`]
          );
        }
      }

      // Buat record pembayaran UNPAID
      await client.query(
        `INSERT INTO payments (booking_id, method, amount, status)
         VALUES ($1, $2, $3, 'UNPAID')`,
        [bookingId, data.paymentMethod, subtotal]
      );

      // Catat log WhatsApp simulasi (pesanan dibuat)
      const waMsg = `Halo ${data.fullName}, pesanan ${bookingCode} di RentC berhasil dibuat. Total: Rp ${subtotal.toLocaleString("id-ID")}. Silakan selesaikan pembayaran sebelum ${expiresAt.toLocaleString("id-ID")}.`;
      await client.query(
        `INSERT INTO whatsapp_logs (booking_id, recipient_phone, template_code, message_body, status)
         VALUES ($1, $2, 'BOOKING_CREATED', $3, 'SIMULATED')`,
        [bookingId, data.whatsappNumber, waMsg]
      );

      return {
        bookingCode,
        totalAmount: subtotal,
        expiresAt: expiresAt.toISOString(),
      };
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (err: unknown) {
    // Handle PostgreSQL unique violation (lock_key bentrok)
    const pgErr = err as { code?: string; message?: string };
    if (pgErr.code === "23505") {
      return NextResponse.json(
        { error: "Salah satu kursi baru saja dipesan oleh pelanggan lain. Silakan pilih kursi berbeda." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: pgErr.message || "Gagal membuat pemesanan" },
      { status: 400 }
    );
  }
}
