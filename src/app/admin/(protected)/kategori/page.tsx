"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface Category {
  id: number;
  name: string;
  vehicle_type: "CAR" | "BUS";
  slug: string;
  is_active: boolean;
}

export default function AdminKategoriPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [vehicleType, setVehicleType] = useState<"CAR" | "BUS">("CAR");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/admin/categories");
    const json = await res.json();
    if (res.ok) setItems(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, vehicleType, slug }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menambah kategori");
      return;
    }
    setName("");
    setSlug("");
    load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus kategori ini?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || "Gagal menghapus");
      return;
    }
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Kategori Layanan</h1>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Nama Kategori</label>
          <input
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
            }}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Mobil Mewah"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Tipe</label>
          <select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as "CAR" | "BUS")}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="CAR">CAR (Mobil)</option>
            <option value="BUS">BUS (Bus)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Slug</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="mobil-mewah"
          />
        </div>
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah
        </button>
        {error && <p className="md:col-span-4 text-sm text-red-600">{error}</p>}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Tipe</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium">{c.name}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 font-medium">
                    {c.vehicle_type}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{c.slug}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                    title="Hapus"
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
