"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  adminApi,
  AdminStats,
  AdminUser,
  Category,
  categoryApi,
  errorMessage,
  PageResponse,
} from "@/lib/api";
import { Modal, Notice, Pagination } from "@/components/ui";
import {
  Activity,
  AlertTriangle,
  Bike,
  BookOpen,
  CheckCircle,
  Flag,
  FolderKanban,
  Home,
  Laptop,
  Lock,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  School,
  Search,
  Shield,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";

const CATEGORY_ICON_OPTIONS = [
  "BookOpen",
  "Home",
  "Laptop",
  "Bike",
  "Activity",
  "Package",
  "Tag",
  "Sparkles",
];

function renderCategoryIcon(iconName?: string | null) {
  switch (iconName) {
    case "BookOpen":
      return <BookOpen className="h-4 w-4" />;
    case "Home":
      return <Home className="h-4 w-4" />;
    case "Laptop":
      return <Laptop className="h-4 w-4" />;
    case "Bike":
      return <Bike className="h-4 w-4" />;
    case "Activity":
      return <Activity className="h-4 w-4" />;
    case "Tag":
      return <Tag className="h-4 w-4" />;
    case "Sparkles":
      return <Sparkles className="h-4 w-4" />;
    default:
      return <Package className="h-4 w-4" />;
  }
}

export default function AdminPage() {
  const { user, isAdmin, token, isLoading } = useAuth();
  const router = useRouter();
  const uid = useId();

  const [activeTab, setActiveTab] = useState<"users" | "categories">("users");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [usersPage, setUsersPage] = useState<PageResponse<AdminUser> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [userPageIndex, setUserPageIndex] = useState(0);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [confirmStatusUser, setConfirmStatusUser] = useState<AdminUser | null>(null);

  // Category CRUD state
  const [categoryModal, setCategoryModal] = useState<{
    mode: "create" | "edit";
    category?: Category;
  } | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catIcon, setCatIcon] = useState("Package");
  const [catDescription, setCatDescription] = useState("");
  const [catBusy, setCatBusy] = useState(false);
  const [catError, setCatError] = useState("");
  const [deleteCatTarget, setDeleteCatTarget] = useState<Category | null>(null);

  const filtersRef = useRef({ searchKeyword: "", statusFilter: "", page: 0 });

  useEffect(() => {
    filtersRef.current = { searchKeyword, statusFilter, page: userPageIndex };
  }, [searchKeyword, statusFilter, userPageIndex]);

  const loadData = useCallback(async (overrides?: { keyword?: string; status?: string; page?: number }) => {
    setLoading(true);
    try {
      const keyword = (overrides?.keyword ?? filtersRef.current.searchKeyword).trim();
      const status = overrides?.status ?? filtersRef.current.statusFilter;
      const page = overrides?.page ?? filtersRef.current.page;
      const [statsRes, usersRes, catsRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({
          keyword: keyword || undefined,
          status: status || undefined,
          page,
          size: 15,
        }),
        categoryApi.list(),
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (usersRes.success) setUsersPage(usersRes.data);
      if (catsRes.success) setCategories(catsRes.data || []);
    } catch (err) {
      setFeedback({ type: "error", text: errorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoading) return;

    if (!token) {
      router.replace("/login");
      return;
    }

    if (user && !isAdmin) {
      router.replace("/");
      return;
    }

    if (isAdmin) {
      void Promise.resolve().then(() => loadData());
    }
  }, [user, isAdmin, token, isLoading, router, loadData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setUserPageIndex(0);
    void loadData({ keyword: searchKeyword, status: statusFilter, page: 0 });
  };

  const confirmToggleStatus = async () => {
    if (!confirmStatusUser) return;
    const nextStatus = confirmStatusUser.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    setActionLoadingId(confirmStatusUser.id);
    setFeedback(null);
    try {
      const res = await adminApi.updateUserStatus(confirmStatusUser.id, nextStatus);
      if (res.success) {
        setFeedback({
          type: "success",
          text:
            nextStatus === "LOCKED"
              ? `Đã khóa tài khoản ${confirmStatusUser.studentCode}.`
              : `Đã mở khóa tài khoản ${confirmStatusUser.studentCode}.`,
        });
        setConfirmStatusUser(null);
        await loadData();
      }
    } catch (err) {
      setFeedback({ type: "error", text: errorMessage(err) });
      setConfirmStatusUser(null);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleVerify = async (targetUser: AdminUser) => {
    setActionLoadingId(targetUser.id);
    setFeedback(null);
    try {
      const res = await adminApi.toggleVerifyUser(targetUser.id);
      if (res.success) {
        setFeedback({
          type: "success",
          text: `Đã ${targetUser.isVerified ? "hủy xác thực" : "xác thực thẻ"} cho ${targetUser.fullName}.`,
        });
        await loadData();
      }
    } catch (err) {
      setFeedback({ type: "error", text: errorMessage(err) });
    } finally {
      setActionLoadingId(null);
    }
  };

  const openCreateCategory = () => {
    setCatName("");
    setCatSlug("");
    setCatIcon("Package");
    setCatDescription("");
    setCatError("");
    setCategoryModal({ mode: "create" });
  };

  const openEditCategory = (cat: Category) => {
    setCatName(cat.name);
    setCatSlug(cat.slug || "");
    setCatIcon(cat.icon || "Package");
    setCatDescription(cat.description || "");
    setCatError("");
    setCategoryModal({ mode: "edit", category: cat });
  };

  const submitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryModal) return;
    setCatBusy(true);
    setCatError("");
    try {
      const payload = {
        name: catName.trim(),
        slug: catSlug.trim() || undefined,
        icon: catIcon.trim() || undefined,
        description: catDescription.trim() || undefined,
      };
      if (categoryModal.mode === "create") {
        await categoryApi.create(payload);
        setFeedback({ type: "success", text: `Đã tạo danh mục "${payload.name}".` });
      } else if (categoryModal.category) {
        await categoryApi.update(categoryModal.category.id, payload);
        setFeedback({ type: "success", text: `Đã cập nhật danh mục "${payload.name}".` });
      }
      setCategoryModal(null);
      await loadData();
    } catch (err) {
      setCatError(errorMessage(err));
    } finally {
      setCatBusy(false);
    }
  };

  const confirmDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    setCatBusy(true);
    setFeedback(null);
    try {
      await categoryApi.remove(deleteCatTarget.id);
      setFeedback({
        type: "success",
        text: `Đã xóa danh mục "${deleteCatTarget.name}".`,
      });
      setDeleteCatTarget(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: errorMessage(err) });
      setDeleteCatTarget(null);
    } finally {
      setCatBusy(false);
    }
  };

  if (isLoading || !user || !isAdmin || (!isAdmin && loading)) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-purple-600" />
      </div>
    );
  }

  return (
    <main className="page-wrap">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-purple-100 p-2.5 text-purple-700">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Bảng điều khiển quản trị
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Quản lý sinh viên, danh mục sản phẩm và giám sát an toàn giao dịch
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/reports" className="btn-secondary text-xs">
            <Flag className="h-3.5 w-3.5 text-purple-600" />
            Xử lý vi phạm
          </Link>
          <button
            type="button"
            onClick={() => void loadData()}
            className="btn-secondary text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-5">
          <Notice success={feedback.type === "success"}>{feedback.text}</Notice>
        </div>
      )}

      {/* Balanced 6-KPI Grid (2x3 on mobile 390px, 3x2 on sm, 6x1 on lg) */}
      {stats && (
        <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tổng sinh viên</span>
              <Users className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalUsers}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Đang hoạt động</span>
              <UserCheck className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 tabular-nums">
              {stats.activeUsers}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Bị khóa</span>
              <UserX className="h-4 w-4 text-rose-500" />
            </div>
            <div className="text-2xl font-extrabold text-rose-600 tabular-nums">
              {stats.lockedUsers}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Đã xác thực</span>
              <CheckCircle className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-extrabold text-blue-600 tabular-nums">
              {stats.verifiedUsers}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tổng tin đăng</span>
              <Package className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalProducts}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Danh mục</span>
              <FolderKanban className="h-4 w-4 text-slate-500" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {categories.length}
            </div>
          </div>
        </div>
      )}

      {/* Admin Section Tabs */}
      <div
        role="tablist"
        aria-label="Phân hệ quản trị"
        className="mb-6 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "users"}
          onClick={() => setActiveTab("users")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "users"
              ? "bg-purple-600 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Users className="h-4 w-4" />
          Quản lý sinh viên
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "categories"}
          onClick={() => setActiveTab("categories")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
            activeTab === "categories"
              ? "bg-purple-600 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <FolderKanban className="h-4 w-4" />
          Quản lý danh mục ({categories.length})
        </button>
      </div>

      {activeTab === "users" ? (
        <>
          {/* Filter and Search Bar */}
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor={`${uid}-search`} className="sr-only">
                  Tìm kiếm sinh viên
                </label>
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id={`${uid}-search`}
                  name="keyword"
                  type="text"
                  placeholder="Tìm theo MSSV, Họ tên, Email hoặc Trường…"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="field mt-0 pl-10"
                />
              </div>

              <div className="sm:w-48">
                <label htmlFor={`${uid}-status`} className="sr-only">
                  Lọc trạng thái tài khoản
                </label>
                <select
                  id={`${uid}-status`}
                  name="status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="field mt-0"
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="ACTIVE">Đang hoạt động</option>
                  <option value="LOCKED">Đang bị khóa</option>
                </select>
              </div>

              <button
                type="submit"
                className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-purple-700"
              >
                Lọc &amp; tìm
              </button>
            </form>
          </div>

          {/* Users Container */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6">
              <h2 className="text-sm font-bold text-slate-900">
                Danh sách tài khoản sinh viên
              </h2>
              {usersPage && (
                <span className="text-xs text-slate-500 tabular-nums">
                  Tổng: <strong>{usersPage.totalElements}</strong> tài khoản
                </span>
              )}
            </div>

            {/* Mobile Card List (< md) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {usersPage?.content.map((u) => {
                const isCurrentUser = u.studentCode === user?.studentCode;
                const isActionLoading = actionLoadingId === u.id;
                return (
                  <div key={u.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {u.studentCode}
                          </span>
                          {u.isVerified && (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                              ✓ Đã xác thực
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-bold text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-400">
                          {u.email || u.phone || "Chưa có liên hệ"}
                        </p>
                      </div>

                      {u.status === "ACTIVE" ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <CheckCircle className="h-3 w-3" /> Hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" /> Đã khóa
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
                      <span className="flex items-center gap-1 truncate">
                        <School className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{u.universityName || "—"}</span>
                      </span>
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{u.campus || "—"}</span>
                      </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {u.trustScore == null ? "Chưa có" : `${u.trustScore.toFixed(1)}/5`}
                      </span>
                      <span className="tabular-nums">
                        Bài đăng: <strong>{u.productCount}</strong> món
                      </span>
                    </div>

                    {isCurrentUser || u.role === "ROLE_ADMIN" ? (
                      <p className="text-xs italic text-slate-400">Admin (Cố định)</p>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => void handleToggleVerify(u)}
                          className="btn-secondary flex-1 py-2 text-xs"
                        >
                          {u.isVerified ? "Hủy xác thực" : "Xác thực thẻ"}
                        </button>
                        <button
                          type="button"
                          disabled={isActionLoading}
                          onClick={() => setConfirmStatusUser(u)}
                          className={`flex flex-1 items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                            u.status === "ACTIVE"
                              ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {u.status === "ACTIVE" ? (
                            <>
                              <Lock className="h-3.5 w-3.5" /> Khóa tài khoản
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" /> Mở khóa
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">MSSV</th>
                    <th className="px-4 py-3">Sinh viên</th>
                    <th className="px-4 py-3">Trường &amp; KTX</th>
                    <th className="px-4 py-3">Tín nhiệm</th>
                    <th className="px-4 py-3">Bài đăng</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Xác thực</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {usersPage?.content.map((u) => {
                    const isCurrentUser = u.studentCode === user?.studentCode;
                    const isActionLoading = actionLoadingId === u.id;

                    return (
                      <tr key={u.id} className="transition-colors hover:bg-slate-50/60">
                        <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                          {u.studentCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/users/${u.id}`}
                            className="font-bold text-slate-900 hover:text-blue-600"
                          >
                            {u.fullName}
                          </Link>
                          <div className="text-[11px] text-slate-400">
                            {u.email || u.phone || "Chưa có liên hệ"}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1 text-slate-700">
                            <School className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="line-clamp-1">{u.universityName || "—"}</span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="line-clamp-1">{u.campus || "—"}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-2 py-0.5 font-bold text-amber-600 tabular-nums">
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                            {u.trustScore == null ? "—" : u.trustScore.toFixed(1)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <span className="font-semibold text-slate-700">{u.productCount}</span> món
                        </td>
                        <td className="px-4 py-3.5">
                          {u.status === "ACTIVE" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              <CheckCircle className="h-3 w-3" /> Hoạt động
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              <AlertTriangle className="h-3 w-3" /> Đã khóa
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {u.isVerified ? (
                            <span className="text-[11px] font-bold text-blue-600">
                              ✓ Đã xác thực
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Chưa</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {isCurrentUser || u.role === "ROLE_ADMIN" ? (
                            <span className="text-[11px] italic text-slate-400">
                              Admin (Cố định)
                            </span>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={() => void handleToggleVerify(u)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-slate-700 transition-colors hover:bg-slate-100"
                              >
                                {u.isVerified ? "Hủy xác thực" : "Xác thực thẻ"}
                              </button>
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={() => setConfirmStatusUser(u)}
                                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                  u.status === "ACTIVE"
                                    ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                }`}
                              >
                                {u.status === "ACTIVE" ? (
                                  <>
                                    <Lock className="h-3 w-3" /> Khóa
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="h-3 w-3" /> Mở khóa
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

          {usersPage && (
            <Pagination
              page={userPageIndex}
              pages={usersPage.totalPages}
              onChange={(nextPage) => {
                setUserPageIndex(nextPage);
                void loadData({ page: nextPage });
              }}
            />
          )}
        </>
      ) : (
        /* Category CRUD Management */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Danh mục sản phẩm trên sàn
              </h2>
              <p className="text-xs text-slate-500">
                Thêm mới, chỉnh sửa hoặc xóa danh mục (không thể xóa danh mục đang có tin đăng).
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateCategory}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-purple-700"
            >
              <Plus className="h-4 w-4" />
              Thêm danh mục
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    {renderCategoryIcon(cat.icon)}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-purple-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-purple-700">
                        #{cat.id}
                      </span>
                      <h3 className="font-bold text-slate-900">{cat.name}</h3>
                      {cat.slug && (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          {cat.slug}
                        </span>
                      )}
                      {cat.icon && (
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] text-blue-700">
                          {cat.icon}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {cat.description || "Chưa có mô tả danh mục."}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteCatTarget(cat)}
                    className="btn-danger py-1.5 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirm Lock/Unlock User Modal */}
      {confirmStatusUser && (
        <Modal
          title={
            confirmStatusUser.status === "ACTIVE"
              ? "Xác nhận khóa tài khoản"
              : "Xác nhận mở khóa tài khoản"
          }
          onClose={() => !actionLoadingId && setConfirmStatusUser(null)}
        >
          <p className="text-sm leading-relaxed text-slate-600">
            {confirmStatusUser.status === "ACTIVE" ? (
              <>
                Bạn có chắc chắn muốn <strong>khóa</strong> tài khoản{" "}
                <strong className="font-mono text-slate-900">
                  {confirmStatusUser.studentCode}
                </strong>{" "}
                ({confirmStatusUser.fullName})? Tài khoản bị khóa sẽ không thể đăng nhập hoặc giao dịch.
              </>
            ) : (
              <>
                Bạn có chắc chắn muốn <strong>mở khóa</strong> tài khoản{" "}
                <strong className="font-mono text-slate-900">
                  {confirmStatusUser.studentCode}
                </strong>{" "}
                ({confirmStatusUser.fullName})?
              </>
            )}
          </p>
          <div className="mt-5 flex justify-end gap-2.5">
            <button
              type="button"
              disabled={!!actionLoadingId}
              onClick={() => setConfirmStatusUser(null)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!!actionLoadingId}
              onClick={() => void confirmToggleStatus()}
              className={
                confirmStatusUser.status === "ACTIVE" ? "btn-danger" : "btn-primary"
              }
            >
              {actionLoadingId
                ? "Đang xử lý…"
                : confirmStatusUser.status === "ACTIVE"
                  ? "Khóa tài khoản"
                  : "Mở khóa"}
            </button>
          </div>
        </Modal>
      )}

      {/* Create / Edit Category Modal */}
      {categoryModal && (
        <Modal
          title={
            categoryModal.mode === "create"
              ? "Thêm danh mục mới"
              : `Chỉnh sửa danh mục #${categoryModal.category?.id}`
          }
          onClose={() => !catBusy && setCategoryModal(null)}
        >
          <form onSubmit={submitCategory} className="space-y-4">
            {catError && <Notice>{catError}</Notice>}
            <div>
              <label htmlFor={`${uid}-cat-name`} className="field-label">
                Tên danh mục <span className="text-rose-500">*</span>
              </label>
              <input
                id={`${uid}-cat-name`}
                name="name"
                required
                maxLength={100}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ví dụ: Dụng cụ phòng thí nghiệm"
                className="field"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-cat-slug`} className="field-label">
                  Slug (tự sinh nếu để trống)
                </label>
                <input
                  id={`${uid}-cat-slug`}
                  name="slug"
                  maxLength={100}
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="dung-cu-thi-nghiem"
                  className="field font-mono text-xs"
                />
              </div>

              <div>
                <label htmlFor={`${uid}-cat-icon`} className="field-label">
                  Biểu tượng (Icon)
                </label>
                <select
                  id={`${uid}-cat-icon`}
                  name="icon"
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="field"
                >
                  {CATEGORY_ICON_OPTIONS.map((icon) => (
                    <option key={icon} value={icon}>
                      {icon}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor={`${uid}-cat-desc`} className="field-label">
                Mô tả
              </label>
              <textarea
                id={`${uid}-cat-desc`}
                name="description"
                rows={3}
                maxLength={500}
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
                placeholder="Mô tả ngắn về nhóm sản phẩm trong danh mục…"
                className="field"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={catBusy}
                onClick={() => setCategoryModal(null)}
                className="btn-secondary"
              >
                Hủy
              </button>
              <button type="submit" disabled={catBusy} className="btn-primary">
                {catBusy
                  ? "Đang lưu…"
                  : categoryModal.mode === "create"
                    ? "Tạo danh mục"
                    : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Category Confirmation Modal */}
      {deleteCatTarget && (
        <Modal
          title="Xác nhận xóa danh mục"
          onClose={() => !catBusy && setDeleteCatTarget(null)}
        >
          <p className="text-sm leading-relaxed text-slate-600">
            Bạn có chắc chắn muốn xóa danh mục{" "}
            <strong className="text-slate-900">&ldquo;{deleteCatTarget.name}&rdquo;</strong>?
            Lưu ý: hệ thống sẽ từ chối xóa nếu danh mục này đang có sản phẩm.
          </p>
          <div className="mt-5 flex justify-end gap-2.5">
            <button
              type="button"
              disabled={catBusy}
              onClick={() => setDeleteCatTarget(null)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={catBusy}
              onClick={() => void confirmDeleteCategory()}
              className="btn-danger"
            >
              {catBusy ? "Đang xóa…" : "Xác nhận xóa"}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
