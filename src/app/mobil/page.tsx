import Link from "next/link";
import { Users } from "lucide-react";
import { query } from "@/lib/db";
import CustomerNavbar from "@/components/customer/CustomerNavbar";
import CustomerFooter from "@/components/customer/CustomerFooter";

export const dynamic = "force-dynamic";

interface CarRow {
  id: number;
  name: string;
  brand: string;
  capacity: number;
  base_price: string;
  facilities: string[] | null;
  images: string[] | null;
  category_name: string;
}

export default async function MobilPage() {
  const res = await query<CarRow>(
    `SELECT v.*, c.name AS category_name
     FROM vehicles v
     JOIN service_categories c ON c.id = v.category_id
     WHERE v.status = 'AVAILABLE' AND c.vehicle_type = 'CAR'
     ORDER BY v.id ASC`
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <CustomerNavbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Rental Mobil</h1>
          <p className="text-slate-500 mt-1">
            Pilih unit mobil sesuai kebutuhan perjalananmu. Semua unit dilengkapi foto asli.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {res.rows.map((v) => {
            const imgSrc = Array.isArray(v.images) && v.images[0] ? v.images[0] : "";
            const facilities = Array.isArray(v.facilities) ? v.facilities : [];
            return (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
              >
                <div className="aspect-video bg-slate-100 overflow-hidden">
                  {imgSrc ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={imgSrc} alt={v.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                      Foto belum tersedia
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {v.category_name}
                    </span>
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {v.capacity} penumpang
                    </span>
                  </div>
                  <h2 className="text-lg font-bold mt-2">{v.name}</h2>
                  <p className="text-xs text-slate-500">{v.brand}</p>

                  {facilities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {facilities.slice(0, 4).map((f) => (
                        <span
                          key={f}
                          className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100">
                    <div>
                      <span className="text-lg font-bold text-blue-600">
                        Rp {Number(v.base_price).toLocaleString("id-ID")}
                      </span>
                      <span className="text-xs text-slate-500"> / hari</span>
                    </div>
                    <Link
                      href={`/mobil/${v.id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
                    >
                      Pilih Mobil
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <CustomerFooter />
    </div>
  );
}
