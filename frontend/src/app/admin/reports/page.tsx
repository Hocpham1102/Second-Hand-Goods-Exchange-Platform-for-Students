"use client";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { ReportsList } from "@/components/review/ReportsList";

export default function AdminReportsPage() {
  return (
    <main className="page-wrap max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Xử lý báo cáo vi phạm
      </h1>
      <p className="mb-6 mt-1.5 text-sm text-slate-500">
        Xem xét bằng chứng và ghi nhận kết luận cho từng báo cáo từ sinh viên.
      </p>
      <RequireAuth
        title="Đăng nhập tài khoản Quản trị viên"
        description="Vui lòng đăng nhập bằng tài khoản Quản trị viên để xem và xử lý hàng đợi vi phạm."
      >
        <ReportsList admin />
      </RequireAuth>
    </main>
  );
}
