"use client";

import { Printer } from "lucide-react";

export default function PrintTicketButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
    >
      <Printer className="w-4 h-4" />
      Cetak / Simpan PDF
    </button>
  );
}
