"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Tags,
  Car,
  MapPin,
  CalendarClock,
  ClipboardList,
  MessageSquare,
  LogOut,
} from "lucide-react";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/kategori", label: "Kategori", icon: Tags },
  { href: "/admin/kendaraan", label: "Kendaraan", icon: Car },
  { href: "/admin/rute", label: "Rute Bus", icon: MapPin },
  { href: "/admin/jadwal", label: "Jadwal Bus", icon: CalendarClock },
  { href: "/admin/pemesanan", label: "Pemesanan", icon: ClipboardList },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageSquare },
];

export default function AdminSidebar({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="w-64 bg-slate-900 text-slate-100 min-h-screen flex flex-col justify-between shrink-0">
      <div>
        <div className="p-5 border-b border-slate-800">
          <div className="text-lg font-bold tracking-tight text-white">RentC Admin</div>
          <div className="text-xs text-slate-400 mt-0.5">Halo, {adminName}</div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-300 hover:bg-slate-800 hover:text-red-200 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>
    </aside>
  );
}
