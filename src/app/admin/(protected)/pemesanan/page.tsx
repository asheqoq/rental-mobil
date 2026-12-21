"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface BookingRow {
  id: number;
  booking_code: string;
  service_type: string;
  full_name: string;
  whatsapp_number: string;
  vehicle_name: string;
  total_amount: string;
  booking_status: string;
  payment_status: string;
  created_at: string;
}

export default function AdminPemesananPage() {
  const [items, setItems] = useState<BookingRow[]>([]);
  const [filter, setFilter] = useState("");

  async function load() {
    const qs = filter ? `?status=${filter}` : "";
    const res = await fetch(`/api/admin/bookings${qs}`);
    const json = await res.json();
    if (res.ok) setItems(json.data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Daftar Pemesanan</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
        >
          <option value="">Semua Status</option>
          <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
          <option value="WAITING_VERIFICATION">WAITING_VERIFICATION</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="ONGOING">ONGOING</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3">Kode Booking</th>
              <th className="px-4 py-3">Pelanggan</th>
              <th className="px-4 py-3">Armada</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status Booking</th>
              <th className="px-4 py-3">Bayar</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Belum ada data pemesanan.
                </td>
              </tr>
            ) : (
              items.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-mono font-semibold">{b.booking_code}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.full_name}</div>
                    <div className="text-xs text-slate-500">{b.whatsapp_number}</div>
                  </td>
                  <td className="px-4 py-3">
                    {b.vehicle_name} <span className="text-xs text-slate-400">({b.service_type})</span>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    Rp {Number(b.total_amount).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700 font-medium">
                      {b.booking_status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{b.payment_status}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/pemesanan/${b.id}`}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
