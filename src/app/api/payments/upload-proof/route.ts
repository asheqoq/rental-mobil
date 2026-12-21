import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { withTransaction } from "@/lib/db";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const EXT_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const bookingCode = String(formData.get("bookingCode") || "").trim();
    const file = formData.get("file");

    if (!bookingCode) {
      return NextResponse.json({ error: "Kode booking wajib diisi" }, { status: 400 });
    }
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Bukti pembayaran wajib diunggah" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Format file harus JPG, PNG, atau WEBP" },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: "Ukuran file maksimal 2 MB" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext = EXT_MAP[file.type] || ".jpg";
    const fileName = `${crypto.randomUUID()}${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "proofs");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, fileName), buffer);
    const proofUrl = `/uploads/proofs/${fileName}`;

    await withTransaction(async (client) => {
      const bRes = await client.query<{ id: number; booking_status: string }>(
        `SELECT id, booking_status FROM bookings WHERE booking_code = $1`,
        [bookingCode]
      );
      if (bRes.rows.length === 0) {
        throw new Error("Kode booking tidak ditemukan");
      }
      const booking = bRes.rows[0];
      if (!["PENDING_PAYMENT", "WAITING_VERIFICATION"].includes(booking.booking_status)) {
        throw new Error("Pesanan ini sudah diproses dan tidak bisa unggah bukti lagi");
      }

      await client.query(
        `UPDATE payments
         SET proof_image_url = $1, status = 'WAITING_VERIFICATION'
         WHERE booking_id = $2`,
        [proofUrl, booking.id]
      );
      await client.query(
        `UPDATE bookings
         SET booking_status = 'WAITING_VERIFICATION'
         WHERE id = $1`,
        [booking.id]
      );
    });

    return NextResponse.json({ ok: true, proofUrl });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal mengunggah bukti pembayaran";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
