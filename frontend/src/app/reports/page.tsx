"use client";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { ReportsList } from "@/components/review/ReportsList";

export default function ReportsPage() {
  return (
    <main className="page-wrap max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Báo cáo của tôi
      </h1>
      <p className="mb-6 mt-1.5 text-sm text-slate-500">
        Theo dõi các phản ánh về gian lận, không đến hẹn và kết luận xử lý từ quản trị viên.
      </p>
      <RequireAuth
        title="Đăng nhập để theo dõi báo cáo"
        description="Dùng MSSV để xem danh sách báo cáo bạn đã gửi và kết luận từ quản trị viên."
      >
        <ReportsList />
      </RequireAuth>
    </main>
  );
}
