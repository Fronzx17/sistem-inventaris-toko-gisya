"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Tags, CheckCircle2, X } from "lucide-react";
import { formatRupiah } from "@/lib/inventory";
import {
  UbahHargaModal,
  type BarangHargaTarget,
} from "@/components/UbahHargaModal";

interface BarangHargaRow extends BarangHargaTarget {
  persentase_margin: number;
  margin: number;
  satuan: string;
  kategori: {
    id: number;
    nama_kategori: string;
  };
}

export default function UbahHargaPage() {
  const [items, setItems] = useState<BarangHargaRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedTarget, setSelectedTarget] =
    useState<BarangHargaTarget | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const triggerReload = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        const res = await fetch(`/api/barang?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok && !cancelled) {
          const json = await res.json();
          setItems(Array.isArray(json.data) ? json.data : []);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, [search, reloadKey]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Mengubah Harga Barang
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Perbarui harga beli dan harga jual barang sesuai perubahan harga dari supplier.
        </p>
      </div>

      {successMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="font-medium">{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg("")}
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama barang..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Memuat daftar barang...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada data barang ditemukan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kode</th>
                  <th className="px-4 py-3 font-semibold">Nama Barang</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Harga Beli
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Harga Jual
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Margin</th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.kode_barang}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.nama_barang}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {item.kategori?.nama_kategori ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(item.harga_beli)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(item.harga_jual)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium whitespace-nowrap ${
                        item.margin < 0 ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      {formatRupiah(item.margin)} (
                      {item.persentase_margin.toFixed(1)}%)
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedTarget(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <Tags className="h-3.5 w-3.5" />
                        <span>Ubah Harga</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedTarget && (
        <UbahHargaModal
          key={selectedTarget.id}
          target={selectedTarget}
          onClose={() => setSelectedTarget(null)}
          onSuccess={(msg) => {
            setSelectedTarget(null);
            setSuccessMsg(msg);
            triggerReload();
          }}
        />
      )}
    </div>
  );
}
