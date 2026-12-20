"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Users } from "lucide-react";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

interface VehicleDetail {
  id: number;
  name: string;
  brand: string;
  plate_number: string;
  capacity: number;
  base_price: string;
  facilities: string[] | null;
  images: string[] | null;
  category_name: string;
}

export default function MobilDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [vehicle, setVehicle] = useState<VehicleDetail | null>(null);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [dropoffLocation, setDropoffLocation] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/vehicles/${params.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setVehicle(json.data);
      });
  }, [params.id]);

  function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!vehicle) return;
    const s = new Date(startAt);
    const end = new Date(endAt);
    if (isNaN(s.getTime()) || isNaN(end.getTime()) || end <= s) {
      setError("Tanggal kembali harus lebih lambat dari tanggal mulai sewa.");
      return;
    }

    const days = Math.max(1, Math.ceil((end.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    const total = Number(vehicle.base_price) * days;

    const qs = new URLSearchParams({
      serviceType: "CAR",
      vehicleId: String(vehicle.id),
      vehicleName: vehicle.name,
      startAt: s.toISOString(),
      endAt: end.toISOString(),
      pickupLocation,
      dropoffLocation,
      totalEstimate: String(total),
      days: String(days),
    });
    router.push(`/checkout?${qs.toString()}`);
  }

  const imgSrc =
    vehicle && Array.isArray(vehicle.images) && vehicle.images[0] ? vehicle.images[0] : "";
  const facilities = vehicle && Array.isArray(vehicle.facilities) ? vehicle.facilities : [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
        <Link
          href="/mobil"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke daftar mobil
        </Link>

        {!vehicle ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            Memuat detail armada...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="aspect-video bg-slate-100">
                  {imgSrc ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={imgSrc} alt={vehicle.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      Foto belum tersedia
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {vehicle.category_name}
                    </span>
                    <span className="text-sm text-slate-500 inline-flex items-center gap-1">
                      <Users className="w-4 h-4" /> {vehicle.capacity} penumpang
                    </span>
                  </div>
                  <h1 className="text-2xl font-bold mt-2">{vehicle.name}</h1>
                  <p className="text-sm text-slate-500">
                    {vehicle.brand} • Plat {vehicle.plate_number}
                  </p>

                  <div className="mt-5">
                    <h2 className="text-sm font-semibold text-slate-800 mb-2">Fasilitas</h2>
                    <div className="grid grid-cols-2 gap-2">
                      {facilities.map((f) => (
                        <div key={f} className="flex items-center gap-2 text-sm text-slate-600">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          {f}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContinue}
              className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 h-fit space-y-4"
            >
              <div>
                <div className="text-xs text-slate-500">Harga Sewa</div>
                <div className="text-2xl font-bold text-blue-600">
                  Rp {Number(vehicle.base_price).toLocaleString("id-ID")}
                  <span className="text-sm font-normal text-slate-500"> / hari</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Mulai Sewa / Penjemputan
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Selesai Sewa / Pengembalian
                </label>
                <input
                  type="datetime-local"
                  required
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Lokasi Penjemputan
                </label>
                <input
                  required
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="Contoh: Stasiun Gambir, Jakarta"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Lokasi Pengembalian / Tujuan
                </label>
                <input
                  required
                  value={dropoffLocation}
                  onChange={(e) => setDropoffLocation(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  placeholder="Contoh: Bandara Soekarno-Hatta"
                />
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
              >
                Lanjut ke Data Pemesanan
              </button>
            </form>
          </div>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}
