"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Flag,
  MapPin,
  MessageCircle,
  MessageSquareQuote,
  Package,
  Star,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProductCard } from "@/components/ProductCard";
import { ReportModal } from "@/components/review/ReportModal";
import { Empty, Notice, Pagination } from "@/components/ui";
import { imageUrl } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import {
  dateTime,
  getInitials,
  type Page,
  type Product,
  type Review,
  type Trust,
} from "@/lib/types";

export function TrustProfile({ id }: { id: string }) {
  const trust = useApi<Trust>(`/users/${id}/trust`);
  const [page, setPage] = useState(0);
  const reviews = useApi<Page<Review>>(`/users/${id}/reviews?page=${page}`);
  const listings = useApi<Page<Product>>(`/products?sellerId=${id}&size=8`);
  const { user, login } = useAuth();
  const [report, setReport] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <main className="page-wrap max-w-5xl">
      <Link
        href="/"
        className="mb-5 inline-block text-sm font-medium text-blue-600 hover:underline"
      >
        ← Chợ đồ cũ
      </Link>

      {trust.loading ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Đang tải hồ sơ tín nhiệm…
        </p>
      ) : trust.error ? (
        <Notice>
          {trust.error}
          <button type="button" onClick={trust.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : (
        trust.data && (
          <>
            <section className="panel">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  {trust.data.avatarUrl ? (
                    <Image
                      src={imageUrl(trust.data.avatarUrl)}
                      alt={trust.data.fullName}
                      width={64}
                      height={64}
                      unoptimized
                      className="h-16 w-16 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-lg font-extrabold text-white shadow-sm">
                      {getInitials(trust.data.fullName, "SV")}
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        {trust.data.fullName}
                      </h1>
                      {trust.data.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <UserCheck size={13} />
                          Đã xác thực
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                      <span>{trust.data.universityName || "Thành viên CampusExchange"}</span>
                      {trust.data.campus && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <MapPin size={13} className="text-slate-400" />
                          {trust.data.campus}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {user?.id !== trust.data.userId && (
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={user ? `/chat?userId=${trust.data.userId}` : "/login"}
                      className="btn-secondary text-xs"
                    >
                      <MessageCircle size={15} />
                      Nhắn tin
                    </Link>
                    <button
                      type="button"
                      className="btn-secondary text-xs hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => (user ? setReport(true) : login())}
                    >
                      <Flag size={15} />
                      Báo cáo tài khoản
                    </button>
                  </div>
                )}
              </div>

              {/* 4 Stat Tiles - all with aligned icons */}
              <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-4">
                  <Star className="mb-2 text-amber-500" size={21} />
                  <p className="text-2xl font-bold text-amber-700 tabular-nums">
                    {trust.data.trustScore == null
                      ? "—"
                      : `${trust.data.trustScore}/5`}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">Điểm tín nhiệm</p>
                </div>

                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                  <MessageSquareQuote className="mb-2 text-blue-600" size={21} />
                  <p className="text-2xl font-bold text-blue-700 tabular-nums">
                    {trust.data.reviewCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">Đánh giá đã nhận</p>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                  <CheckCircle2 className="mb-2 text-emerald-600" size={21} />
                  <p className="text-2xl font-bold text-emerald-700 tabular-nums">
                    {trust.data.completedDeals}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">Giao dịch hoàn tất</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <Flag className="mb-2 text-slate-500" size={21} />
                  <p className="text-2xl font-bold text-slate-800 tabular-nums">
                    {trust.data.confirmedReports}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">Vi phạm đã xác minh</p>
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
                  Đã gửi báo cáo. Theo dõi kết quả ở trang{" "}
                  <Link href="/reports" className="font-semibold underline">
                    Báo cáo
                  </Link>
                  .
                </Notice>
              </div>
            )}

            {/* Active listings by this user */}
            <section className="mt-8">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Package size={18} className="text-blue-600" />
                  Tin đang đăng ({listings.data?.totalElements ?? 0})
                </h2>
              </div>

              {listings.loading ? (
                <p role="status" className="py-6 text-sm text-slate-500">
                  Đang tải tin đăng…
                </p>
              ) : listings.error ? (
                <Notice>{listings.error}</Notice>
              ) : !listings.data?.content.length ? (
                <Empty title="Hiện chưa có món đồ đang mở bán hoặc trao đổi">
                  Người dùng này hiện không có tin đăng nào ở trạng thái sẵn sàng.
                </Empty>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {listings.data.content.map((item, idx) => (
                    <ProductCard key={item.id} product={item} priority={idx < 4} />
                  ))}
                </div>
              )}
            </section>

            {/* Reviews */}
            <section className="mt-8">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
                <Star size={18} className="text-amber-500" />
                Đánh giá từ sinh viên
              </h2>

              {reviews.loading ? (
                <p role="status" className="py-6 text-sm text-slate-500">
                  Đang tải đánh giá…
                </p>
              ) : reviews.error ? (
                <Notice>
                  {reviews.error}
                  <button type="button" onClick={reviews.reload} className="ml-2 underline">
                    Thử lại
                  </button>
                </Notice>
              ) : !reviews.data?.content.length ? (
                <Empty
                  title="Chưa có đánh giá"
                  icon={<Star className="mx-auto mb-3 text-slate-300" size={36} />}
                >
                  Các đánh giá sẽ xuất hiện sau giao dịch hoàn tất.
                </Empty>
              ) : (
                <div className="space-y-3">
                  {reviews.data.content.map((review) => (
                    <article key={review.id} className="panel">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <Link
                          href={`/users/${review.reviewerId}`}
                          className="font-semibold text-blue-600 hover:underline"
                        >
                          {review.reviewerName}
                        </Link>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 tabular-nums">
                          <Star size={12} className="fill-amber-400 text-amber-400" />
                          {review.rating}/5
                        </span>
                      </div>
                      <p className="mt-2.5 whitespace-pre-wrap text-sm text-slate-600">
                        {review.comment}
                      </p>
                      <p className="mt-2.5 text-xs text-slate-400">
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
            </section>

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
