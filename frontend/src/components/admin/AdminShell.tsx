"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/BrandLogo";
import { getInitials } from "@/lib/types";
import {
  AlertTriangle,
  ExternalLink,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";

const ADMIN_NAV_ITEMS = [
  {
    href: "/admin",
    label: "Tổng quan & Sinh viên",
    description: "Tài khoản, xác thực & danh mục",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/admin/reports",
    label: "Báo cáo vi phạm",
    description: "Kiểm tra bằng chứng & xử lý",
    icon: Flag,
    exact: false,
  },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, token, isLoading, isAdmin, logout, refreshUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const uid = useId();

  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const mobileDrawerOpen = drawerPath === pathname;

  useEffect(() => {
    if (isLoading) return;
    if (!token) {
      router.replace("/login");
      return;
    }
    if (user && user.role !== "ROLE_ADMIN") {
      router.replace("/");
    }
  }, [isLoading, token, user, router]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerPath(null);
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mobileDrawerOpen]);

  const handleLogout = () => {
    setDrawerPath(null);
    logout();
    router.replace("/login");
  };

  const handleRetryProfile = async () => {
    setRetrying(true);
    try {
      await refreshUser();
    } finally {
      setRetrying(false);
    }
  };

  const isNavActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  };

  const pageMeta =
    pathname === "/admin/reports" || pathname?.startsWith("/admin/reports/")
      ? {
          title: "Báo cáo vi phạm",
          subtitle: "Đối chiếu bằng chứng hình ảnh và xử lý khiếu nại",
        }
      : {
          title: "Tổng quan & Sinh viên",
          subtitle: "Quản trị tài khoản, xác thực thẻ và danh mục sản phẩm",
        };

  if (isLoading) {
    return (
      <div
        role="status"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center"
      >
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-purple-600" />
        <p className="text-sm font-medium text-slate-600">
          Đang xác thực phiên quản trị…
        </p>
      </div>
    );
  }

  if (!token) {
    return (
      <div
        role="status"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center"
      >
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-purple-600" />
        <p className="text-sm font-medium text-slate-600">
          Chưa đăng nhập. Đang chuyển tới trang đăng nhập…
        </p>
      </div>
    );
  }

  if (token && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg sm:p-8"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Không thể tải hồ sơ quản trị
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Kết nối tới máy chủ bị gián đoạn hoặc phiên làm việc cần được kiểm tra lại.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              disabled={retrying}
              onClick={() => void handleRetryProfile()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-purple-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} />
              {retrying ? "Đang thử lại…" : "Thử lại"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary"
            >
              <LogOut className="h-4 w-4" />
              Đăng nhập lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin || user?.role !== "ROLE_ADMIN") {
    return (
      <div
        role="status"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center"
      >
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-200 border-t-purple-600" />
        <p className="text-sm font-medium text-slate-600">
          Tài khoản không có quyền quản trị. Đang chuyển về trang chủ…
        </p>
      </div>
    );
  }

  const initials = getInitials(user.fullName, "AD");

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      {/* Sidebar Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5"
        >
          <BrandLogo size="sm" showText={false} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-bold tracking-tight text-white">
                CampusExchange
              </span>
              <span className="rounded-md bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-300 ring-1 ring-purple-400/30">
                Admin
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-400">
              Cổng quản trị hệ thống
            </p>
          </div>
        </Link>

        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Đóng menu quản trị"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Sidebar Nav */}
      <nav
        aria-label="Điều hướng quản trị"
        className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5"
      >
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Phân hệ quản lý
        </p>
        {ADMIN_NAV_ITEMS.map(({ href, label, description, icon: Icon, exact }) => {
          const active = isNavActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-all ${
                active
                  ? "bg-purple-600 text-white shadow-sm shadow-purple-950/50"
                  : "text-slate-300 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  active ? "text-white" : "text-slate-400 group-hover:text-purple-300"
                }`}
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug">
                  {label}
                </span>
                <span
                  className={`mt-0.5 block text-[11px] leading-tight ${
                    active ? "text-purple-100" : "text-slate-500 group-hover:text-slate-400"
                  }`}
                >
                  {description}
                </span>
              </span>
            </Link>
          );
        })}

        <div className="pt-4">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Liên kết nhanh
          </p>
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-900 hover:text-white"
          >
            <span>Xem sàn công khai</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </Link>
        </div>
      </nav>

      {/* Sidebar Footer: Admin Identity & Logout */}
      <div className="border-t border-slate-800/80 p-3">
        <div className="mb-2.5 flex items-center gap-2.5 rounded-xl bg-slate-900/90 p-2.5 ring-1 ring-slate-800">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-600/25 text-xs font-bold text-purple-200 ring-1 ring-purple-400/30">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {user.fullName}
            </p>
            <p className="truncate font-mono text-[11px] text-slate-400">
              {user.studentCode}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-100/80 text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            aria-hidden="true"
            onClick={() => setDrawerPath(null)}
          />
          <aside
            id={`${uid}-admin-drawer`}
            aria-label="Menu quản trị di động"
            className="relative z-10 w-72 max-w-[85vw] shadow-2xl"
          >
            {renderSidebarContent(() => setDrawerPath(null))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Dedicated Admin Topbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerPath(pathname)}
                aria-expanded={mobileDrawerOpen}
                aria-controls={`${uid}-admin-drawer`}
                aria-label="Mở menu quản trị"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold text-slate-900 sm:text-base">
                    {pageMeta.title}
                  </span>
                  <span className="hidden rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-700 ring-1 ring-purple-200 sm:inline-flex">
                    Khu vực quản trị
                  </span>
                </div>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {pageMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-600 text-[11px] font-bold text-white">
                  {initials}
                </div>
                <div className="hidden text-left sm:block">
                  <div className="flex items-center gap-1">
                    <span className="max-w-32 truncate text-xs font-semibold text-slate-800">
                      {user.fullName}
                    </span>
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-purple-600" />
                  </div>
                  <p className="font-mono text-[10px] leading-none text-slate-500">
                    ADMIN · {user.studentCode}
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-slate-700 sm:hidden">
                  {user.studentCode}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Đăng xuất khỏi quản trị"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50 sm:px-3"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
        </header>

        {/* Single <main> landmark inside AdminShell */}
        <main id="admin-main" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
