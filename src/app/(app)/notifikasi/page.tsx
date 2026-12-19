"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, PackagePlus } from "lucide-react";
import type { StatusStok } from "@/lib/inventory";
import { StatusBadge } from "@/components/StatusBadge";

interface NotifikasiItem {
  id: number;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  stok: number;
  stok_minimum: number;
  supplier: string;
  status: StatusStok;
  pesan: string;
  kategori: {
    nama_kategori: string;
  };
}

export default function NotifikasiPage() {
  const [items, setItems] = useState<NotifikasiItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/notifikasi", { cache: "no-store" });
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
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Notifikasi Stok Menipis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daftar barang dengan stok habis atau berada pada/di bawah batas minimum.
          </p>
        </div>

        <Link
          href="/barang"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          <PackagePlus className="h-4 w-4" />
          <span>Kelola &amp; Restock Barang</span>
        </Link>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Memuat notifikasi stok...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 p-10 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 mb-3" />
          <p className="text-base font-semibold text-emerald-900">
            Semua Stok Barang Aman
          </p>
          <p className="mt-1 text-sm text-emerald-700">
            Tidak ada barang yang berada pada atau di bawah batas stok minimum.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col gap-3 rounded-xl border p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between ${
                item.status === "HABIS"
                  ? "border-red-200 bg-red-50/70"
                  : "border-amber-200 bg-amber-50/70"
              }`}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    item.status === "HABIS" ? "text-red-600" : "text-amber-600"
                  }`}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {item.kode_barang}
                    </span>
                    <StatusBadge status={item.status} />
                    <span className="text-xs text-slate-500">
                      {item.kategori?.nama_kategori}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {item.pesan}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Sisa stok:{" "}
                    <span className="font-bold text-slate-900">
                      {item.stok} {item.satuan}
                    </span>{" "}
                    &bull; Batas minimum: {item.stok_minimum} {item.satuan}
                    {item.supplier ? ` • Supplier: ${item.supplier}` : ""}
                  </p>
                </div>
              </div>

              <Link
                href="/barang"
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Restock di Kelola Barang
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
