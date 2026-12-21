import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import PrintTicketButton from "@/components/customer/PrintTicketButton";

export const dynamic = "force-dynamic";

export default async function TicketPage(context: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await context.params;
  const res = await query(
    `SELECT b.*,
            c.full_name, c.whatsapp_number,
            v.name AS vehicle_name, v.plate_number,
            p.status AS payment_status, p.method,
            COALESCE(
              (SELECT array_agg(vs.seat_number ORDER BY vs.row_index, vs.col_index)
               FROM booking_seats bs
               JOIN vehicle_seats vs ON vs.id = bs.vehicle_seat_id
               WHERE bs.booking_id = b.id),
              ARRAY[]::text[]
            ) AS seat_numbers
     FROM bookings b
     JOIN customers c ON c.id = b.customer_id
     JOIN vehicles v ON v.id = b.vehicle_id
     LEFT JOIN payments p ON p.booking_id = b.id
     WHERE b.booking_code = $1
     LIMIT 1`,
    [code]
  );

  if (res.rows.length === 0) {
    notFound();
  }

  const b = res.rows[0];
  const qrPayload = JSON.stringify({
    code: b.booking_code,
    token: b.ticket_token,
    vehicle: b.vehicle_name,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 220, margin: 1 });

  return (
    <div className="min-h-screen bg-slate-100 py-10 px-4 text-slate-900">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-blue-600 text-white p-6 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-blue-100">E-Ticket / Invoice Digital</div>
            <h1 className="text-2xl font-bold mt-0.5">RentC</h1>
          </div>
          <div className="text-right">
            <div className="text-xs text-blue-100">Kode Booking</div>
            <div className="font-mono font-bold text-lg">{b.booking_code}</div>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-6 items-start">
          <div className="sm:col-span-2 space-y-3 text-sm">
            <div>
              <span className="text-slate-500">Status Booking:</span>{" "}
              <span className="font-bold text-emerald-700">{b.booking_status}</span>
            </div>
            <div>
              <span className="text-slate-500">Status Pembayaran:</span>{" "}
              <span className="font-semibold">{b.payment_status}</span>
            </div>
            <hr className="border-slate-100" />
            <div>
              <span className="text-slate-500">Nama Pemesan:</span>{" "}
              <strong>{b.full_name}</strong>
            </div>
            <div>
              <span className="text-slate-500">Armada:</span>{" "}
              <strong>
                {b.vehicle_name} ({b.plate_number})
              </strong>
            </div>
            {Array.isArray(b.seat_numbers) && b.seat_numbers.length > 0 && (
              <div>
                <span className="text-slate-500">Nomor Kursi:</span>{" "}
                <strong>{b.seat_numbers.join(", ")}</strong>
              </div>
            )}
            <div>
              <span className="text-slate-500">Berangkat / Jemput:</span>{" "}
              {new Date(b.start_at).toLocaleString("id-ID")}
            </div>
            <div>
              <span className="text-slate-500">Lokasi:</span> {b.pickup_location} →{" "}
              {b.dropoff_location}
            </div>
            <div className="text-lg font-bold text-blue-600 pt-2">
              Total: Rp {Number(b.total_amount).toLocaleString("id-ID")}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-xl p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt="QR Code Tiket" className="w-40 h-40" />
            <div className="text-[11px] text-slate-500 text-center mt-2">
              Tunjukkan QR Code ini saat penjemputan/boarding.
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end print:hidden">
          <PrintTicketButton />
        </div>
      </div>
    </div>
  );
}
