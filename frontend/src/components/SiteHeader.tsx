"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, PlusCircle, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

export function SiteHeader() {
  const { user, loading, login, logout } = useAuth();
  const path = usePathname();
  const links = [
    ["/", "Chợ đồ cũ"],
    ["/deals", "Giao dịch"],
    ["/inventory", "Kho đồ của tôi"],
    ["/reports", "Báo cáo"],
  ];
  if (user?.role === "ROLE_ADMIN")
    links.push(["/admin/reports", "Xử lý vi phạm"]);
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-bold text-white shadow-sm">
            SV
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            CampusExchange
          </span>
        </Link>
        <div className="flex items-center gap-2 text-sm">
          {user ? (
            <>
              <Link
                href={`/users/${user.id}`}
                className="max-w-36 truncate font-semibold text-slate-700"
              >
                {user.fullName}
              </Link>
              <button
                onClick={logout}
                aria-label="Đăng xuất"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <button
              disabled={loading}
              onClick={login}
              className="btn-secondary"
            >
              <LogIn size={16} />
              Đăng nhập MSSV
            </button>
          )}
          <Link href="/post" className="btn-primary">
            <PlusCircle size={16} />
            <span className="hidden sm:inline">Đăng tin</span>
          </Link>
        </div>
        <nav
          aria-label="Điều hướng chính"
          className="flex w-full gap-1 overflow-x-auto text-sm"
        >
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 font-medium ${path === href ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {href === "/deals" && <RefreshCw size={15} />}
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
