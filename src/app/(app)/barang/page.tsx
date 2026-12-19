"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  PackagePlus,
  ArrowUpFromLine,
  Tags,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  formatRupiah,
  hitungMargin,
  hitungPersentaseMargin,
  type StatusStok,
} from "@/lib/inventory";
import { StatusBadge } from "@/components/StatusBadge";
import {
  UbahHargaModal,
  type BarangHargaTarget,
} from "@/components/UbahHargaModal";

interface KategoriOption {
  id: number;
  nama_kategori: string;
}

interface BarangRow {
  id: number;
  kode_barang: string;
  nama_barang: string;
  kategori_id: number;
  satuan: string;
  harga_beli: number;
  harga_jual: number;
  margin: number;
  persentase_margin: number;
  stok: number;
  stok_minimum: number;
  supplier: string;
  deskripsi: string;
  status: StatusStok;
  kategori: KategoriOption;
}

interface BarangFormState {
  kode_barang: string;
  nama_barang: string;
  kategori_id: string;
  satuan: string;
  harga_beli: string;
  harga_jual: string;
  stok: string;
  stok_minimum: string;
  supplier: string;
  deskripsi: string;
}

const INITIAL_FORM: BarangFormState = {
  kode_barang: "",
  nama_barang: "",
  kategori_id: "",
  satuan: "",
  harga_beli: "",
  harga_jual: "",
  stok: "0",
  stok_minimum: "5",
  supplier: "",
  deskripsi: "",
};

export default function BarangPage() {
  const [items, setItems] = useState<BarangRow[]>([]);
  const [categories, setCategories] = useState<KategoriOption[]>([]);
  const [search, setSearch] = useState("");
  const [selectedKategori, setSelectedKategori] = useState("all");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal Tambah / Edit Barang
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<BarangFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Modal Stok Masuk
  const [stokMasukTarget, setStokMasukTarget] = useState<BarangRow | null>(
    null
  );
  const [jumlahMasuk, setJumlahMasuk] = useState("");
  const [keteranganMasuk, setKeteranganMasuk] = useState("");
  const [stokMasukError, setStokMasukError] = useState("");
  const [stokMasukLoading, setStokMasukLoading] = useState(false);

  // Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState<BarangRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Modal Ubah Harga
  const [hargaTarget, setHargaTarget] = useState<BarangHargaTarget | null>(
    null
  );

  const [reloadKey, setReloadKey] = useState(0);

  const fetchBarang = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      try {
        const res = await fetch("/api/kategori", { cache: "no-store" });
        if (res.ok && !cancelled) {
          const json = await res.json();
          setCategories(Array.isArray(json.data) ? json.data : []);
        }
      } catch {
        // Abaikan jika gagal memuat kategori
      }
    }
    loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadBarang() {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        if (selectedKategori !== "all") {
          params.set("kategoriId", selectedKategori);
        }
        const res = await fetch(`/api/barang?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Gagal memuat data barang");
        const json = await res.json();
        if (!cancelled) {
          setItems(Array.isArray(json.data) ? json.data : []);
        }
      } catch {
        if (!cancelled) {
          setBanner({ type: "error", text: "Gagal memuat data barang" });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadBarang();
    return () => {
      cancelled = true;
    };
  }, [search, selectedKategori, reloadKey]);

  function openAddModal() {
    setEditingId(null);
    setForm({
      ...INITIAL_FORM,
      kategori_id: categories[0] ? String(categories[0].id) : "",
    });
    setFormError("");
    setFormOpen(true);
  }

  function openEditModal(item: BarangRow) {
    setEditingId(item.id);
    setForm({
      kode_barang: item.kode_barang,
      nama_barang: item.nama_barang,
      kategori_id: String(item.kategori_id),
      satuan: item.satuan,
      harga_beli: String(item.harga_beli),
      harga_jual: String(item.harga_jual),
      stok: String(item.stok),
      stok_minimum: String(item.stok_minimum),
      supplier: item.supplier,
      deskripsi: item.deskripsi,
    });
    setFormError("");
    setFormOpen(true);
  }

  // Kalkulasi pratinjau margin otomatis saat mengisi form
  const parsedHargaBeli = Number(form.harga_beli);
  const parsedHargaJual = Number(form.harga_jual);
  const validPreviewPrices =
    form.harga_beli !== "" &&
    form.harga_jual !== "" &&
    !Number.isNaN(parsedHargaBeli) &&
    !Number.isNaN(parsedHargaJual);
  const previewMargin = validPreviewPrices
    ? hitungMargin(parsedHargaBeli, parsedHargaJual)
    : 0;
  const previewPersen = validPreviewPrices
    ? hitungPersentaseMargin(parsedHargaBeli, parsedHargaJual)
    : 0;

  async function handleSaveBarang(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    const kode = form.kode_barang.trim();
    const nama = form.nama_barang.trim();
    const satuan = form.satuan.trim();
    const katId = Number(form.kategori_id);
    const beli = Number(form.harga_beli);
    const jual = Number(form.harga_jual);
    const stok = Number(form.stok);
    const minStok = Number(form.stok_minimum);

    if (
      !kode ||
      !nama ||
      !satuan ||
      !form.kategori_id ||
      form.harga_beli.trim() === "" ||
      form.harga_jual.trim() === "" ||
      form.stok.trim() === "" ||
      form.stok_minimum.trim() === "" ||
      !Number.isInteger(katId) ||
      katId <= 0 ||
      Number.isNaN(beli) ||
      Number.isNaN(jual) ||
      !Number.isInteger(stok) ||
      !Number.isInteger(minStok) ||
      beli < 0 ||
      jual < 0 ||
      stok < 0 ||
      minStok < 0
    ) {
      setFormError(
        "Lengkapi seluruh kolom wajib dan pastikan format angka valid"
      );
      return;
    }

    setSubmitting(true);
    try {
      const url = editingId ? `/api/barang/${editingId}` : "/api/barang";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode_barang: kode,
          nama_barang: nama,
          kategori_id: katId,
          satuan,
          harga_beli: beli,
          harga_jual: jual,
          stok,
          stok_minimum: minStok,
          supplier: form.supplier.trim(),
          deskripsi: form.deskripsi.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(
          json.error ||
            "Lengkapi seluruh kolom wajib dan pastikan format angka valid"
        );
        return;
      }

      setFormOpen(false);
      setBanner({
        type: "success",
        text: json.message || "Data barang berhasil disimpan",
      });
      fetchBarang();
      window.dispatchEvent(new Event("gisya:stok-updated"));
    } catch {
      setFormError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStokMasuk(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!stokMasukTarget) return;
    setStokMasukError("");

    const jumlah = Number(jumlahMasuk);
    if (!jumlahMasuk.trim() || !Number.isInteger(jumlah) || jumlah <= 0) {
      setStokMasukError("Jumlah stok masuk harus berupa angka lebih dari 0");
      return;
    }

    setStokMasukLoading(true);
    try {
      const res = await fetch(`/api/barang/${stokMasukTarget.id}/stok-masuk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jumlah,
          keterangan: keteranganMasuk.trim() || "Stok masuk dari supplier",
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setStokMasukError(json.error || "Gagal mencatat stok masuk");
        return;
      }

      setStokMasukTarget(null);
      setJumlahMasuk("");
      setKeteranganMasuk("");
      setBanner({
        type: "success",
        text: `Stok masuk ${stokMasukTarget.nama_barang} (+${jumlah}) berhasil dicatat`,
      });
      fetchBarang();
      window.dispatchEvent(new Event("gisya:stok-updated"));
    } catch {
      setStokMasukError("Gagal terhubung ke server.");
    } finally {
      setStokMasukLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/barang/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({
          type: "error",
          text: json.error || "Gagal menghapus data barang",
        });
      } else {
        setBanner({
          type: "success",
          text: json.message || "Data barang berhasil dihapus",
        });
        fetchBarang();
        window.dispatchEvent(new Event("gisya:stok-updated"));
      }
      setDeleteTarget(null);
    } catch {
      setBanner({ type: "error", text: "Gagal terhubung ke server." });
      setDeleteTarget(null);
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Kelola Data Barang dan Stok
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tambah, ubah, hapus data barang, dan catat stok masuk dari supplier.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Barang</span>
        </button>
      </div>

      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Tutup notifikasi"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pencarian & Filter Kategori */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama barang, atau supplier..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
        <select
          value={selectedKategori}
          onChange={(e) => setSelectedKategori(e.target.value)}
          aria-label="Filter kategori"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 sm:w-56"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((kat) => (
            <option key={kat.id} value={String(kat.id)}>
              {kat.nama_kategori}
            </option>
          ))}
        </select>
      </div>

      {/* Tabel Data Barang */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Memuat data barang...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada data barang yang sesuai dengan filter.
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
                  <th className="px-4 py-3 font-semibold text-center">Stok</th>
                  <th className="px-4 py-3 font-semibold text-center">
                    Status
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.kode_barang}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">
                        {item.nama_barang}
                      </p>
                      {item.supplier && (
                        <p className="text-xs text-slate-500">
                          Supplier: {item.supplier}
                        </p>
                      )}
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
                    <td className="px-4 py-3 text-center font-semibold text-slate-900 whitespace-nowrap">
                      {item.stok} {item.satuan}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setStokMasukTarget(item);
                            setJumlahMasuk("");
                            setKeteranganMasuk("");
                            setStokMasukError("");
                          }}
                          title="Stok Masuk dari Supplier"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          <span>Stok Masuk</span>
                        </button>
                        <Link
                          href={`/barang-keluar?barangId=${item.id}`}
                          title="Transaksi Barang Keluar"
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                        >
                          <ArrowUpFromLine className="h-3.5 w-3.5" />
                          <span>Keluar</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => setHargaTarget(item)}
                          title="Ubah Harga Barang"
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                        >
                          <Tags className="h-3.5 w-3.5" />
                          <span>Harga</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit Barang"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Hapus Barang"
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Barang */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-xl bg-white shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? "Edit Data Barang" : "Tambah Barang Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBarang} className="p-6 space-y-4" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kode Barang <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.kode_barang}
                    onChange={(e) =>
                      setForm({ ...form, kode_barang: e.target.value })
                    }
                    placeholder="Contoh: BRG-016"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Barang <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.nama_barang}
                    onChange={(e) =>
                      setForm({ ...form, nama_barang: e.target.value })
                    }
                    placeholder="Contoh: Kecap Bango 210ml"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.kategori_id}
                    onChange={(e) =>
                      setForm({ ...form, kategori_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {categories.map((kat) => (
                      <option key={kat.id} value={String(kat.id)}>
                        {kat.nama_kategori}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Satuan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.satuan}
                    onChange={(e) =>
                      setForm({ ...form, satuan: e.target.value })
                    }
                    placeholder="Contoh: Botol, Bungkus, Kg"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Beli (Rp) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.harga_beli}
                    onChange={(e) =>
                      setForm({ ...form, harga_beli: e.target.value })
                    }
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Harga Jual (Rp) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.harga_jual}
                    onChange={(e) =>
                      setForm({ ...form, harga_jual: e.target.value })
                    }
                    placeholder="0"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Pratinjau Margin Otomatis */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between text-sm">
                <span className="text-slate-600 font-medium">
                  Pratinjau Margin Keuntungan:
                </span>
                <span
                  className={`font-bold ${
                    previewMargin < 0 ? "text-red-600" : "text-emerald-700"
                  }`}
                >
                  {formatRupiah(previewMargin)} ({previewPersen.toFixed(1)}%)
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stok Saat Ini <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.stok}
                    onChange={(e) => setForm({ ...form, stok: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stok Minimum <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.stok_minimum}
                    onChange={(e) =>
                      setForm({ ...form, stok_minimum: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Supplier
                  </label>
                  <input
                    type="text"
                    value={form.supplier}
                    onChange={(e) =>
                      setForm({ ...form, supplier: e.target.value })
                    }
                    placeholder="Nama supplier"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Deskripsi
                </label>
                <textarea
                  rows={2}
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm({ ...form, deskripsi: e.target.value })
                  }
                  placeholder="Keterangan tambahan barang..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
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
      )}

      {/* Modal Stok Masuk dari Supplier */}
      {stokMasukTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Stok Masuk dari Supplier
              </h2>
              <button
                type="button"
                onClick={() => setStokMasukTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleStokMasuk} className="p-6 space-y-4" noValidate>
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p className="font-semibold text-slate-900">
                  {stokMasukTarget.nama_barang}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Stok saat ini:{" "}
                  <span className="font-semibold">
                    {stokMasukTarget.stok} {stokMasukTarget.satuan}
                  </span>
                </p>
              </div>

              {stokMasukError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{stokMasukError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jumlah Stok Masuk <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={jumlahMasuk}
                  onChange={(e) => setJumlahMasuk(e.target.value)}
                  placeholder="Masukkan jumlah"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={keteranganMasuk}
                  onChange={(e) => setKeteranganMasuk(e.target.value)}
                  placeholder="Contoh: Pembelian dari supplier"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStokMasukTarget(null)}
                  disabled={stokMasukLoading}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={stokMasukLoading}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {stokMasukLoading ? "Menyimpan..." : "Simpan Stok Masuk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ubah Harga Barang */}
      {hargaTarget && (
        <UbahHargaModal
          key={hargaTarget.id}
          target={hargaTarget}
          onClose={() => setHargaTarget(null)}
          onSuccess={(msg) => {
            setHargaTarget(null);
            setBanner({ type: "success", text: msg });
            fetchBarang();
          }}
        />
      )}

      {/* Dialog Konfirmasi Hapus */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl border border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Konfirmasi Hapus Barang
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget.nama_barang}
              </span>{" "}
              ({deleteTarget.kode_barang})?
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteLoading}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Tidak / Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteLoading}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleteLoading ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
