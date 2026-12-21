import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [templatesRes, logsRes] = await Promise.all([
    query(`SELECT * FROM whatsapp_templates ORDER BY id ASC`),
    query(
      `SELECT l.*, b.booking_code
       FROM whatsapp_logs l
       JOIN bookings b ON b.id = l.booking_id
       ORDER BY l.sent_at DESC
       LIMIT 50`
    ),
  ]);

  return NextResponse.json({
    templates: templatesRes.rows,
    logs: logsRes.rows,
    mode: process.env.WHATSAPP_MODE || "simulation",
  });
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, title, body } = await req.json();
  if (!id || !body) {
    return NextResponse.json({ error: "ID dan isi template wajib diisi" }, { status: 400 });
  }

  await query(
    `UPDATE whatsapp_templates SET title = $1, body = $2 WHERE id = $3`,
    [String(title || ""), String(body), Number(id)]
  );

  return NextResponse.json({ ok: true });
}
