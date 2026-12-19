"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  FileText,
  Download,
  Printer,
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
  Info,
  AlertCircle,
} from "lucide-react";
import { formatRupiah, type StatusStok } from "@/lib/inventory";
import { StatusBadge } from "@/components/StatusBadge";

type JenisLaporan = "semua" | "menipis" | "keluar";

interface RingkasanStok {
  totalJenisBarang: number;
  totalStok: number;
  jumlahMenipis: number;
  jumlahHabis: number;
}

interface LaporanStokRow {
  id: number;
  kode_barang: string;
  nama_barang: string;
  kategori: string;
  satuan: string;
  harga_beli: number;
  harga_jual: number;
  margin: number;
  stok: number;
  stok_minimum: number;
  status: StatusStok;
  supplier: string;
}

interface LaporanKeluarRow {
  id: number;
  tanggal: string;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  jumlah: number;
  stok_sebelum: number;
  stok_sesudah: number;
  keterangan: string;
  petugas: string;
}

interface LaporanResult {
  jenis: JenisLaporan;
  tanggalCetak: string;
  pencetak: {
    namaLengkap: string;
    role: string;
  };
  data: Array<LaporanStokRow | LaporanKeluarRow>;
}

const JUDUL_LAPORAN: Record<JenisLaporan, string> = {
  semua: "Laporan Seluruh Stok Barang",
  menipis: "Laporan Barang Stok Menipis / Habis",
  keluar: "Laporan Riwayat Barang Keluar",
};

export default function LaporanPage() {
  const [ringkasan, setRingkasan] = useState<RingkasanStok>({
    totalJenisBarang: 0,
    totalStok: 0,
    jumlahMenipis: 0,
    jumlahHabis: 0,
  });
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [jenis, setJenis] = useState<JenisLaporan>("semua");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [infoMsg, setInfoMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [report, setReport] = useState<LaporanResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadSummary() {
      try {
        const res = await fetch("/api/laporan?jenis=summary", {
          cache: "no-store",
        });
        if (res.ok && !cancelled) {
          const json = await res.json();
          if (json.ringkasan) {
            setRingkasan(json.ringkasan);
          }
        }
      } finally {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      }
    }
    loadSummary();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleGenerate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setInfoMsg("");
    setErrorMsg("");
    setReport(null);

    try {
      const params = new URLSearchParams({ jenis });
      if (jenis === "keluar") {
        if (startDate) params.set("start", startDate);
        if (endDate) params.set("end", endDate);
      }

      const res = await fetch(`/api/laporan?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json.error || "Gagal memuat data laporan");
        return;
      }

      if (json.ringkasan) {
        setRingkasan(json.ringkasan);
      }

      if (!Array.isArray(json.data) || json.data.length === 0) {
        setInfoMsg(
          json.message ||
            "Tidak ditemukan data untuk kriteria laporan yang dipilih"
        );
        return;
      }

      setReport({
        jenis: json.jenis,
        tanggalCetak: json.tanggalCetak,
        pencetak: json.pencetak,
        data: json.data,
      });
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadPdf() {
    if (!report || report.data.length === 0) return;
    setErrorMsg("");

    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const judul = JUDUL_LAPORAN[report.jenis];
      const tanggalFormatted = new Date(report.tanggalCetak).toLocaleString(
        "id-ID",
        {
          day: "2-digit",
          month: "long",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      );

      // Kop Surat
      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("TOKO GISYA", 14, 16);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Sistem Informasi Inventaris Barang", 14, 22);
      doc.setDrawColor(180);
      doc.line(14, 25, 283, 25);

      // Judul & Metadata
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.text(judul, 14, 33);

      doc.setFontSize(9.5);
      doc.setFont("helvetica", "normal");
      doc.text(`Tanggal Cetak : ${tanggalFormatted}`, 14, 39);
      doc.text(
        `Dicetak Oleh  : ${report.pencetak.namaLengkap} (${report.pencetak.role})`,
        14,
        44
      );

      let startY = 50;
      if (report.jenis === "keluar" && (startDate || endDate)) {
        doc.text(
          `Periode       : ${startDate || "Awal"} s/d ${endDate || "Sekarang"}`,
          14,
          49
        );
        startY = 54;
      }

      if (report.jenis === "keluar") {
        const rows = report.data as LaporanKeluarRow[];
        autoTable(doc, {
          startY,
          head: [
            [
              "No",
              "Tanggal",
              "Kode",
              "Nama Barang",
              "Jumlah Keluar",
              "Stok Sebelum",
              "Stok Sesudah",
              "Keterangan",
              "Petugas",
            ],
          ],
          body: rows.map((r, idx) => [
            idx + 1,
            new Date(r.tanggal).toLocaleString("id-ID", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
            r.kode_barang,
            r.nama_barang,
            `${r.jumlah} ${r.satuan}`,
            r.stok_sebelum,
            r.stok_sesudah,
            r.keterangan,
            r.petugas,
          ]),
          styles: { fontSize: 8.5, cellPadding: 2.5 },
          headStyles: { fillColor: [4, 120, 87] },
        });
      } else {
        const rows = report.data as LaporanStokRow[];
        autoTable(doc, {
          startY,
          head: [
            [
              "No",
              "Kode",
              "Nama Barang",
              "Kategori",
              "Harga Beli",
              "Harga Jual",
              "Margin",
              "Stok",
              "Min",
              "Status",
            ],
          ],
          body: rows.map((r, idx) => [
            idx + 1,
            r.kode_barang,
            r.nama_barang,
            r.kategori,
            formatRupiah(r.harga_beli),
            formatRupiah(r.harga_jual),
            formatRupiah(r.margin),
            `${r.stok} ${r.satuan}`,
            r.stok_minimum,
            r.status === "HABIS"
              ? "Habis"
              : r.status === "MENIPIS"
                ? "Menipis"
                : "Aman",
          ]),
          styles: { fontSize: 8.5, cellPadding: 2.5 },
          headStyles: { fillColor: [4, 120, 87] },
        });
      }

      const fileDate = new Date().toISOString().slice(0, 10);
      doc.save(`laporan-${report.jenis}-toko-gisya-${fileDate}.pdf`);
    } catch {
      setErrorMsg(
        "Gagal menyimpan file laporan, silakan pilih lokasi penyimpanan lain"
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold text-slate-900">
          Laporan Inventaris
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pantau ringkasan kondisi stok dan buat laporan inventaris siap cetak (PDF).
        </p>
      </div>

      {/* Ringkasan Singkat Kondisi Stok */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Jenis Barang
            </span>
            <Package className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summaryLoading ? "-" : ringkasan.totalJenisBarang}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Stok Keseluruhan
            </span>
            <Boxes className="h-4 w-4 text-blue-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summaryLoading ? "-" : ringkasan.totalStok}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Barang Stok Menipis
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {summaryLoading ? "-" : ringkasan.jumlahMenipis}
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Barang Stok Habis
            </span>
            <XCircle className="h-4 w-4 text-red-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-700">
            {summaryLoading ? "-" : ringkasan.jumlahHabis}
          </p>
        </div>
      </div>

      {/* Parameter Laporan */}
      <form
        onSubmit={handleGenerate}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 print:hidden"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="h-4 w-4 text-emerald-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Parameter Laporan
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
          <div className={jenis === "keluar" ? "md:col-span-2" : "md:col-span-3"}>
            <label
              htmlFor="jenis_laporan"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Jenis Laporan
            </label>
            <select
              id="jenis_laporan"
              value={jenis}
              onChange={(e) => {
                setJenis(e.target.value as JenisLaporan);
                setReport(null);
                setInfoMsg("");
                setErrorMsg("");
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              <option value="semua">Seluruh Stok Barang</option>
              <option value="menipis">Barang Stok Menipis / Habis</option>
              <option value="keluar">Riwayat Barang Keluar</option>
            </select>
          </div>

          {jenis === "keluar" && (
            <>
              <div>
                <label
                  htmlFor="start_date"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Dari Tanggal
                </label>
                <input
                  id="start_date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="end_date"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Sampai Tanggal
                </label>
                <input
                  id="end_date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </>
          )}

          <div className={jenis === "keluar" ? "md:col-span-4" : ""}>
            <button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors"
            >
              <FileText className="h-4 w-4" />
              <span>{loading ? "Membuat Laporan..." : "Buat Laporan"}</span>
            </button>
          </div>
        </div>
      </form>

      {infoMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 print:hidden"
        >
          <Info className="h-4 w-4 shrink-0" />
          <span className="font-medium">{infoMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="font-medium">{errorMsg}</span>
        </div>
      )}

      {/* Pratinjau Laporan */}
      {report && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden print:border-none print:shadow-none">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
            <span className="text-sm font-semibold text-slate-800">
              Pratinjau Dokumen Laporan ({report.data.length} baris)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Download className="h-4 w-4" />
                <span>Unduh PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                <span>Cetak</span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Kop Laporan */}
            <div className="border-b-2 border-slate-800 pb-4">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                TOKO GISYA
              </h2>
              <p className="text-xs text-slate-600">
                Sistem Informasi Inventaris Barang
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                {JUDUL_LAPORAN[report.jenis]}
              </h3>
              <p className="text-xs text-slate-600">
                Tanggal Cetak:{" "}
                <span className="font-medium text-slate-800">
                  {new Date(report.tanggalCetak).toLocaleString("id-ID", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </p>
              <p className="text-xs text-slate-600">
                Dicetak Oleh:{" "}
                <span className="font-medium text-slate-800">
                  {report.pencetak.namaLengkap} ({report.pencetak.role})
                </span>
              </p>
              {report.jenis === "keluar" && (startDate || endDate) && (
                <p className="text-xs text-slate-600">
                  Periode:{" "}
                  <span className="font-medium text-slate-800">
                    {startDate || "Awal"} s/d {endDate || "Sekarang"}
                  </span>
                </p>
              )}
            </div>

            {/* Tabel Laporan */}
            <div className="overflow-x-auto">
              {report.jenis === "keluar" ? (
                <table className="w-full text-left text-xs border-collapse border border-slate-300">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="border border-slate-300 px-3 py-2">No</th>
                      <th className="border border-slate-300 px-3 py-2">
                        Tanggal
                      </th>
                      <th className="border border-slate-300 px-3 py-2">
                        Kode
                      </th>
                      <th className="border border-slate-300 px-3 py-2">
                        Nama Barang
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Jumlah Keluar
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Stok Sebelum
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Stok Sesudah
                      </th>
                      <th className="border border-slate-300 px-3 py-2">
                        Keterangan
                      </th>
                      <th className="border border-slate-300 px-3 py-2">
                        Petugas
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.data as LaporanKeluarRow[]).map((row, idx) => (
                      <tr key={row.id}>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 whitespace-nowrap">
                          {new Date(row.tanggal).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-mono">
                          {row.kode_barang}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-medium">
                          {row.nama_barang}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center font-semibold">
                          {row.jumlah} {row.satuan}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          {row.stok_sebelum}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          {row.stok_sesudah}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          {row.keterangan}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          {row.petugas}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-left text-xs border-collapse border border-slate-300">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="border border-slate-300 px-3 py-2">No</th>
                      <th className="border border-slate-300 px-3 py-2">
                        Kode
                      </th>
                      <th className="border border-slate-300 px-3 py-2">
                        Nama Barang
                      </th>
                      <th className="border border-slate-300 px-3 py-2">
                        Kategori
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-right">
                        Harga Beli
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-right">
                        Harga Jual
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-right">
                        Margin
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Stok
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Min
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.data as LaporanStokRow[]).map((row, idx) => (
                      <tr key={row.id}>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-mono">
                          {row.kode_barang}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-medium">
                          {row.nama_barang}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          {row.kategori}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right">
                          {formatRupiah(row.harga_beli)}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right">
                          {formatRupiah(row.harga_jual)}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right">
                          {formatRupiah(row.margin)}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center font-semibold">
                          {row.stok} {row.satuan}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          {row.stok_minimum}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          <StatusBadge status={row.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
