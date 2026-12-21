"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";

interface Template {
  id: number;
  code: string;
  title: string;
  body: string;
}

interface WaLog {
  id: number;
  booking_code: string;
  recipient_phone: string;
  template_code: string | null;
  message_body: string;
  status: string;
  sent_at: string;
}

export default function AdminWhatsAppPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [logs, setLogs] = useState<WaLog[]>([]);
  const [mode, setMode] = useState("simulation");
  const [savedId, setSavedId] = useState<number | null>(null);

  async function load() {
    const res = await fetch("/api/admin/whatsapp");
    const json = await res.json();
    if (res.ok) {
      setTemplates(json.templates);
      setLogs(json.logs);
      setMode(json.mode);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(tpl: Template) {
    const res = await fetch("/api/admin/whatsapp", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tpl),
    });
    if (res.ok) {
      setSavedId(tpl.id);
      setTimeout(() => setSavedId(null), 2000);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Template &amp; Log WhatsApp</h1>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Mode aktif: {mode.toUpperCase()}
        </span>
      </div>

      <div className="space-y-4">
        <h2 className="font-semibold text-lg">Template Pesan</h2>
        {templates.map((tpl, idx) => (
          <div key={tpl.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-sm">
                {tpl.title} <span className="font-mono text-xs text-slate-400">({tpl.code})</span>
              </div>
              {savedId === tpl.id && (
                <span className="text-xs text-emerald-600 font-medium">Tersimpan!</span>
              )}
            </div>
            <textarea
              rows={3}
              value={tpl.body}
              onChange={(e) => {
                const copy = [...templates];
                copy[idx] = { ...copy[idx], body: e.target.value };
                setTemplates(copy);
              }}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              onClick={() => handleSave(tpl)}
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Simpan Template
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="font-semibold text-lg">Riwayat Log WhatsApp (50 terbaru)</h2>
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Kode Booking</th>
                <th className="px-4 py-3">Nomor Tujuan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Isi Pesan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Belum ada log WhatsApp.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {new Date(l.sent_at).toLocaleString("id-ID")}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{l.booking_code}</td>
                    <td className="px-4 py-3 text-xs">{l.recipient_phone}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 font-medium">
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-md truncate">
                      {l.message_body}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
