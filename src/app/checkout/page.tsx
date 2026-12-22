"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";
import TurnstileWidget from "@/components/TurnstileWidget";

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const serviceType = (searchParams.get("serviceType") || "CAR") as "CAR" | "BUS";
  const vehicleId = Number(searchParams.get("vehicleId") || 0);
  const vehicleName = searchParams.get("vehicleName") || "";
  const scheduleId = searchParams.get("scheduleId");
  const seatIds = (searchParams.get("seatIds") || "")
    .split(",")
    .map(Number)
    .filter(Boolean);
  const seatLabels = searchParams.get("seatLabels") || "";
  const startAt = searchParams.get("startAt") || "";
  const endAt = searchParams.get("endAt") || "";
  const pickupLocation = searchParams.get("pickupLocation") || "";
  const dropoffLocation = searchParams.get("dropoffLocation") || "";
  const totalEstimate = Number(searchParams.get("totalEstimate") || 0);

  const [fullName, setFullName] = useState("");
  const [ktpNumber, setKtpNumber] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [email, setEmail] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"BANK_TRANSFER" | "EWALLET_MANUAL" | "GATEWAY_SANDBOX">(
    "BANK_TRANSFER"
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType,
          vehicleId,
          scheduleId: scheduleId ? Number(scheduleId) : null,
          seatIds,
          startAt,
          endAt,
          pickupLocation,
          dropoffLocation,
          fullName,
          ktpNumber,
          whatsappNumber,
          email,
          customerNotes,
          paymentMethod,
          captchaToken,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal membuat pemesanan");
        setCaptchaResetKey((k) => k + 1);
        return;
      }
      router.push(`/pembayaran/${json.data.bookingCode}`);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setSubmitting(false);
    }
  }

  if (!vehicleId || !startAt || !endAt) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
        Data pemesanan tidak lengkap. Silakan pilih mobil atau jadwal bus terlebih dahulu.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h1 className="text-xl font-bold">Data Pemesan (Tanpa Login)</h1>
        <p className="text-xs text-slate-500">
          Pastikan nomor WhatsApp aktif untuk menerima konfirmasi dan link E-Ticket.
        </p>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Nama Lengkap *</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Budi Santoso"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor KTP (16 digit) *
            </label>
            <input
              required
              maxLength={16}
              value={ktpNumber}
              onChange={(e) => setKtpNumber(e.target.value.replace(/\D/g, ""))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="3171000000000001"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor WhatsApp Aktif *
            </label>
            <input
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="081234567890"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Email (Opsional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="budi@email.com"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Metode Pembayaran
          </label>
          <select
            value={paymentMethod}
            onChange={(e) =>
              setPaymentMethod(
                e.target.value as "BANK_TRANSFER" | "EWALLET_MANUAL" | "GATEWAY_SANDBOX"
              )
            }
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="BANK_TRANSFER">Transfer Bank Manual (Upload Bukti)</option>
            <option value="EWALLET_MANUAL">E-Wallet Manual (Upload Bukti)</option>
            <option value="GATEWAY_SANDBOX">Payment Gateway (Midtrans Sandbox)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            rows={2}
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Misal: penjemputan tepat di lobby utama"
          />
        </div>

        <TurnstileWidget onVerify={setCaptchaToken} resetKey={captchaResetKey} />

        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Dilindungi validasi server, rate limiting, dan anti double-booking.
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition cursor-pointer"
        >
          {submitting ? "Memproses Pesanan..." : "Buat Pesanan & Dapatkan Kode Booking"}
        </button>
      </form>

      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-3">
        <h2 className="font-bold text-lg">Ringkasan Pesanan</h2>
        <div className="text-sm space-y-2 border-t border-slate-100 pt-3">
          <div className="flex justify-between">
            <span className="text-slate-500">Layanan</span>
            <span className="font-semibold">{serviceType === "BUS" ? "Tiket Bus" : "Rental Mobil"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Armada</span>
            <span className="font-semibold">{vehicleName}</span>
          </div>
          {seatLabels && (
            <div className="flex justify-between">
              <span className="text-slate-500">Nomor Kursi</span>
              <span className="font-semibold">{seatLabels}</span>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Jemput / Naik</span>
            <span className="font-medium text-right">{pickupLocation}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Tujuan / Kembali</span>
            <span className="font-medium text-right">{dropoffLocation}</span>
          </div>
          <div className="flex justify-between text-base font-bold pt-3 border-t border-slate-100">
            <span>Estimasi Total</span>
            <span className="text-blue-600">Rp {totalEstimate.toLocaleString("id-ID")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
        <Suspense fallback={<div className="text-center py-10 text-slate-500">Memuat checkout...</div>}>
          <CheckoutContent />
        </Suspense>
      </main>
      <CustomerFooter />
    </div>
  );
}
