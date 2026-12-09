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
  ShieldCheck,
  UserCheck,
} from "lucide-react";

export default function LoginPage() {
  const uid = useId();
  const [studentCode, setStudentCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const loggedInUser = await login(studentCode.trim(), password);
      router.push(loggedInUser?.role === "ROLE_ADMIN" ? "/admin" : "/");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (code: string, pass: string) => {
    setStudentCode(code);
    setPassword(pass);
    setError(null);
  };

  return (
    <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-blue-50/50 to-slate-100/70 p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mb-3 flex justify-center">
            <BrandLogo size="lg" showText={false} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Đăng nhập sinh viên
          </h1>
          <p className="mx-auto mt-1.5 max-w-xs text-sm text-slate-500 text-balance">
            Dùng Mã số sinh viên (MSSV) để mua bán và trao đổi đồ cũ tại trường
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor={`${uid}-studentCode`}
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Mã số sinh viên (MSSV) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <UserCheck className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id={`${uid}-studentCode`}
                name="studentCode"
                type="text"
                required
                autoComplete="username"
                placeholder="Ví dụ: 20210001"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${uid}-password`}
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Mật khẩu <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                id={`${uid}-password`}
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Nhập mật khẩu của bạn"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-11 text-sm text-slate-800 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-2.5 top-2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Demo Accounts Quick-fill */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="mb-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Tài khoản mẫu trải nghiệm nhanh
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemoAccount("20210001", "123456")}
              className="rounded-xl border border-slate-200 p-2.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <UserCheck className="h-3.5 w-3.5 text-blue-600" /> Sinh viên mẫu
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                MSSV: 20210001
              </div>
            </button>

            <button
              type="button"
              onClick={() => fillDemoAccount("ADMIN01", "admin123")}
              className="rounded-xl border border-purple-200 p-2.5 text-left transition-colors hover:border-purple-300 hover:bg-purple-50/50"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-800">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-600" /> Quản trị viên
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                MSSV: ADMIN01
              </div>
            </button>
          </div>
        </div>

        {/* Footer Link */}
        <div className="mt-6 text-center text-xs text-slate-500">
          Bạn là tân sinh viên chưa có tài khoản?{" "}
          <Link href="/register" className="font-semibold text-blue-600 hover:underline">
            Đăng ký bằng MSSV ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
