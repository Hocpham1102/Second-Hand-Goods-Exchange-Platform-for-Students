"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "@/components/NotificationBell";
import {
  UserCheck,
  Shield,
  Star,
  LogOut,
  User,
  Search,
  ChevronDown,
  MessageCircle,
} from "lucide-react";

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-blue-500/20">
            SV
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-lg text-slate-900 tracking-tight">CampusExchange</span>
              {isAdmin && (
                <span className="text-[10px] bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded uppercase">
                  Admin
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block">Sàn Giao Dịch Đồ Cũ Sinh Viên</p>
          </div>
        </Link>

        {/* Search */}
        <div className="flex-1 max-w-md hidden md:flex items-center relative">
          <Search className="absolute left-3 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm giáo trình, quạt KTX, máy tính..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-100 border border-transparent rounded-full focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {user && <><Link href="/chat" className="flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-600"><span className="hidden sm:inline">Tin nhắn</span><span className="sm:hidden"><MessageCircle className="h-5 w-5" /></span></Link><NotificationBell /></>}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-slate-100 border border-slate-200 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs uppercase">
                  {user.fullName.substring(0, 2)}
                </div>
                <div className="text-left hidden sm:block">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-slate-800 line-clamp-1">{user.fullName}</span>
                    {user.isVerified && <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">MSSV: {user.studentCode}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* Dropdown menu */}
              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-sm"
                  onClick={() => setDropdownOpen(false)}
                >
                  <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50">
                    <p className="font-semibold text-slate-900 line-clamp-1">{user.fullName}</p>
                    <p className="text-xs text-slate-500 font-mono">MSSV: {user.studentCode}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {user.trustScore} uy tín
                      </span>
                      {user.campus && (
                        <span className="text-[10px] text-slate-500 truncate max-w-[120px]">{user.campus}</span>
                      )}
                    </div>
                  </div>

                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 px-4 py-2.5 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                  >
                    <User className="w-4 h-4" />
                    <span>Hồ sơ cá nhân & Đổi mật khẩu</span>
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-purple-700 hover:bg-purple-50 font-medium"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Bảng điều khiển Quản trị viên</span>
                    </Link>
                  )}

                  <div className="border-t border-slate-100 my-1"></div>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 w-full text-left px-4 py-2 text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="flex items-center gap-1 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <UserCheck className="w-4 h-4 text-blue-600" />
                <span>Đăng nhập MSSV</span>
              </Link>
              <Link
                href="/register"
                className="flex items-center gap-1 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm shadow-blue-600/30 transition-all"
              >
                <span>Đăng ký</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
