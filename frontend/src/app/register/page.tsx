"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/BrandLogo";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  School,
  User,
  UserCheck,
} from "lucide-react";

export default function RegisterPage() {
  const uid = useId();
  const [formData, setFormData] = useState({
    studentCode: "",
    fullName: "",
    password: "",
    email: "",
    phone: "",
    universityName: "Đại học Bách Khoa",
    campus: "KTX Khu A",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register({
        studentCode: formData.studentCode.trim(),
        fullName: formData.fullName.trim(),
        password: formData.password,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        universityName: formData.universityName,
        campus: formData.campus,
      });
      router.push("/");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Đăng ký không thành công. Vui lòng kiểm tra lại thông tin.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-blue-50/50 to-slate-100/70 p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mb-3 flex justify-center">
            <BrandLogo size="lg" showText={false} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Đăng ký tài khoản sinh viên
          </h1>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500 text-balance">
            Đăng ký bằng Mã số sinh viên để bắt đầu trao đổi &amp; mua bán đồ dùng
          </p>
        </div>

        {/* Error alert */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${uid}-studentCode`}
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Mã số sinh viên (MSSV) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserCheck className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id={`${uid}-studentCode`}
                  type="text"
                  name="studentCode"
                  required
                  autoComplete="username"
                  placeholder="20210001"
                  value={formData.studentCode}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-fullName`}
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id={`${uid}-fullName`}
                  type="text"
                  name="fullName"
                  required
                  autoComplete="name"
                  placeholder="Nguyễn Văn An"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor={`${uid}-password`}
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Mật khẩu <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id={`${uid}-password`}
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Tối thiểu 6 ký tự"
                value={formData.password}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-10 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-2.5 top-1.5 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${uid}-email`}
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Email sinh viên (không bắt buộc)
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id={`${uid}-email`}
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="an.nv@edu.vn"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-phone`}
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Số điện thoại / Zalo
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id={`${uid}-phone`}
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  placeholder="0987654321"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${uid}-university`}
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Trường đại học
              </label>
              <div className="relative">
                <School className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <select
                  id={`${uid}-university`}
                  name="universityName"
                  value={formData.universityName}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="Đại học Bách Khoa">Đại học Bách Khoa</option>
                  <option value="Đại học Khoa Học Tự Nhiên">Đại học Khoa Học Tự Nhiên</option>
                  <option value="Đại học Công Nghệ Thông Tin">Đại học Công Nghệ Thông Tin</option>
                  <option value="Đại học Kinh Tế - Luật">Đại học Kinh Tế - Luật</option>
                  <option value="Đại học Sư Phạm Kỹ Thuật">Đại học Sư Phạm Kỹ Thuật</option>
                  <option value="Khác">Trường khác</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-campus`}
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Khuôn viên / KTX thường trú
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <select
                  id={`${uid}-campus`}
                  name="campus"
                  value={formData.campus}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="KTX Khu A">KTX Khu A</option>
                  <option value="KTX Khu B">KTX Khu B</option>
                  <option value="Cơ sở 1 (Trung tâm)">Cơ sở 1 (Trung tâm)</option>
                  <option value="Khu trọ Làng Đại Học">Khu trọ Làng Đại Học</option>
                  <option value="Khu trọ ngoài KTX">Khu trọ ngoài KTX</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-2 w-full py-3"
          >
            {loading ? "Đang xử lý đăng ký..." : "Hoàn tất đăng ký"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-slate-500">
          Đã có tài khoản sinh viên?{" "}
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
