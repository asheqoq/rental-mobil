import { query } from "@/lib/db";
import { Car, ClipboardList, Clock, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [vehiclesRes, bookingsRes, pendingRes, revenueRes] = await Promise.all([
    query<{ count: string }>(`SELECT COUNT(*) AS count FROM vehicles`),
    query<{ count: string }>(`SELECT COUNT(*) AS count FROM bookings`),
    query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM bookings WHERE booking_status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION')`
    ),
    query<{ total: string | null }>(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'PAID'`
    ),
  ]);

  const stats = [
    {
      label: "Total Armada",
      value: vehiclesRes.rows[0]?.count ?? "0",
      icon: Car,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Total Pemesanan",
      value: bookingsRes.rows[0]?.count ?? "0",
      icon: ClipboardList,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Menunggu Verifikasi",
      value: pendingRes.rows[0]?.count ?? "0",
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Total Pendapatan",
      value: `Rp ${Number(revenueRes.rows[0]?.total ?? 0).toLocaleString("id-ID")}`,
      icon: Wallet,
      color: "bg-purple-50 text-purple-600",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Dashboard Admin RentC</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4 shadow-xs"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm text-slate-500">{s.label}</div>
                <div className="text-xl font-bold text-slate-900 mt-0.5">{s.value}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
