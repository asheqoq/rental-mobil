import Link from "next/link";
import { Car } from "lucide-react";

export default function CustomerNavbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-slate-900">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
            <Car className="w-5 h-5" />
          </div>
          <span className="text-xl tracking-tight">RentC</span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 text-sm font-medium text-slate-700">
          <Link href="/" className="px-3 py-2 rounded-lg hover:bg-slate-100 transition">
            Beranda
          </Link>
          <Link href="/mobil" className="px-3 py-2 rounded-lg hover:bg-slate-100 transition">
            Rental Mobil
          </Link>
          <Link href="/bus" className="px-3 py-2 rounded-lg hover:bg-slate-100 transition">
            Tiket Bus
          </Link>
          <Link
            href="/cek-booking"
            className="ml-1 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
          >
            Cek Booking
          </Link>
        </nav>
      </div>
    </header>
  );
}
