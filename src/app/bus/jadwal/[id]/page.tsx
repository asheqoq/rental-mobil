"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

interface Seat {
  id: number;
  seat_number: string;
  row_index: number;
  col_index: number;
  is_booked: boolean;
  is_active: boolean;
}

interface ScheduleDetail {
  id: number;
  vehicle_id: number;
  vehicle_name: string;
  plate_number: string;
  origin: string;
  destination: string;
  departure_at: string;
  arrival_at: string;
  seat_price: string;
  images: string[] | null;
}

export default function BusSeatSelectPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [schedule, setSchedule] = useState<ScheduleDetail | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [pickupLocation, setPickupLocation] = useState("");
  const [dropoffLocation, setDropoffLocation] = useState("");

  useEffect(() => {
    fetch(`/api/schedules/${params.id}/seats`)
      .then((r) => r.json())
      .then((json) => {
        if (json.schedule) {
          setSchedule(json.schedule);
          setPickupLocation(`Terminal ${json.schedule.origin}`);
          setDropoffLocation(`Terminal ${json.schedule.destination}`);
        }
        if (json.seats) setSeats(json.seats);
      });
  }, [params.id]);

  function toggleSeat(seat: Seat) {
    if (seat.is_booked || !seat.is_active) return;
    setSelectedIds((prev) =>
      prev.includes(seat.id) ? prev.filter((id) => id !== seat.id) : [...prev, seat.id]
    );
  }

  function handleContinue() {
    if (!schedule || selectedIds.length === 0) return;
    const seatLabels = seats
      .filter((s) => selectedIds.includes(s.id))
      .map((s) => s.seat_number)
      .join(",");
    const total = Number(schedule.seat_price) * selectedIds.length;

    const qs = new URLSearchParams({
      serviceType: "BUS",
      vehicleId: String(schedule.vehicle_id),
      vehicleName: schedule.vehicle_name,
      scheduleId: String(schedule.id),
      seatIds: selectedIds.join(","),
      seatLabels,
      startAt: schedule.departure_at,
      endAt: schedule.arrival_at,
      pickupLocation,
      dropoffLocation,
      totalEstimate: String(total),
    });
    router.push(`/checkout?${qs.toString()}`);
  }

  // Kelompokkan kursi per baris
  const rows = seats.reduce<Record<number, Seat[]>>((acc, s) => {
    if (!acc[s.row_index]) acc[s.row_index] = [];
    acc[s.row_index].push(s);
    return acc;
  }, {});

  const imgSrc =
    schedule && Array.isArray(schedule.images) && schedule.images[0] ? schedule.images[0] : "";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
        <Link
          href="/bus"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke jadwal bus
        </Link>

        {!schedule ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Memuat denah kursi bus...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Denah Kursi */}
            <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6">
              <h1 className="text-xl font-bold mb-1">Pilih Nomor Kursi</h1>
              <p className="text-sm text-slate-500 mb-5">
                {schedule.origin} → {schedule.destination} • {schedule.vehicle_name}
              </p>

              <div className="flex gap-4 text-xs mb-6">
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-emerald-100 border border-emerald-400" />
                  Tersedia
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-blue-600" />
                  Dipilih
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-slate-200 border border-slate-300" />
                  Terisi
                </div>
              </div>

              <div className="max-w-xs mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5">
                <div className="text-right text-xs font-semibold text-slate-400 pb-3 mb-3 border-b border-slate-200">
                  Depan (Sopir)
                </div>
                <div className="space-y-3">
                  {Object.keys(rows)
                    .sort((a, b) => Number(a) - Number(b))
                    .map((rowKey) => {
                      const rowSeats = rows[Number(rowKey)].sort(
                        (a, b) => a.col_index - b.col_index
                      );
                      return (
                        <div key={rowKey} className="grid grid-cols-5 gap-2 items-center">
                          {rowSeats.slice(0, 2).map((seat) => {
                            const selected = selectedIds.includes(seat.id);
                            return (
                              <button
                                key={seat.id}
                                type="button"
                                disabled={seat.is_booked}
                                onClick={() => toggleSeat(seat)}
                                className={`h-11 rounded-lg text-xs font-bold border transition ${
                                  seat.is_booked
                                    ? "bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed"
                                    : selected
                                    ? "bg-blue-600 border-blue-700 text-white cursor-pointer"
                                    : "bg-emerald-50 border-emerald-400 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                }`}
                              >
                                {seat.seat_number}
                              </button>
                            );
                          })}
                          <div className="text-center text-[10px] text-slate-300">|</div>
                          {rowSeats.slice(2, 4).map((seat) => {
                            const selected = selectedIds.includes(seat.id);
                            return (
                              <button
                                key={seat.id}
                                type="button"
                                disabled={seat.is_booked}
                                onClick={() => toggleSeat(seat)}
                                className={`h-11 rounded-lg text-xs font-bold border transition ${
                                  seat.is_booked
                                    ? "bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed"
                                    : selected
                                    ? "bg-blue-600 border-blue-700 text-white cursor-pointer"
                                    : "bg-emerald-50 border-emerald-400 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                }`}
                              >
                                {seat.seat_number}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Ringkasan */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden h-fit">
              {imgSrc && (
                <div className="aspect-video bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt={schedule.vehicle_name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 space-y-4">
                <div>
                  <div className="text-sm font-bold">{schedule.vehicle_name}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(schedule.departure_at).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Titik Naik
                  </label>
                  <input
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Titik Turun
                  </label>
                  <input
                    value={dropoffLocation}
                    onChange={(e) => setDropoffLocation(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Kursi dipilih</span>
                    <span className="font-semibold">
                      {selectedIds.length === 0
                        ? "-"
                        : seats
                            .filter((s) => selectedIds.includes(s.id))
                            .map((s) => s.seat_number)
                            .join(", ")}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold pt-2">
                    <span>Total</span>
                    <span className="text-blue-600">
                      Rp {(Number(schedule.seat_price) * selectedIds.length).toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleContinue}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
                >
                  Lanjut ke Data Pemesanan
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}
