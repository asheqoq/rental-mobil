"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, ImagePlus } from "lucide-react";

interface Vehicle {
  id: number;
  name: string;
  plate_number: string;
  brand: string;
  capacity: number;
  base_price: string;
  status: string;
  images: string[] | null;
  category_name: string;
  vehicle_type: string;
}

interface Category {
  id: number;
  name: string;
  vehicle_type: string;
}

export default function AdminKendaraanPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [brand, setBrand] = useState("");
  const [capacity, setCapacity] = useState("7");
  const [basePrice, setBasePrice] = useState("350000");
  const [facilitiesText, setFacilitiesText] = useState("AC, Audio, USB");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const [vRes, cRes] = await Promise.all([
      fetch("/api/admin/vehicles"),
      fetch("/api/admin/categories"),
    ]);
    const vJson = await vRes.json();
    const cJson = await cRes.json();
    if (vRes.ok) setVehicles(vJson.data);
    if (cRes.ok) {
      setCategories(cJson.data);
      if (!categoryId && cJson.data.length > 0) {
        setCategoryId(String(cJson.data[0].id));
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengunggah foto");
        return;
      }
      setImageUrl(json.url);
    } catch {
      setError("Gagal mengunggah foto ke server");
    } finally {
      setUploading(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!imageUrl) {
      setError("Foto unit wajib diunggah agar kendaraan terlihat jelas oleh pelanggan.");
      return;
    }

    const facilities = facilitiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch("/api/admin/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: Number(categoryId),
        name,
        plateNumber,
        brand,
        capacity: Number(capacity),
        basePrice: Number(basePrice),
        facilities,
        images: [imageUrl],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menambah kendaraan");
      return;
    }
    setName("");
    setPlateNumber("");
    setBrand("");
    setImageUrl("");
    load();
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus kendaraan ini?")) return;
    const res = await fetch(`/api/admin/vehicles/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || "Gagal menghapus");
      return;
    }
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Data Kendaraan (Mobil & Bus)</h1>

      <form
        onSubmit={handleAdd}
        className="bg-white p-5 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.vehicle_type})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Nama Kendaraan</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Honda Brio RS"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Plat Nomor</label>
          <input
            required
            value={plateNumber}
            onChange={(e) => setPlateNumber(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="B 2233 RTC"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Merek</label>
          <input
            required
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Honda"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Kapasitas (Orang/Kursi)</label>
          <input
            type="number"
            required
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Harga Dasar (Rp)</label>
          <input
            type="number"
            required
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Fasilitas (pisah koma)</label>
          <input
            value={facilitiesText}
            onChange={(e) => setFacilitiesText(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Foto Unit (JPG/PNG/WEBP, maks 2 MB)
          </label>
          <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 cursor-pointer">
            <ImagePlus className="w-4 h-4" />
            <span>{uploading ? "Mengunggah..." : imageUrl ? "Ganti Foto" : "Pilih Foto"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />
          </label>
        </div>

        {imageUrl && (
          <div className="md:col-span-3 flex items-center gap-3 bg-slate-50 p-2 rounded-lg border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Preview unit"
              className="w-24 h-14 object-cover rounded-md border border-slate-200"
            />
            <span className="text-xs text-emerald-700 font-medium">
              Foto berhasil diunggah dan siap disimpan.
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="md:col-start-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah Armada
        </button>
        {error && <p className="md:col-span-4 text-sm text-red-600">{error}</p>}
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3">Foto</th>
              <th className="px-4 py-3">Armada</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Plat</th>
              <th className="px-4 py-3">Kapasitas</th>
              <th className="px-4 py-3">Harga</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {vehicles.map((v) => {
              const thumb = Array.isArray(v.images) && v.images[0] ? v.images[0] : "";
              return (
                <tr key={v.id}>
                  <td className="px-4 py-3">
                    {thumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumb}
                        alt={v.name}
                        className="w-20 h-12 object-cover rounded-md border border-slate-200 bg-slate-100"
                      />
                    ) : (
                      <div className="w-20 h-12 rounded-md border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">
                        No foto
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {v.name} <span className="text-xs text-slate-400">({v.brand})</span>
                  </td>
                  <td className="px-4 py-3">{v.category_name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{v.plate_number}</td>
                  <td className="px-4 py-3">{v.capacity} kursi</td>
                  <td className="px-4 py-3">Rp {Number(v.base_price).toLocaleString("id-ID")}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700 font-medium">
                      {v.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(v.id)}
                      className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
