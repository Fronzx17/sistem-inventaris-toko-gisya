import type { StatusStok } from "@/lib/inventory";

export function StatusBadge({ status }: { status: StatusStok }) {
  if (status === "HABIS") {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        Habis
      </span>
    );
  }

  if (status === "MENIPIS") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        Menipis
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
      Aman
    </span>
  );
}
