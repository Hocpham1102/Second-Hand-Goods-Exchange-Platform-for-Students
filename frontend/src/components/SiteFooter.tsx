"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, MapPin, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/context/AuthContext";

export function SiteFooter() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (pathname === "/admin" || pathname?.startsWith("/admin/")) {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex">
              <BrandLogo size="sm" showSubtitle />
            </Link>
            <p className="text-xs leading-relaxed text-slate-500">
              Nền tảng trao đổi đồ cũ, giáo trình và vật dụng KTX dành riêng cho cộng đồng sinh viên.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Khám phá
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/" className="hover:text-blue-600 transition-colors">
                  Chợ đồ cũ sinh viên
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-blue-600 transition-colors">
                  Tìm kiếm &amp; lọc nâng cao
                </Link>
              </li>
              <li>
                <Link href="/products?isExchange=true" className="hover:text-blue-600 transition-colors">
                  Món đồ nhận trao đổi
                </Link>
              </li>
              <li>
                <Link href="/post" className="hover:text-blue-600 transition-colors">
                  Đăng tin mới
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Giao dịch &amp; tài khoản
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              {user ? (
                <>
                  <li>
                    <Link href="/deals" className="hover:text-blue-600 transition-colors">
                      Quản lý giao dịch
                    </Link>
                  </li>
                  <li>
                    <Link href="/inventory" className="hover:text-blue-600 transition-colors">
                      Kho đồ của tôi
                    </Link>
                  </li>
                  <li>
                    <Link href="/chat" className="hover:text-blue-600 transition-colors">
                      Tin nhắn trao đổi
                    </Link>
                  </li>
                  <li>
                    <Link href="/profile" className="hover:text-blue-600 transition-colors">
                      Hồ sơ cá nhân
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link href="/login" className="hover:text-blue-600 transition-colors">
                      Đăng nhập bằng MSSV
                    </Link>
                  </li>
                  <li>
                    <Link href="/register" className="hover:text-blue-600 transition-colors">
                      Đăng ký tài khoản mới
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              An toàn giao dịch
            </h2>
            <ul className="mt-3 space-y-2 text-xs text-slate-500">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                <span>Ưu tiên gặp trực tiếp tại sảnh KTX hoặc thư viện trường.</span>
              </li>
              <li className="flex items-start gap-2">
                <RefreshCw className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Kiểm tra kỹ món đồ trước khi hai bên bấm xác nhận hoàn tất.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span>Xem điểm tín nhiệm và báo cáo vi phạm khi có sự cố.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:flex-row">
          <p>© 2026 CampusExchange · Nền tảng trao đổi đồ cũ dành cho sinh viên</p>
          <p className="text-slate-400">Hẹn gặp tại trường · Xác nhận hai chiều · Minh bạch tín nhiệm</p>
        </div>
      </div>
    </footer>
  );
}
