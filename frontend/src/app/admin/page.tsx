"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { adminApi, AdminStats, AdminUser, PageResponse } from "@/lib/api";
import {
  Shield,
  Users,
  UserCheck,
  UserX,
  Package,
  Search,
  CheckCircle,
  AlertTriangle,
  Lock,
  Unlock,
  Star,
  RefreshCw,
  School,
  MapPin,
} from "lucide-react";

export default function AdminPage() {
  const { user, isAdmin, token } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersPage, setUsersPage] = useState<PageResponse<AdminUser> | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  useEffect(() => {
    if (!token && typeof window !== "undefined") {
      router.push("/login");
      return;
    }

    if (user && !isAdmin) {
      alert("Bạn không có quyền truy cập trang Quản Trị Viên");
      router.push("/");
      return;
    }

    if (isAdmin) {
      loadData();
    }
  }, [user, isAdmin, token, router]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({
          keyword: searchKeyword.trim() || undefined,
          status: statusFilter || undefined,
          page: 0,
          size: 20,
        }),
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (usersRes.success) setUsersPage(usersRes.data);
    } catch (err) {
      console.error("Lỗi khi tải dữ liệu admin:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleToggleStatus = async (targetUser: AdminUser) => {
    const nextStatus = targetUser.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    const confirmMsg =
      nextStatus === "LOCKED"
        ? `Bạn có chắc chắn muốn KHÓA tài khoản MSSV: ${targetUser.studentCode} (${targetUser.fullName})?`
        : `Bạn có chắc chắn muốn MỞ KHÓA tài khoản MSSV: ${targetUser.studentCode}?`;

    if (!confirm(confirmMsg)) return;

    setActionLoadingId(targetUser.id);
    try {
      const res = await adminApi.updateUserStatus(targetUser.id, nextStatus);
      if (res.success) {
        // Refresh local list & stats
        await loadData();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Thao tác thất bại";
      alert(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleVerify = async (targetUser: AdminUser) => {
    setActionLoadingId(targetUser.id);
    try {
      const res = await adminApi.toggleVerifyUser(targetUser.id);
      if (res.success) {
        await loadData();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Thao tác thất bại";
      alert(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!isAdmin && loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full font-sans">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 text-purple-700 rounded-xl">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Bảng Điều Khiển Quản Trị (Admin Dashboard)
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Quản lý sinh viên, kiểm soát an toàn giao dịch và giám sát hoạt động sàn
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-8">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Tổng Sinh Viên</span>
              <Users className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900">{stats.totalUsers}</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Đang Hoạt Động</span>
              <UserCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-600">{stats.activeUsers}</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Tài Khoản Bị Khóa</span>
              <UserX className="w-4 h-4 text-rose-500" />
            </div>
            <div className="text-2xl font-extrabold text-rose-600">{stats.lockedUsers}</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Đã Xác Thực Thẻ</span>
              <CheckCircle className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-2xl font-extrabold text-indigo-600">{stats.verifiedUsers}</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Tổng Tin Đăng</span>
              <Package className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900">{stats.totalProducts}</div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-6">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo MSSV, Họ tên, Email hoặc Trường..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-purple-500 focus:outline-none"
            />
          </div>

          <div className="sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:border-purple-500 focus:outline-none"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="LOCKED">Đang bị khóa</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold transition-all shadow-sm"
          >
            Lọc & Tìm
          </button>
        </form>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-sm">Danh Sách Tài Khoản Sinh Viên</h2>
          {usersPage && (
            <span className="text-xs text-slate-500">
              Tổng số: <strong>{usersPage.totalElements}</strong> sinh viên
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">MSSV</th>
                <th className="py-3 px-4">Sinh Viên</th>
                <th className="py-3 px-4">Trường & KTX</th>
                <th className="py-3 px-4">Tín Nhiệm</th>
                <th className="py-3 px-4">Bài Đăng</th>
                <th className="py-3 px-4">Trạng Thái</th>
                <th className="py-3 px-4">Xác Thực</th>
                <th className="py-3 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {usersPage?.content.map((u) => {
                const isCurrentUser = u.studentCode === user?.studentCode;
                const isActionLoading = actionLoadingId === u.id;

                return (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* MSSV */}
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {u.studentCode}
                    </td>

                    {/* Student Info */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{u.fullName}</div>
                      <div className="text-[11px] text-slate-400">{u.email || u.phone || "Chưa có liên hệ"}</div>
                    </td>

                    {/* School & Campus */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1 text-slate-700">
                        <School className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="line-clamp-1">{u.universityName || "-"}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="line-clamp-1">{u.campus || "-"}</span>
                      </div>
                    </td>

                    {/* Trust Score */}
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-0.5 text-amber-600 bg-amber-50 px-2 py-0.5 rounded font-bold">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {u.trustScore}
                      </span>
                    </td>

                    {/* Products count */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-700">{u.productCount}</span> món
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {u.status === "ACTIVE" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <AlertTriangle className="w-3 h-3" /> Đã khóa
                        </span>
                      )}
                    </td>

                    {/* Verify */}
                    <td className="py-3.5 px-4">
                      {u.isVerified ? (
                        <span className="text-blue-600 font-bold text-[11px]">✓ Đã xác thực</span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Chưa</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      {isCurrentUser || u.role === "ROLE_ADMIN" ? (
                        <span className="text-[11px] text-slate-400 italic">Admin (Cố định)</span>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Toggle Verify */}
                          <button
                            disabled={isActionLoading}
                            onClick={() => handleToggleVerify(u)}
                            className="px-2 py-1 text-[11px] rounded border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
                            title="Bật/Tắt xác thực thẻ sinh viên"
                          >
                            {u.isVerified ? "Hủy xác thực" : "Xác thực thẻ"}
                          </button>

                          {/* Toggle Lock */}
                          <button
                            disabled={isActionLoading}
                            onClick={() => handleToggleStatus(u)}
                            className={`flex items-center gap-1 px-2.5 py-1 text-[11px] rounded font-semibold transition-colors ${
                              u.status === "ACTIVE"
                                ? "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                            }`}
                          >
                            {u.status === "ACTIVE" ? (
                              <>
                                <Lock className="w-3 h-3" /> Khóa
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3 h-3" /> Mở khóa
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
