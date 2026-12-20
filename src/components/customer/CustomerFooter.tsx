import Link from "next/link";

export default function CustomerFooter() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="text-white font-bold text-lg mb-2">RentC</div>
          <p className="text-slate-400 leading-relaxed">
            Layanan pemesanan rental mobil dan tiket bus online yang mudah, cepat, dan aman tanpa perlu membuat akun.
          </p>
        </div>
        <div>
          <div className="text-white font-semibold mb-2">Layanan</div>
          <ul className="space-y-1.5 text-slate-400">
            <li>
              <Link href="/mobil" className="hover:text-white transition">
                Rental Mobil
              </Link>
            </li>
            <li>
              <Link href="/bus" className="hover:text-white transition">
                Tiket Bus & Travel
              </Link>
            </li>
            <li>
              <Link href="/cek-booking" className="hover:text-white transition">
                Cek Status Booking
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <div className="text-white font-semibold mb-2">Bantuan</div>
          <p className="text-slate-400">WhatsApp Layanan Pelanggan: 0812-0000-0000</p>
          <p className="text-slate-400 mt-1">Jam Operasional: Setiap Hari, 07.00 – 22.00 WIB</p>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RentC. All rights reserved.
      </div>
    </footer>
  );
}
