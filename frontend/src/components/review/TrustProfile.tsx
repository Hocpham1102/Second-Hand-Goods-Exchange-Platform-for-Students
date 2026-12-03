"use client";
import { useState } from "react";
import Link from "next/link";
import { Star, CheckCircle2, Flag } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ReportModal } from "@/components/review/ReportModal";
import { Empty, Notice, Pagination } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { dateTime, type Page, type Review, type Trust } from "@/lib/types";

export function TrustProfile({ id }: { id: string }) {
  const trust = useApi<Trust>(`/users/${id}/trust`);
  const [page, setPage] = useState(0);
  const reviews = useApi<Page<Review>>(`/users/${id}/reviews?page=${page}`);
  const { user, login } = useAuth();
  const [report, setReport] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <main className="page-wrap max-w-4xl">
      <Link
        href="/"
        className="mb-5 inline-block text-sm font-medium text-blue-600"
      >
        ← Chợ đồ cũ
      </Link>
      {trust.loading ? (
        <p role="status">Đang tải tín nhiệm…</p>
      ) : trust.error ? (
        <Notice>
          {trust.error}
          <button onClick={trust.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : (
        trust.data && (
          <>
            <section className="panel">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold">{trust.data.fullName}</h1>
                  <p className="mt-1 text-sm text-slate-500">
                    {trust.data.universityName || "Sinh viên CampusExchange"}
                  </p>
                </div>
                {user?.id !== trust.data.userId && (
                  <button
                    className="btn-secondary"
                    onClick={() => (user ? setReport(true) : login())}
                  >
                    <Flag size={15} />
                    Báo cáo tài khoản
                  </button>
                )}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-amber-50 p-4">
                  <Star className="mb-2 text-amber-500" size={21} />
                  <p className="text-2xl font-bold text-amber-700">
                    {trust.data.trustScore == null
                      ? "—"
                      : `${trust.data.trustScore}/5`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Điểm tín nhiệm</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="mt-7 text-2xl font-bold">
                    {trust.data.reviewCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Đánh giá đã nhận
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-4">
                  <CheckCircle2 className="mb-2 text-emerald-600" size={21} />
                  <p className="text-2xl font-bold text-emerald-700">
                    {trust.data.completedDeals}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Giao dịch hoàn tất
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <Flag className="mb-2 text-slate-500" size={21} />
                  <p className="text-2xl font-bold">
                    {trust.data.confirmedReports}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Vi phạm đã xác minh
                  </p>
                </div>
              </div>
              <p className="mt-5 text-xs leading-relaxed text-slate-500">
                Điểm là trung bình các đánh giá từ giao dịch hoàn tất, làm tròn
                2 chữ số. Tài khoản chưa có đánh giá hiển thị “—”. Báo cáo chỉ
                được tính vào vi phạm sau khi quản trị viên xác minh.
              </p>
            </section>
            {sent && (
              <div className="mt-5">
                <Notice success>
                  Đã gửi báo cáo. Theo dõi kết quả ở trang Báo cáo.
                </Notice>
              </div>
            )}
            <h2 className="mb-4 mt-8 text-lg font-bold">
              Đánh giá từ sinh viên
            </h2>
            {reviews.loading ? (
              <p role="status">Đang tải đánh giá…</p>
            ) : reviews.error ? (
              <Notice>
                {reviews.error}
                <button onClick={reviews.reload} className="ml-2 underline">
                  Thử lại
                </button>
              </Notice>
            ) : !reviews.data?.content.length ? (
              <Empty title="Chưa có đánh giá">
                Các đánh giá sẽ xuất hiện sau giao dịch hoàn tất.
              </Empty>
            ) : (
              <div className="space-y-3">
                {reviews.data.content.map((review) => (
                  <article key={review.id} className="panel">
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                      <Link
                        href={`/users/${review.reviewerId}`}
                        className="font-semibold text-blue-600"
                      >
                        {review.reviewerName}
                      </Link>
                      <span className="font-semibold text-amber-600">
                        {review.rating}/5 ★
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                      {review.comment}
                    </p>
                    <p className="mt-3 text-xs text-slate-400">
                      {dateTime(review.createdAt)}
                    </p>
                  </article>
                ))}
              </div>
            )}
            {reviews.data && (
              <Pagination
                page={page}
                pages={reviews.data.totalPages}
                onChange={setPage}
              />
            )}
            {report && (
              <ReportModal
                userId={trust.data.userId}
                name={trust.data.fullName}
                onClose={() => setReport(false)}
                onSaved={() => setSent(true)}
              />
            )}
          </>
        )
      )}
    </main>
  );
}
