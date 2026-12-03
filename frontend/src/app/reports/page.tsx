"use client";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { ReportsList } from "@/components/review/ReportsList";
export default function ReportsPage() {
  return (
    <main className="page-wrap max-w-5xl">
      <h1 className="text-2xl font-bold">Báo cáo của tôi</h1>
      <p className="mb-6 mt-2 text-sm text-slate-500">
        Theo dõi phản ánh về gian lận, bom hàng và kết quả xử lý.
      </p>
      <RequireAuth>
        <ReportsList />
      </RequireAuth>
    </main>
  );
}
