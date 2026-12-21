"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

interface LookupResult {
  booking_code: string;
  service_type: string;
  vehicle_name: string;
  full_name: string;
  ktp_number: string;
  pickup_location: string;
  dropoff_location: string;
  start_at: string;
  total_amount: string;
  booking_status: string;
  payment_status: string;
  seat_numbers: string[];
}

export default function CekBookingPage() {
  const [bookingCode, setBookingCode] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/bookings/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode, whatsappNumber }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Data tidak ditemukan");
        return;
      }
      setResult(json.data);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-slate-900">Cek Status Booking</h1>
          <p className="text-sm text-slate-500 mt-1">
            Masukkan Kode Booking dan Nomor WhatsApp yang dipakai saat memesan.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kode Booking
            </label>
            <input
              required
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono"
              placeholder="RTC-20261220-XXXXXX"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor WhatsApp
            </label>
            <input
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="081234567890"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {loading ? "Mencari..." : "Cek Pesanan"}
          </button>
        </form>

        {result && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="font-mono font-bold text-lg">{result.booking_code}</div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                {result.booking_status}
              </span>
            </div>
            <div className="text-sm space-y-1.5">
              <div>Pemesan: <strong>{result.full_name}</strong> (KTP: {result.ktp_number})</div>
              <div>Armada: <strong>{result.vehicle_name}</strong></div>
              {result.seat_numbers.length > 0 && (
                <div>Kursi: <strong>{result.seat_numbers.join(", ")}</strong></div>
              )}
              <div>Rute/Lokasi: {result.pickup_location} → {result.dropoff_location}</div>
              <div>Status Bayar: <strong>{result.payment_status}</strong></div>
              <div className="text-base font-bold text-blue-600 pt-1">
                Total: Rp {Number(result.total_amount).toLocaleString("id-ID")}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {["PENDING_PAYMENT", "WAITING_VERIFICATION"].includes(result.booking_status) && (
                <Link
                  href={`/pembayaran/${result.booking_code}`}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg"
                >
                  Lanjutkan Pembayaran
                </Link>
              )}
              {["CONFIRMED", "ONGOING", "COMPLETED"].includes(result.booking_status) && (
                <Link
                  href={`/tiket/${result.booking_code}`}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg"
                >
                  Lihat E-Ticket &amp; QR Code
                </Link>
              )}
            </div>
          </div>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}
