"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface RouteItem {
  id: number;
  origin: string;
  destination: string;
  distance_km: string | null;
  estimated_minutes: number | null;
  base_fare: string;
}

export default function AdminRutePage() {
  const [items, setItems] = useState<RouteItem[]>([]);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("180");
  const [baseFare, setBaseFare] = useState("150000");

  async function load() {
    const res = await fetch("/api/admin/routes");
    const json = await res.json();
    if (res.ok) setItems(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/routes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin,
        destination,
        estimatedMinutes: Number(estimatedMinutes) || null,
        baseFare: Number(baseFare),
      }),
    });
    if (res.ok) {
      setOrigin("");
      setDestination("");
      load();
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus rute ini?")) return;
    const res = await fetch(`/api/admin/routes/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || "Gagal menghapus");
      return;
    }
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Rute Bus</h1>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Kota Asal</label>
          <input
            required
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Jakarta"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Kota Tujuan</label>
          <input
            required
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Yogyakarta"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Estimasi (Menit)</label>
          <input
            type="number"
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Tarif Dasar (Rp)</label>
          <input
            type="number"
            required
            value={baseFare}
            onChange={(e) => setBaseFare(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah
        </button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3">Asal</th>
              <th className="px-4 py-3">Tujuan</th>
              <th className="px-4 py-3">Estimasi</th>
              <th className="px-4 py-3">Tarif Dasar</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-medium">{r.origin}</td>
                <td className="px-4 py-3 font-medium">{r.destination}</td>
                <td className="px-4 py-3 text-slate-500">{r.estimated_minutes ?? "-"} menit</td>
                <td className="px-4 py-3">Rp {Number(r.base_fare).toLocaleString("id-ID")}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(r.id)}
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
