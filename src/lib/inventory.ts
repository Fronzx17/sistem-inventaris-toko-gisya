export function hitungMargin(hargaBeli: number, hargaJual: number): number {
  return hargaJual - hargaBeli;
}

export function hitungPersentaseMargin(
  hargaBeli: number,
  hargaJual: number
): number {
  if (hargaBeli <= 0) return 0;
  return ((hargaJual - hargaBeli) / hargaBeli) * 100;
}

export type StatusStok = "HABIS" | "MENIPIS" | "AMAN";

export function cekStatusStok(stok: number, stokMinimum: number): StatusStok {
  if (stok <= 0) return "HABIS";
  if (stok <= stokMinimum) return "MENIPIS";
  return "AMAN";
}

export function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}
