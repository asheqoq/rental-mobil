"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface ScheduleItem {
  id: number;
  vehicle_name: string;
  plate_number: string;
  origin: string;
  destination: string;
  departure_at: string;
  arrival_at: string;
  seat_price: string;
  status: string;
}

interface VehicleOption {
  id: number;
  name: string;
  vehicle_type: string;
}

interface RouteOption {
  id: number;
  origin: string;
  destination: string;
  base_fare: string;
}

export default function AdminJadwalPage() {
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [buses, setBuses] = useState<VehicleOption[]>([]);
  const [routes, setRoutes] = useState<RouteOption[]>([]);

  const [vehicleId, setVehicleId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [departureAt, setDepartureAt] = useState("");
  const [arrivalAt, setArrivalAt] = useState("");
  const [seatPrice, setSeatPrice] = useState("150000");

  async function load() {
    const [sRes, vRes, rRes] = await Promise.all([
      fetch("/api/admin/schedules"),
      fetch("/api/admin/vehicles"),
      fetch("/api/admin/routes"),
    ]);
    const sJson = await sRes.json();
    const vJson = await vRes.json();
    const rJson = await rRes.json();

    if (sRes.ok) setSchedules(sJson.data);
    if (vRes.ok) {
      const busOnly = (vJson.data as VehicleOption[]).filter((v) => v.vehicle_type === "BUS");
      setBuses(busOnly);
      if (!vehicleId && busOnly.length > 0) setVehicleId(String(busOnly[0].id));
    }
    if (rRes.ok) {
      setRoutes(rJson.data);
      if (!routeId && rJson.data.length > 0) setRouteId(String(rJson.data[0].id));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vehicleId: Number(vehicleId),
        routeId: Number(routeId),
        departureAt: new Date(departureAt).toISOString(),
        arrivalAt: new Date(arrivalAt).toISOString(),
        seatPrice: Number(seatPrice),
      }),
    });
    if (res.ok) {
      load();
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus jadwal ini?")) return;
    const res = await fetch(`/api/admin/schedules/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || "Gagal menghapus");
      return;
    }
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Jadwal Keberangkatan Bus</h1>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Armada Bus</label>
          <select
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            {buses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Rute</label>
          <select
            value={routeId}
            onChange={(e) => setRouteId(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.origin} → {r.destination}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Harga per Kursi (Rp)</label>
          <input
            type="number"
            required
            value={seatPrice}
            onChange={(e) => setSeatPrice(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Berangkat</label>
          <input
            type="datetime-local"
            required
            value={departureAt}
            onChange={(e) => setDepartureAt(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Estimasi Tiba</label>
          <input
            type="datetime-local"
            required
            value={arrivalAt}
            onChange={(e) => setArrivalAt(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah Jadwal
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3">Bus</th>
              <th className="px-4 py-3">Rute</th>
              <th className="px-4 py-3">Berangkat</th>
              <th className="px-4 py-3">Harga Kursi</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {schedules.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">
                  {s.vehicle_name} <span className="text-xs text-slate-400">({s.plate_number})</span>
                </td>
                <td className="px-4 py-3">
                  {s.origin} → {s.destination}
                </td>
                <td className="px-4 py-3">{new Date(s.departure_at).toLocaleString("id-ID")}</td>
                <td className="px-4 py-3">Rp {Number(s.seat_price).toLocaleString("id-ID")}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700 font-medium">
                    {s.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
