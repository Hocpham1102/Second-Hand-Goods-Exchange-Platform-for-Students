"use client";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { ReportsList } from "@/components/review/ReportsList";
export default function AdminReportsPage() {
  return (
    <main className="page-wrap max-w-5xl">
      <h1 className="text-2xl font-bold">Xử lý báo cáo vi phạm</h1>
      <p className="mb-6 mt-2 text-sm text-slate-500">
        Xem xét bằng chứng và ghi nhận kết luận cho từng báo cáo.
      </p>
      <RequireAuth>
        <ReportsList admin />
      </RequireAuth>
    </main>
  );
}
