"use client";

import { useState, type FormEvent } from "react";
import { X, AlertCircle, AlertTriangle } from "lucide-react";
import {
  formatRupiah,
  hitungMargin,
  hitungPersentaseMargin,
} from "@/lib/inventory";

export interface BarangHargaTarget {
  id: number;
  kode_barang: string;
  nama_barang: string;
  harga_beli: number;
  harga_jual: number;
}

interface UbahHargaModalProps {
  target: BarangHargaTarget | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function UbahHargaModal({
  target,
  onClose,
  onSuccess,
}: UbahHargaModalProps) {
  const [hargaBeli, setHargaBeli] = useState(
    target ? String(target.harga_beli) : ""
  );
  const [hargaJual, setHargaJual] = useState(
    target ? String(target.harga_jual) : ""
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmNegativeOpen, setConfirmNegativeOpen] = useState(false);

  if (!target) return null;

  const parsedBeli = hargaBeli.trim() === "" ? NaN : Number(hargaBeli);
  const parsedJual = hargaJual.trim() === "" ? NaN : Number(hargaJual);
  const isValidPreview =
    Number.isFinite(parsedBeli) &&
    Number.isFinite(parsedJual) &&
    parsedBeli > 0 &&
    parsedJual > 0;
  const previewMargin = isValidPreview
    ? hitungMargin(parsedBeli, parsedJual)
    : 0;
  const previewPersen = isValidPreview
    ? hitungPersentaseMargin(parsedBeli, parsedJual)
    : 0;

  async function submitUpdate() {
    if (!target) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/barang/${target.id}/harga`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          harga_beli: parsedBeli,
          harga_jual: parsedJual,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(
          json.error || "Masukkan nominal harga yang valid (lebih dari 0)"
        );
        setConfirmNegativeOpen(false);
        return;
      }

      setConfirmNegativeOpen(false);
      onSuccess(json.message || "Harga barang berhasil diperbarui");
    } catch {
      setError("Gagal terhubung ke server.");
      setConfirmNegativeOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (
      !Number.isFinite(parsedBeli) ||
      !Number.isFinite(parsedJual) ||
      parsedBeli <= 0 ||
      parsedJual <= 0
    ) {
      setError("Masukkan nominal harga yang valid (lebih dari 0)");
      return;
    }

    if (parsedJual < parsedBeli) {
      setConfirmNegativeOpen(true);
      return;
    }

    submitUpdate();
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Ubah Harga Barang
              </h2>
              <p className="text-xs text-slate-500">
                {target.kode_barang} &bull; {target.nama_barang}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="p-6 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Harga Beli (Rp) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={hargaBeli}
                onChange={(e) => setHargaBeli(e.target.value)}
                disabled={submitting}
                placeholder="Masukkan harga beli"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Harga Jual (Rp) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={hargaJual}
                onChange={(e) => setHargaJual(e.target.value)}
                disabled={submitting}
                placeholder="Masukkan harga jual"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-slate-600 font-medium">
                Pratinjau Margin:
              </span>
              <span
                className={`font-bold ${
                  previewMargin < 0 ? "text-red-600" : "text-emerald-700"
                }`}
              >
                {isValidPreview
                  ? `${formatRupiah(previewMargin)} (${previewPersen.toFixed(1)}%)`
                  : "-"}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Dialog Konfirmasi Margin Negatif */}
      {confirmNegativeOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl border border-amber-200">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                Peringatan Margin Negatif
              </h3>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Harga jual lebih rendah dari harga beli (margin negatif). Apakah
              Anda yakin ingin melanjutkan?
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmNegativeOpen(false)}
                disabled={submitting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tidak / Batal
              </button>
              <button
                type="button"
                onClick={submitUpdate}
                disabled={submitting}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {submitting ? "Menyimpan..." : "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
