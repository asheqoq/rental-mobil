"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, MessageSquare, XCircle } from "lucide-react";

interface BookingDetail {
  id: number;
  booking_code: string;
  service_type: string;
  full_name: string;
  ktp_number: string;
  whatsapp_number: string;
  email: string | null;
  vehicle_name: string;
  plate_number: string;
  pickup_location: string;
  dropoff_location: string;
  start_at: string;
  end_at: string;
  total_amount: string;
  booking_status: string;
  payment_id: number;
  method: string;
  payment_status: string;
  proof_image_url: string | null;
  seat_numbers: string[];
}

export default function AdminPemesananDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<BookingDetail | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch(`/api/admin/bookings/${params.id}`);
    const json = await res.json();
    if (res.ok) setData(json.data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function handleVerify(action: "APPROVE" | "REJECT") {
    if (!data) return;
    setBusy(true);
    await fetch(`/api/admin/payments/${data.payment_id}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    load();
  }

  async function handleStatus(status: string) {
    if (!data) return;
    setBusy(true);
    await fetch(`/api/admin/bookings/${data.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setBusy(false);
    load();
  }

  if (!data) {
    return <div className="text-slate-500">Memuat detail pesanan...</div>;
  }

  const waNumber = data.whatsapp_number.replace(/^0/, "62").replace(/\D/g, "");
  const waText = encodeURIComponent(
    `Halo ${data.full_name}, ini konfirmasi dari RentC untuk kode booking ${data.booking_code} (${data.vehicle_name}). Status saat ini: ${data.booking_status}.`
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        href="/admin/pemesanan"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali ke daftar pemesanan
      </Link>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs text-slate-500">Kode Booking</div>
            <h1 className="text-2xl font-mono font-bold">{data.booking_code}</h1>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
            {data.booking_status}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1">
            <div className="font-semibold text-slate-800">Data Pelanggan</div>
            <div>Nama: {data.full_name}</div>
            <div>KTP: {data.ktp_number}</div>
            <div>WhatsApp: {data.whatsapp_number}</div>
            <div>Email: {data.email || "-"}</div>
          </div>
          <div className="space-y-1">
            <div className="font-semibold text-slate-800">Detail Perjalanan</div>
            <div>
              Armada: {data.vehicle_name} ({data.plate_number})
            </div>
            {data.seat_numbers.length > 0 && (
              <div>Kursi: {data.seat_numbers.join(", ")}</div>
            )}
            <div>Jemput: {data.pickup_location}</div>
            <div>Tujuan: {data.dropoff_location}</div>
            <div className="font-bold text-blue-600 pt-1">
              Total: Rp {Number(data.total_amount).toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        {data.proof_image_url && (
          <div className="border-t border-slate-100 pt-4">
            <div className="text-sm font-semibold mb-2">Bukti Pembayaran</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.proof_image_url}
              alt="Bukti bayar"
              className="max-h-72 rounded-lg border border-slate-200"
            />
          </div>
        )}

        <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-2">
          {["PENDING_PAYMENT", "WAITING_VERIFICATION"].includes(data.booking_status) && (
            <>
              <button
                disabled={busy}
                onClick={() => handleVerify("APPROVE")}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Verifikasi Lunas &amp; Terima
              </button>
              <button
                disabled={busy}
                onClick={() => handleVerify("REJECT")}
                className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
              >
                <XCircle className="w-4 h-4" /> Tolak Pesanan
              </button>
            </>
          )}

          {data.booking_status === "CONFIRMED" && (
            <button
              disabled={busy}
              onClick={() => handleStatus("ONGOING")}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
            >
              Mulai Perjalanan (ONGOING)
            </button>
          )}

          {data.booking_status === "ONGOING" && (
            <button
              disabled={busy}
              onClick={() => handleStatus("COMPLETED")}
              className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer"
            >
              Tandai Selesai (COMPLETED)
            </button>
          )}

          <a
            href={`https://wa.me/${waNumber}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            <MessageSquare className="w-4 h-4" /> Kirim Konfirmasi WA
          </a>
        </div>
      </div>
    </div>
  );
}
