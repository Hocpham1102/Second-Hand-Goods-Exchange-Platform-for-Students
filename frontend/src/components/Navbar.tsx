"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { imageUrl } from "@/lib/api";
import { getInitials } from "@/lib/types";
import { BrandLogo } from "@/components/BrandLogo";
import NotificationBell from "@/components/NotificationBell";
import MessagesNavLink from "@/components/chat/MessagesNavLink";
import {
  Award,
  ChevronDown,
  Flag,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  RefreshCw,
  Search,
  Shield,
  Star,
  Store,
  User,
  UserCheck,
  X,
} from "lucide-react";

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const pathname = usePathname();
  const [dropdownPath, setDropdownPath] = useState<string | null>(null);
  const [mobilePath, setMobilePath] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const uid = useId();

  const dropdownOpen = dropdownPath === pathname;
  const mobileMenuOpen = mobilePath === pathname;

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setDropdownPath(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDropdownPath(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobilePath(null);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileMenuOpen]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = searchKeyword.trim();
    setMobilePath(null);
    router.push(
      trimmed ? `/products?keyword=${encodeURIComponent(trimmed)}` : "/products",
    );
  };

  const handleLogout = () => {
    logout();
    setDropdownPath(null);
    setMobilePath(null);
    router.push("/login");
  };

  const navLinks: Array<{
    href: string;
    label: string;
    exact?: boolean;
    icon: React.ComponentType<{ className?: string; size?: number }>;
  }> = [
    { href: "/", label: "Chợ đồ cũ", exact: true, icon: Store },
    { href: "/products", label: "Tìm kiếm", exact: true, icon: Search },
  ];

  if (user) {
    navLinks.push(
      { href: "/deals", label: "Giao dịch", exact: false, icon: RefreshCw },
      { href: "/inventory", label: "Kho đồ của tôi", exact: true, icon: Package },
      { href: "/reports", label: "Báo cáo", exact: true, icon: Flag },
    );
  }
  if (isAdmin) {
    navLinks.push(
      { href: "/admin", label: "Quản trị SV", exact: true, icon: Shield },
      { href: "/admin/reports", label: "Xử lý vi phạm", exact: true, icon: Flag },
    );
  }

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  // Tránh lặp ô tìm kiếm header trên trang chủ (/) và trang tìm kiếm (/products) vốn đã có thanh tìm kiếm chính
  const hideDesktopSearch = pathname === "/" || pathname === "/products";
  const avatarSrc = user?.avatarUrl ? imageUrl(user.avatarUrl) : "";
  const initials = getInitials(user?.fullName, "SV");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <Link href="/" className="flex min-w-0 shrink items-center overflow-hidden">
            <BrandLogo
              size="sm"
              showSubtitle
              className="sm:[&>svg]:h-10 sm:[&>svg]:w-10"
              badge={
                isAdmin ? (
                  <span className="hidden sm:inline-block rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-purple-700">
                    Admin
                  </span>
                ) : null
              }
            />
          </Link>

          {/* Desktop Search (hiển thị trên các trang con chưa có ô tìm kiếm chính) */}
          {!hideDesktopSearch && (
            <form
              onSubmit={handleSearch}
              className="relative hidden max-w-md flex-1 items-center md:flex"
              role="search"
            >
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                id={`${uid}-desktop-search`}
                name="keyword"
                type="search"
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                placeholder="Tìm giáo trình, quạt KTX, máy tính…"
                aria-label="Tìm kiếm đồ cũ"
                className="w-full rounded-full border border-slate-200 bg-slate-100 py-2 pl-9 pr-4 text-sm text-slate-800 placeholder:text-slate-400 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </form>
          )}

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            {user && (
              <>
                <MessagesNavLink />
                <NotificationBell />
              </>
            )}

            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() =>
                    setDropdownPath((prev) => (prev === pathname ? null : pathname))
                  }
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                  aria-label={`Tài khoản ${user.fullName}`}
                  className="flex items-center gap-1.5 rounded-full sm:border sm:border-slate-200 sm:px-2 sm:py-1 transition-colors hover:bg-slate-100"
                >
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt={user.fullName}
                      width={32}
                      height={32}
                      unoptimized
                      className="h-8 w-8 shrink-0 rounded-full bg-slate-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold uppercase text-blue-700">
                      {initials}
                    </div>
                  )}
                  <div className="hidden text-left md:block">
                    <div className="flex items-center gap-1">
                      <span className="line-clamp-1 max-w-28 text-xs font-semibold text-slate-800">
                        {user.fullName}
                      </span>
                      {user.isVerified && (
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">
                      {isAdmin ? "ADMIN · " : "MSSV: "}
                      {user.studentCode}
                    </span>
                  </div>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
                </button>

                {/* Dropdown menu */}
                {dropdownOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white py-2 text-sm shadow-xl"
                    onClick={() => setDropdownPath(null)}
                  >
                    <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <p className="line-clamp-1 font-semibold text-slate-900">
                          {user.fullName}
                        </p>
                        {isAdmin && (
                          <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-purple-700">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xs text-slate-500">
                        {isAdmin ? "Mã QT: " : "MSSV: "}
                        {user.studentCode}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {user.trustScore == null
                            ? "Chưa có đánh giá"
                            : `${user.trustScore}/5 uy tín`}
                        </span>
                        {user.campus && (
                          <span className="max-w-[120px] truncate text-[10px] text-slate-500">
                            {user.campus}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link
                      href="/profile"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                    >
                      <User className="h-4 w-4" />
                      <span>Hồ sơ cá nhân &amp; mật khẩu</span>
                    </Link>

                    <Link
                      href={`/users/${user.id}`}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                    >
                      <Award className="h-4 w-4" />
                      <span>Hồ sơ tín nhiệm</span>
                    </Link>

                    {isAdmin && (
                      <>
                        <Link
                          href="/admin"
                          className="flex items-center gap-2.5 px-4 py-2.5 font-medium text-purple-700 hover:bg-purple-50"
                        >
                          <Shield className="h-4 w-4" />
                          <span>Quản trị sinh viên</span>
                        </Link>
                        <Link
                          href="/admin/reports"
                          className="flex items-center gap-2.5 px-4 py-2.5 font-medium text-purple-700 hover:bg-purple-50"
                        >
                          <Flag className="h-4 w-4" />
                          <span>Xử lý vi phạm</span>
                        </Link>
                      </>
                    )}

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1 sm:gap-1.5">
                <Link
                  href="/login"
                  className="flex items-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-blue-600"
                >
                  <UserCheck className="hidden sm:inline h-4 w-4 text-blue-600" />
                  <span className="hidden sm:inline">Đăng nhập MSSV</span>
                  <span className="sm:hidden">Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  className="hidden items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 md:flex"
                >
                  <span>Đăng ký</span>
                </Link>
              </div>
            )}

            <Link
              href="/post"
              className="flex h-8 sm:h-9 items-center gap-1 rounded-lg bg-blue-600 px-2 sm:px-3.5 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-700"
            >
              <PlusCircle className="hidden sm:inline h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Đăng tin</span>
              <span className="sm:hidden">+ Đăng</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                setMobilePath((prev) => (prev === pathname ? null : pathname))
              }
              aria-expanded={mobileMenuOpen}
              aria-controls={`${uid}-mobile-menu`}
              aria-label={mobileMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Desktop navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-1 pb-2.5 pt-0.5 text-sm md:flex"
        >
          {navLinks.map(({ href, label, exact, icon: Icon }) => {
            const active = isLinkActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon size={14} className={active ? "text-blue-600" : "text-slate-400"} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile drawer menu */}
        {mobileMenuOpen && (
          <div
            id={`${uid}-mobile-menu`}
            className="border-t border-slate-100 pb-4 pt-3 md:hidden"
          >
            <form onSubmit={handleSearch} className="relative mb-3" role="search">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id={`${uid}-mobile-search`}
                name="keyword"
                type="search"
                value={searchKeyword}
                onChange={(event) => setSearchKeyword(event.target.value)}
                placeholder="Tìm giáo trình, quạt KTX, máy tính…"
                aria-label="Tìm kiếm đồ cũ"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-20 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
              >
                Tìm
              </button>
            </form>

            <nav aria-label="Menu di động" className="grid gap-1">
              {navLinks.map(({ href, label, exact, icon: Icon }) => {
                const active = isLinkActive(href, exact);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobilePath(null)}
                    className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-blue-50 text-blue-700"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon size={16} className={active ? "text-blue-600" : "text-slate-400"} />
                    {label}
                  </Link>
                );
              })}

              {!user && (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <Link
                    href="/login"
                    onClick={() => setMobilePath(null)}
                    className="btn-secondary text-xs"
                  >
                    Đăng nhập MSSV
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobilePath(null)}
                    className="btn-primary text-xs"
                  >
                    Đăng ký ngay
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
