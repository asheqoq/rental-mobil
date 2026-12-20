import Link from "next/link";
import { Bus, Car, CheckCircle2, ShieldCheck, Users } from "lucide-react";
import { query } from "@/lib/db";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

export const dynamic = "force-dynamic";

interface VehicleRow {
  id: number;
  name: string;
  brand: string;
  capacity: number;
  base_price: string;
  facilities: string[] | null;
  images: string[] | null;
  category_name: string;
  vehicle_type: "CAR" | "BUS";
}

export default async function HomePage() {
  const res = await query<VehicleRow>(
    `SELECT v.*, c.name AS category_name, c.vehicle_type
     FROM vehicles v
     JOIN service_categories c ON c.id = v.category_id
     WHERE v.status = 'AVAILABLE'
     ORDER BY v.id ASC
     LIMIT 6`
  );

  const vehicles = res.rows;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-4">
                Tanpa Login • Konfirmasi Cepat via WhatsApp
              </span>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-tight">
                Sewa Mobil &amp; Pesan Tiket Bus Lebih Praktis di RentC
              </h1>
              <p className="mt-4 text-blue-100 text-base md:text-lg leading-relaxed">
                Pilih unit favoritmu lengkap dengan foto asli, atur jadwal atau nomor kursi bus langsung, dan dapatkan E-Ticket digital dalam hitungan menit.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/mobil"
                  className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold px-6 py-3 rounded-xl hover:bg-blue-50 transition shadow-sm"
                >
                  <Car className="w-5 h-5" /> Sewa Mobil
                </Link>
                <Link
                  href="/bus"
                  className="inline-flex items-center gap-2 bg-blue-800/70 border border-white/30 text-white font-semibold px-6 py-3 rounded-xl hover:bg-blue-800 transition"
                >
                  <Bus className="w-5 h-5" /> Pesan Bus
                </Link>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur rounded-2xl p-6 border border-white/20 space-y-4">
              <h2 className="font-semibold text-lg">Kenapa pilih RentC?</h2>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-50">
                  <strong>Tanpa Registrasi:</strong> Cukup isi data pemesanan &amp; nomor WhatsApp aktif.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-50">
                  <strong>Anti Kursi Bentrok:</strong> Denah kursi bus real-time langsung dari database.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Car className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-50">
                  <strong>Foto Unit Jelas:</strong> Setiap mobil dan bus menampilkan foto aslinya sebelum kamu memesan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Vehicles */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Armada Pilihan RentC</h2>
              <p className="text-sm text-slate-500 mt-1">
                Semua unit terawat, siap jalan, dan dilengkapi foto asli.
              </p>
            </div>
            <div className="flex gap-2 text-sm font-medium">
              <Link href="/mobil" className="text-blue-600 hover:underline">
                Lihat Semua Mobil →
              </Link>
              <span className="text-slate-300">|</span>
              <Link href="/bus" className="text-blue-600 hover:underline">
                Jadwal Bus →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((v) => {
              const imgSrc = Array.isArray(v.images) && v.images[0] ? v.images[0] : "";
              const targetHref = v.vehicle_type === "BUS" ? "/bus" : `/mobil/${v.id}`;
              return (
                <Link
                  key={v.id}
                  href={targetHref}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                >
                  <div className="aspect-video bg-slate-100 overflow-hidden">
                    {imgSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={imgSrc}
                        alt={v.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                        Foto belum tersedia
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {v.category_name}
                      </span>
                      <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {v.capacity} kursi
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 mt-1">{v.name}</h3>
                    <p className="text-xs text-slate-500 mb-4">{v.brand}</p>
                    <div className="mt-auto flex items-center justify-between pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-lg font-bold text-blue-600">
                          Rp {Number(v.base_price).toLocaleString("id-ID")}
                        </span>
                        <span className="text-xs text-slate-500">
                          {v.vehicle_type === "BUS" ? " / kursi" : " / hari"}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-blue-600 group-hover:translate-x-0.5 transition">
                        {v.vehicle_type === "BUS" ? "Cari Jadwal →" : "Pesan →"}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <CustomerFooter />
    </div>
  );
}
