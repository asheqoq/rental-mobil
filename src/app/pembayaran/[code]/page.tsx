"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, CreditCard, UploadCloud } from "lucide-react";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

interface BookingPayment {
  booking_code: string;
  service_type: string;
  vehicle_name: string;
  full_name: string;
  total_amount: string;
  booking_status: string;
  payment_status: string;
  method: string;
  proof_image_url: string | null;
  expires_at: string;
  seat_numbers: string[];
}

export default function PembayaranPage() {
  const params = useParams<{ code: string }>();
  const [data, setData] = useState<BookingPayment | null>(null);
  const [sandboxAllowed, setSandboxAllowed] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch(`/api/payments/${params.code}`);
    const json = await res.json();
    if (res.ok) {
      setData(json.data);
      setSandboxAllowed(Boolean(json.config?.sandboxAllowed));
    } else {
      setError(json.error || "Kode booking tidak ditemukan");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.code]);

  async function handleUploadProof(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !data) return;
    setError("");
    setMessage("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("bookingCode", data.booking_code);
      fd.append("file", file);
      const res = await fetch("/api/payments/upload-proof", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah bukti");
        return;
      }
      setMessage("Bukti pembayaran berhasil diunggah! Admin akan segera memverifikasi.");
      load();
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setUploading(false);
    }
  }

  async function handleSandboxPay() {
    if (!data) return;
    setError("");
    setMessage("");
    setSimulating(true);
    try {
      const res = await fetch("/api/payments/gateway-simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode: data.booking_code }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memproses simulasi sandbox");
        return;
      }
      setMessage("Pembayaran Sandbox berhasil dikonfirmasi!");
      load();
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setSimulating(false);
    }
  }

  const isConfirmed =
    data && ["CONFIRMED", "ONGOING", "COMPLETED"].includes(data.booking_status);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
        )}

        {!data ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Memuat informasi pembayaran...
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="text-xs text-slate-500">Kode Booking</div>
                <div className="text-2xl font-mono font-bold text-slate-900">
                  {data.booking_code}
                </div>
                <div className="text-sm text-slate-600 mt-1">
                  {data.vehicle_name} • {data.full_name}
                  {data.seat_numbers.length > 0 && ` • Kursi ${data.seat_numbers.join(", ")}`}
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                {data.booking_status}
              </span>
            </div>

            <div className="flex items-center justify-between bg-slate-50 rounded-xl p-4 border border-slate-200">
              <span className="text-sm text-slate-600">Total Pembayaran</span>
              <span className="text-2xl font-bold text-blue-600">
                Rp {Number(data.total_amount).toLocaleString("id-ID")}
              </span>
            </div>

            {isConfirmed ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="text-lg font-bold text-emerald-900">
                  Pembayaran Terkonfirmasi!
                </h2>
                <p className="text-sm text-emerald-700">
                  E-Ticket digital dan QR Code kamu sudah siap digunakan.
                </p>
                <Link
                  href={`/tiket/${data.booking_code}`}
                  className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition"
                >
                  Lihat E-Ticket &amp; QR Code
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="border border-slate-200 rounded-xl p-5 space-y-2">
                  <h2 className="font-bold text-base">1. Transfer Manual (Upload Bukti)</h2>
                  <p className="text-sm text-slate-600">
                    Transfer ke rekening berikut lalu unggah foto/screenshot bukti pembayaran:
                  </p>
                  <div className="bg-slate-50 rounded-lg p-3 text-sm font-mono">
                    BCA: <strong>1234567890</strong> a/n PT RentC Indonesia
                  </div>

                  <label className="mt-3 flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl py-4 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <UploadCloud className="w-5 h-5 text-blue-600" />
                    <span>
                      {uploading
                        ? "Mengunggah bukti..."
                        : data.proof_image_url
                        ? "Ganti Bukti Pembayaran"
                        : "Unggah Bukti Transfer (JPG/PNG/WEBP, maks 2 MB)"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadProof}
                      className="hidden"
                    />
                  </label>

                  {data.proof_image_url && (
                    <div className="pt-2">
                      <div className="text-xs text-slate-500 mb-1">Bukti terunggah:</div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={data.proof_image_url}
                        alt="Bukti pembayaran"
                        className="max-h-48 rounded-lg border border-slate-200"
                      />
                    </div>
                  )}
                </div>

                {sandboxAllowed && (
                  <div className="border border-indigo-200 bg-indigo-50/50 rounded-xl p-5 space-y-3">
                    <h2 className="font-bold text-base text-indigo-900">
                      2. Payment Gateway (Mode Sandbox / Testing)
                    </h2>
                    <p className="text-xs text-indigo-700">
                      Untuk demo sekolah, klik tombol di bawah untuk mensimulasikan pembayaran otomatis lunas via Midtrans Sandbox.
                    </p>
                    <button
                      type="button"
                      disabled={simulating}
                      onClick={handleSandboxPay}
                      className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      {simulating ? "Memproses..." : "Bayar Sekarang (Simulasi Sandbox)"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}
