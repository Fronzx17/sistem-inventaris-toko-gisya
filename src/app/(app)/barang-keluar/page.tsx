"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpFromLine,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Package,
  History,
} from "lucide-react";
import type { StatusStok } from "@/lib/inventory";
import { StatusBadge } from "@/components/StatusBadge";

interface BarangOption {
  id: number;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  stok: number;
  stok_minimum: number;
  status: StatusStok;
}

interface RiwayatKeluarItem {
  id: number;
  jumlah: number;
  stok_sebelum: number;
  stok_sesudah: number;
  keterangan: string;
  tanggal: string;
  barang: {
    id: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
  };
  user: {
    id: number;
    username: string;
    nama_lengkap: string;
  };
}

function BarangKeluarContent() {
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("barangId") || "";

  const [barangList, setBarangList] = useState<BarangOption[]>([]);
  const [riwayatList, setRiwayatList] = useState<RiwayatKeluarItem[]>([]);
  const [selectedBarangId, setSelectedBarangId] = useState(preselectedId);
  const [jumlah, setJumlah] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [stockWarning, setStockWarning] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const triggerReload = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const [barangRes, riwayatRes] = await Promise.all([
          fetch("/api/barang", { cache: "no-store" }),
          fetch("/api/barang-keluar", { cache: "no-store" }),
        ]);

        if (barangRes.ok && !cancelled) {
          const bJson = await barangRes.json();
          const data: BarangOption[] = Array.isArray(bJson.data)
            ? bJson.data
            : [];
          setBarangList(data);
        }

        if (riwayatRes.ok && !cancelled) {
          const rJson = await riwayatRes.json();
          setRiwayatList(Array.isArray(rJson.data) ? rJson.data : []);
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
  }, [reloadKey]);

  const selectedBarang = barangList.find(
    (b) => String(b.id) === selectedBarangId
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setStockWarning("");

    if (!selectedBarangId) {
      setErrorMsg("Pilih barang terlebih dahulu");
      return;
    }

    const parsedJumlah = Number(jumlah);
    if (!jumlah.trim() || !Number.isInteger(parsedJumlah) || parsedJumlah <= 0) {
      setErrorMsg("Jumlah barang keluar harus lebih dari 0");
      return;
    }

    if (selectedBarang && parsedJumlah > selectedBarang.stok) {
      setErrorMsg("Jumlah barang keluar melebihi stok yang tersedia");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/barang-keluar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barang_id: Number(selectedBarangId),
          jumlah: parsedJumlah,
          keterangan: keterangan.trim() || "Barang keluar / terjual",
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menyimpan transaksi barang keluar");
        return;
      }

      setSuccessMsg(json.message || "Transaksi barang keluar berhasil disimpan");
      if (json.notifikasi) {
        setStockWarning(json.notifikasi);
      }
      setJumlah("");
      setKeterangan("");
      triggerReload();
      window.dispatchEvent(new Event("gisya:stok-updated"));
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Transaksi Barang Keluar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Catat barang terjual atau keluar dari toko dengan pengurangan stok otomatis.
          </p>
        </div>

        <Link
          href="/barang"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Package className="h-4 w-4" />
          <span>Kembali ke Kelola Barang</span>
        </Link>
      </div>

      {/* Peringatan Notifikasi Stok Menipis / Habis */}
      {stockWarning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm text-amber-900 shadow-xs"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">{stockWarning}</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Segera catat untuk pengadaan ulang (restock) barang ke supplier.
            </p>
          </div>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Pencatatan Barang Keluar */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <ArrowUpFromLine className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Formulir Barang Keluar
                </h2>
                <p className="text-xs text-slate-500">
                  Stok berkurang otomatis setelah disimpan
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="barang_id"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pilih Barang <span className="text-red-500">*</span>
                </label>
                <select
                  id="barang_id"
                  value={selectedBarangId}
                  onChange={(e) => setSelectedBarangId(e.target.value)}
                  disabled={loading || submitting}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="">-- Pilih Barang --</option>
                  {barangList.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.kode_barang} - {b.nama_barang} (Stok: {b.stok}{" "}
                      {b.satuan})
                    </option>
                  ))}
                </select>
              </div>

              {selectedBarang && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Stok Tersedia:</span>
                    <span className="font-bold text-slate-900">
                      {selectedBarang.stok} {selectedBarang.satuan}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Batas Minimum:</span>
                    <span className="font-medium text-slate-700">
                      {selectedBarang.stok_minimum} {selectedBarang.satuan}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Status Saat Ini:</span>
                    <StatusBadge status={selectedBarang.status} />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="jumlah"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Jumlah Barang Keluar <span className="text-red-500">*</span>
                </label>
                <input
                  id="jumlah"
                  type="number"
                  min="1"
                  step="1"
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  disabled={submitting}
                  placeholder="Masukkan jumlah keluar"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="keterangan"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Keterangan
                </label>
                <input
                  id="keterangan"
                  type="text"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  disabled={submitting}
                  placeholder="Contoh: Terjual harian"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || loading}
                className="w-full rounded-lg bg-emerald-700 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60 transition-colors"
              >
                {submitting ? "Menyimpan..." : "Simpan Transaksi"}
              </button>
            </form>
          </div>
        </div>

        {/* Riwayat Barang Keluar Terbaru */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
              <History className="h-4 w-4 text-emerald-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Riwayat Barang Keluar Terbaru
              </h2>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Memuat riwayat transaksi...
              </div>
            ) : riwayatList.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Belum ada riwayat transaksi barang keluar.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Tanggal</th>
                      <th className="px-4 py-3 font-semibold">Barang</th>
                      <th className="px-4 py-3 font-semibold text-center">
                        Jumlah
                      </th>
                      <th className="px-4 py-3 font-semibold text-center">
                        Stok
                      </th>
                      <th className="px-4 py-3 font-semibold">Petugas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {riwayatList.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {new Date(r.tanggal).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">
                            {r.barang.nama_barang}
                          </p>
                          <p className="text-xs text-slate-500">
                            {r.barang.kode_barang}
                            {r.keterangan ? ` • ${r.keterangan}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-red-600 whitespace-nowrap">
                          -{r.jumlah} {r.barang.satuan}
                        </td>
                        <td className="px-4 py-3 text-center text-xs text-slate-600 whitespace-nowrap">
                          {r.stok_sebelum} &rarr;{" "}
                          <span className="font-semibold text-slate-900">
                            {r.stok_sesudah}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {r.user.nama_lengkap}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BarangKeluarPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Memuat halaman transaksi barang keluar...
        </div>
      }
    >
      <BarangKeluarContent />
    </Suspense>
  );
}
