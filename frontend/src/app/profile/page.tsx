"use client";

import React, { useEffect, useId, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { imageUrl, uploadImage, userApi, type UserProfile } from "@/lib/api";
import { getInitials } from "@/lib/types";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  School,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  User,
} from "lucide-react";

function isRenderableImageUrl(value: string): boolean {
  return /^(https?:\/\/|\/|blob:)/i.test(value.trim());
}

export default function ProfilePage() {
  const { user, token, isLoading, refreshUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !token) {
      router.replace("/login");
    }
  }, [isLoading, token, router]);

  if (isLoading || !user) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600" />
      </div>
    );
  }

  return <ProfileForm key={user.id} user={user} refreshUser={refreshUser} />;
}

function ProfileForm({
  user,
  refreshUser,
}: {
  user: UserProfile;
  refreshUser: () => Promise<void>;
}) {
  const uid = useId();
  const isAdmin = user.role === "ROLE_ADMIN";

  const [profileData, setProfileData] = useState({
    fullName: user.fullName || "",
    email: user.email || "",
    phone: user.phone || "",
    universityName: user.universityName || "",
    campus: user.campus || "",
    avatarUrl: user.avatarUrl || "",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const [activeTab, setActiveTab] = useState<"info" | "password">("info");
  const [profileMessage, setProfileMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const previewAvatar = profileData.avatarUrl.trim();
  const canRenderAvatar = previewAvatar.length > 0 && isRenderableImageUrl(previewAvatar);
  const initials = getInitials(profileData.fullName || user.fullName, isAdmin ? "QT" : "SV");

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setProfileMessage(null);
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setProfileMessage({
        type: "error",
        text: "Ảnh đại diện phải là tệp hình ảnh có dung lượng tối đa 10 MB.",
      });
      return;
    }

    setAvatarUploading(true);
    try {
      const res = await uploadImage(file);
      setProfileData((prev) => ({ ...prev, avatarUrl: res.url }));
      setProfileMessage({
        type: "success",
        text: "Đã tải ảnh đại diện lên. Nhấn \"Lưu thay đổi\" để cập nhật hồ sơ.",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Tải ảnh đại diện thất bại.";
      setProfileMessage({ type: "error", text: msg });
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);
    setProfileLoading(true);

    try {
      const res = await userApi.updateProfile({
        fullName: profileData.fullName.trim(),
        email: profileData.email.trim() || undefined,
        phone: profileData.phone.trim() || undefined,
        universityName: profileData.universityName,
        campus: profileData.campus,
        avatarUrl: profileData.avatarUrl.trim(),
      });

      if (res.success) {
        await refreshUser();
        setProfileMessage({
          type: "success",
          text: isAdmin
            ? "Cập nhật thông tin tài khoản quản trị thành công!"
            : "Cập nhật thông tin sinh viên thành công!",
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Cập nhật thất bại.";
      setProfileMessage({ type: "error", text: msg });
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMessage({
        type: "error",
        text: "Mật khẩu mới và xác nhận mật khẩu không khớp nhau.",
      });
      return;
    }

    setPasswordLoading(true);

    try {
      const res = await userApi.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      if (res.success) {
        setPasswordMessage({ type: "success", text: "Đổi mật khẩu thành công!" });
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Đổi mật khẩu thất bại.";
      setPasswordMessage({ type: "error", text: msg });
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <main className="page-wrap max-w-5xl">
      {/* Page Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {isAdmin ? "Hồ sơ quản trị viên" : "Hồ sơ cá nhân sinh viên"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isAdmin
            ? "Quản lý thông tin tài khoản quản trị, ảnh đại diện và bảo mật mật khẩu."
            : "Quản lý thông tin tài khoản, độ tin cậy và bảo mật mật khẩu."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Single Avatar & Summary Card */}
        <div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            {canRenderAvatar ? (
              <Image
                src={imageUrl(previewAvatar)}
                alt={profileData.fullName || user.fullName}
                width={88}
                height={88}
                unoptimized
                className="mx-auto mb-3 h-22 w-22 rounded-full border border-slate-200 object-cover shadow-md shadow-blue-500/15"
              />
            ) : (
              <div className="mx-auto mb-3 flex h-22 w-22 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-2xl font-extrabold uppercase text-white shadow-md shadow-blue-500/20">
                {initials}
              </div>
            )}

            <h2 className="text-base font-bold text-slate-900">
              {profileData.fullName || user.fullName}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              {isAdmin ? "Mã QT: " : "MSSV: "}
              {user.studentCode}
            </p>

            {/* Upload / Remove avatar directly under the single preview */}
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" />
                <span>{avatarUploading ? "Đang tải…" : "Đổi ảnh đại diện"}</span>
                <input
                  id={`${uid}-avatar-file`}
                  name="avatarFile"
                  type="file"
                  accept="image/*"
                  disabled={avatarUploading}
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
              {previewAvatar && (
                <button
                  type="button"
                  onClick={() => setProfileData((prev) => ({ ...prev, avatarUrl: "" }))}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa ảnh
                </button>
              )}
            </div>

            {/* Badges */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {isAdmin ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
                  <Shield className="h-3 w-3" /> Quản trị viên hệ thống
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 tabular-nums">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    {user.trustScore == null
                      ? "Chưa có đánh giá"
                      : `${user.trustScore} tín nhiệm`}
                  </span>
                  {user.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3 w-3 text-emerald-600" /> Đã xác thực
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
                      Chưa xác thực thẻ
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5 text-left text-xs text-slate-600">
              {(!isAdmin || user.universityName) && (
                <div className="flex items-center gap-2">
                  <School className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{user.universityName || "Chưa cập nhật trường"}</span>
                </div>
              )}
              {(!isAdmin || user.campus) && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{user.campus || "Chưa cập nhật KTX"}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{user.email || "Chưa cập nhật email"}</span>
              </div>
              {(!isAdmin || user.phone) && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{user.phone || "Chưa cập nhật số điện thoại"}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Settings Tabs */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Concentric Tabs Header */}
            <div
              role="tablist"
              aria-label="Cài đặt hồ sơ"
              className="flex gap-1.5 border-b border-slate-200 bg-slate-50/70 p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "info"}
                onClick={() => setActiveTab("info")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-[10px] py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                  activeTab === "info"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <User className="h-4 w-4" />
                {isAdmin ? "Thông tin tài khoản" : "Thông tin sinh viên"}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "password"}
                onClick={() => setActiveTab("password")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-[10px] py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                  activeTab === "password"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <KeyRound className="h-4 w-4" />
                Đổi mật khẩu
              </button>
            </div>

            {/* Tab 1: Profile Info Form */}
            {activeTab === "info" && (
              <form onSubmit={handleProfileSubmit} className="space-y-4 p-6">
                {profileMessage && (
                  <div
                    role={profileMessage.type === "success" ? "status" : "alert"}
                    className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                      profileMessage.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    }`}
                  >
                    {profileMessage.type === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <span>{profileMessage.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${uid}-code`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      {isAdmin ? "Mã tài khoản (cố định)" : "Mã số sinh viên (cố định)"}
                    </label>
                    <input
                      id={`${uid}-code`}
                      name="studentCode"
                      type="text"
                      disabled
                      value={user.studentCode}
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-sm text-slate-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${uid}-fullName`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Họ và tên <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id={`${uid}-fullName`}
                      name="fullName"
                      type="text"
                      required
                      value={profileData.fullName}
                      onChange={(e) =>
                        setProfileData({ ...profileData, fullName: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${uid}-email`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Email liên hệ
                    </label>
                    <input
                      id={`${uid}-email`}
                      name="email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) =>
                        setProfileData({ ...profileData, email: e.target.value })
                      }
                      placeholder="vidu@edu.vn"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${uid}-phone`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Số điện thoại / Zalo
                    </label>
                    <input
                      id={`${uid}-phone`}
                      name="phone"
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) =>
                        setProfileData({ ...profileData, phone: e.target.value })
                      }
                      placeholder="0987654321"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${uid}-university`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      {isAdmin ? "Đơn vị quản lý (tuỳ chọn)" : "Trường đại học"}
                    </label>
                    <input
                      id={`${uid}-university`}
                      name="universityName"
                      type="text"
                      value={profileData.universityName}
                      onChange={(e) =>
                        setProfileData({ ...profileData, universityName: e.target.value })
                      }
                      placeholder="ĐH Bách Khoa, ĐH KHTN…"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${uid}-campus`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      {isAdmin ? "Khu vực phụ trách (tuỳ chọn)" : "Khuôn viên / ký túc xá"}
                    </label>
                    <input
                      id={`${uid}-campus`}
                      name="campus"
                      type="text"
                      value={profileData.campus}
                      onChange={(e) =>
                        setProfileData({ ...profileData, campus: e.target.value })
                      }
                      placeholder="KTX Khu A, KTX Khu B…"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`${uid}-avatarUrl`}
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Đường dẫn ảnh đại diện (tuỳ chọn)
                  </label>
                  <input
                    id={`${uid}-avatarUrl`}
                    name="avatarUrl"
                    type="text"
                    value={profileData.avatarUrl}
                    onChange={(e) =>
                      setProfileData({ ...profileData, avatarUrl: e.target.value })
                    }
                    placeholder="Dán URL ảnh (/uploads/... hoặc https://...)"
                    maxLength={500}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-3">
                  <button
                    type="submit"
                    disabled={profileLoading || avatarUploading}
                    className="btn-primary text-xs sm:text-sm"
                  >
                    <Save className="h-4 w-4" />
                    {profileLoading ? "Đang lưu…" : "Lưu thay đổi"}
                  </button>
                </div>
              </form>
            )}

            {/* Tab 2: Password Form */}
            {activeTab === "password" && (
              <form onSubmit={handlePasswordSubmit} className="space-y-4 p-6">
                {passwordMessage && (
                  <div
                    role={passwordMessage.type === "success" ? "status" : "alert"}
                    className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                      passwordMessage.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    }`}
                  >
                    {passwordMessage.type === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <span>{passwordMessage.text}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor={`${uid}-currentPassword`}
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Mật khẩu hiện tại <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id={`${uid}-currentPassword`}
                      name="currentPassword"
                      type={showCurrentPw ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Nhập mật khẩu hiện tại"
                      value={passwordData.currentPassword}
                      onChange={(e) =>
                        setPasswordData({ ...passwordData, currentPassword: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 pr-10 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label={showCurrentPw ? "Ẩn mật khẩu hiện tại" : "Hiện mật khẩu hiện tại"}
                      className="absolute right-2.5 top-1.5 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`${uid}-newPassword`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Mật khẩu mới <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id={`${uid}-newPassword`}
                        name="newPassword"
                        type={showNewPw ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Tối thiểu 6 ký tự"
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, newPassword: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 pr-10 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw((v) => !v)}
                        aria-label={showNewPw ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
                        className="absolute right-2.5 top-1.5 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`${uid}-confirmPassword`}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id={`${uid}-confirmPassword`}
                        name="confirmPassword"
                        type={showConfirmPw ? "text" : "password"}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        placeholder="Nhập lại mật khẩu mới"
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            confirmPassword: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 pr-10 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw((v) => !v)}
                        aria-label={showConfirmPw ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
                        className="absolute right-2.5 top-1.5 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                      >
                        {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-3">
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="btn-primary text-xs sm:text-sm"
                  >
                    <Lock className="h-4 w-4" />
                    {passwordLoading ? "Đang đổi mật khẩu…" : "Cập nhật mật khẩu"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
