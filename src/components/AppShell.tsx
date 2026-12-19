"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ArrowUpFromLine,
  Tags,
  Bell,
  FileText,
  FolderKanban,
  LogOut,
  Store,
  Menu,
  X,
  UserCircle2,
  AlertTriangle,
} from "lucide-react";
import type { SessionUser, UserRole } from "@/lib/auth";
import type { StatusStok } from "@/lib/inventory";
import { LogoutDialog } from "./LogoutDialog";
import { StatusBadge } from "./StatusBadge";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  roles: UserRole[];
}

interface NotifikasiHeaderItem {
  id: number;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  stok: number;
  stok_minimum: number;
  status: StatusStok;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    roles: ["ADMIN"],
  },
  {
    href: "/barang",
    label: "Kelola Data Barang",
    icon: <Package className="h-4 w-4" />,
    roles: ["ADMIN"],
  },
  {
    href: "/kategori",
    label: "Kelola Kategori",
    icon: <FolderKanban className="h-4 w-4" />,
    roles: ["ADMIN"],
  },
  {
    href: "/barang-keluar",
    label: "Transaksi Barang Keluar",
    icon: <ArrowUpFromLine className="h-4 w-4" />,
    roles: ["ADMIN"],
  },
  {
    href: "/ubah-harga",
    label: "Ubah Harga Barang",
    icon: <Tags className="h-4 w-4" />,
    roles: ["ADMIN"],
  },
  {
    href: "/notifikasi",
    label: "Notifikasi Stok",
    icon: <Bell className="h-4 w-4" />,
    roles: ["ADMIN"],
  },
  {
    href: "/laporan",
    label: "Laporan Inventaris",
    icon: <FileText className="h-4 w-4" />,
    roles: ["ADMIN", "PEMILIK"],
  },
];

interface AppShellProps {
  user: SessionUser;
  children: ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifItems, setNotifItems] = useState<NotifikasiHeaderItem[]>([]);
  const [notifReloadKey, setNotifReloadKey] = useState(0);
  const notifRef = useRef<HTMLDivElement>(null);

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user.role)
  );

  const roleLabel = user.role === "ADMIN" ? "Admin" : "Pemilik Toko";

  useEffect(() => {
    if (user.role !== "ADMIN") return;
    let cancelled = false;

    async function loadNotifikasi() {
      try {
        const res = await fetch("/api/notifikasi", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) {
          setNotifItems(Array.isArray(json.data) ? json.data : []);
        }
      } catch {
        // Abaikan error jaringan pada badge header
      }
    }

    loadNotifikasi();

    function handleStokUpdated() {
      setNotifReloadKey((k) => k + 1);
    }
    window.addEventListener("gisya:stok-updated", handleStokUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener("gisya:stok-updated", handleStokUpdated);
    };
  }, [user.role, notifReloadKey, pathname]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [notifOpen]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">
              Toko Gisya
            </p>
            <p className="text-xs text-slate-500">Sistem Inventaris</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-3">
          <UserCircle2 className="h-9 w-9 text-emerald-700 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user.namaLengkap}
            </p>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
              {roleLabel}
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Menu Utama
        </p>
        {visibleItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.href === "/notifikasi" && notifItems.length > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? "bg-white text-emerald-800"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {notifItems.length}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden md:block md:w-64 md:shrink-0 print:hidden">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[80vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-900 md:hidden">
              Inventaris Toko Gisya
            </span>
            <p className="hidden md:block text-sm font-medium text-slate-600">
              Sistem Informasi Inventaris Toko Gisya
            </p>
          </div>

          <div className="flex items-center gap-3">
            {user.role === "ADMIN" && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Notifikasi stok menipis"
                  className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <Bell className="h-5 w-5" />
                  {notifItems.length > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                      {notifItems.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        <span className="text-sm font-semibold text-slate-900">
                          Notifikasi Stok ({notifItems.length})
                        </span>
                      </div>
                      <Link
                        href="/notifikasi"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        Lihat Semua
                      </Link>
                    </div>

                    {notifItems.length === 0 ? (
                      <div className="p-5 text-center text-xs text-slate-500">
                        Semua stok barang dalam kondisi aman.
                      </div>
                    ) : (
                      <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                        {notifItems.map((item) => (
                          <li key={item.id} className="px-4 py-3 hover:bg-slate-50">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-900">
                                  {item.nama_barang}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Sisa stok:{" "}
                                  <span className="font-semibold text-slate-800">
                                    {item.stok} {item.satuan}
                                  </span>{" "}
                                  (Min: {item.stok_minimum})
                                </p>
                              </div>
                              <StatusBadge status={item.status} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
              {roleLabel}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </div>
  );
}
