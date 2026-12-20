"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bus, Clock, Search } from "lucide-react";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

interface ScheduleRow {
  id: number;
  vehicle_name: string;
  brand: string;
  origin: string;
  destination: string;
  departure_at: string;
  arrival_at: string;
  seat_price: string;
  estimated_minutes: number | null;
  available_seats: number;
  images: string[] | null;
}

export default function BusSearchPage() {
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);

  async function search(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setLoading(true);
    const qs = new URLSearchParams();
    if (origin) qs.set("origin", origin);
    if (destination) qs.set("destination", destination);
    if (date) qs.set("date", date);

    const res = await fetch(`/api/schedules?${qs.toString()}`);
    const json = await res.json();
    if (res.ok) setSchedules(json.data);
    setLoading(false);
  }

  useEffect(() => {
    search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Tiket Bus &amp; Travel</h1>
          <p className="text-slate-500 mt-1">
            Cari rute keberangkatan dan pilih nomor kursi favoritmu secara real-time.
          </p>
        </div>

        <form
          onSubmit={search}
          className="bg-white p-5 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end mb-8 shadow-xs"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Kota Asal</label>
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Contoh: Jakarta"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Kota Tujuan</label>
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              placeholder="Contoh: Bandung"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tanggal</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" /> Cari Jadwal
          </button>
        </form>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Mencari jadwal tersedia...
          </div>
        ) : schedules.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Belum ada jadwal bus yang sesuai pencarian.
          </div>
        ) : (
          <div className="space-y-4">
            {schedules.map((s) => {
              const imgSrc = Array.isArray(s.images) && s.images[0] ? s.images[0] : "";
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-4"
                >
                  <div className="aspect-video md:aspect-auto bg-slate-100 overflow-hidden">
                    {imgSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={imgSrc} alt={s.vehicle_name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                        <Bus className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2 p-5 flex flex-col justify-center">
                    <div className="text-xs font-semibold text-blue-600 mb-1">
                      {s.vehicle_name} ({s.brand})
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {s.origin} → {s.destination}
                    </h2>
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-slate-400" />
                        {new Date(s.departure_at).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <span>
                        Sisa kursi:{" "}
                        <strong className={s.available_seats > 0 ? "text-emerald-600" : "text-red-600"}>
                          {s.available_seats}
                        </strong>
                      </span>
                    </div>
                  </div>
                  <div className="p-5 border-t md:border-t-0 md:border-l border-slate-100 flex flex-col justify-center items-start md:items-end gap-3">
                    <div className="md:text-right">
                      <div className="text-xs text-slate-500">Harga per kursi</div>
                      <div className="text-xl font-bold text-blue-600">
                        Rp {Number(s.seat_price).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <Link
                      href={`/bus/jadwal/${s.id}`}
                      className="w-full md:w-auto text-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                    >
                      Pilih Kursi
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}
