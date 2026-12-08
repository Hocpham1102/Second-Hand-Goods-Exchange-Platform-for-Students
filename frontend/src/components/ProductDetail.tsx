"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChevronRight,
  Eye,
  Flag,
  MapPin,
  MessageCircle,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { BarterModal } from "@/components/deal/BarterModal";
import { ReportModal } from "@/components/review/ReportModal";
import { Modal, Notice } from "@/components/ui";
import { deleteProduct, errorMessage, imageUrl } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import {
  dateTime,
  getInitials,
  money,
  productBadgeStyles,
  productLabels,
  type DealType,
  type Product,
} from "@/lib/types";

export function ProductDetail({ id }: { id: string }) {
  const product = useApi<Product>(`/products/${id}`);
  const { user, login } = useAuth();
  const router = useRouter();
  const [activeImage, setActiveImage] = useState(0);
  const [mode, setMode] = useState<DealType | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  function propose(type: DealType) {
    if (!user) login();
    else setMode(type);
  }

  function handleMessageSeller() {
    if (!product.data) return;
    if (!user) {
      login();
      return;
    }
    router.push(`/chat?productId=${product.data.id}`);
  }

  function handleReportSeller() {
    if (!user) {
      login();
      return;
    }
    setReportOpen(true);
  }

  async function confirmDelete() {
    if (!product.data) return;
    setDeleteError("");
    setDeleting(true);
    try {
      await deleteProduct(product.data.id);
      setConfirmDeleteOpen(false);
      router.push("/inventory");
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  const images = product.data?.imageUrls || [];
  const currentImgIndex = activeImage < images.length ? activeImage : 0;
  const activeUrl = images[currentImgIndex];

  return (
    <main className="page-wrap">
      {product.data ? (
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
          <Link href="/" className="font-medium text-blue-600 hover:underline">
            Chợ đồ cũ
          </Link>
          <ChevronRight size={14} className="text-slate-400" />
          <Link
            href={`/products?categoryId=${product.data.categoryId}`}
            className="hover:text-blue-600 hover:underline"
          >
            {product.data.categoryName}
          </Link>
          <ChevronRight size={14} className="text-slate-400" />
          <span className="truncate max-w-[220px] sm:max-w-md font-medium text-slate-700">
            {product.data.title}
          </span>
        </nav>
      ) : (
        <Link
          href="/"
          className="mb-5 inline-block text-sm font-medium text-blue-600 hover:underline"
        >
          ← Chợ đồ cũ
        </Link>
      )}

      {product.loading ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Đang tải món đồ…
        </p>
      ) : product.error ? (
        <Notice>
          {product.error}
          <button type="button" onClick={product.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : (
        product.data && (
          <>
            <div className="grid gap-7 lg:grid-cols-12">
              {/* Image Gallery */}
              <div className="space-y-3 lg:col-span-6">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  {activeUrl ? (
                    <Image
                      src={imageUrl(activeUrl)}
                      alt={product.data.title}
                      fill
                      unoptimized
                      loading="eager"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <Tag size={56} />
                      <span className="text-xs font-medium">Chưa có hình ảnh</span>
                    </div>
                  )}
                  {product.data.isExchange && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                      <RefreshCw size={12} />
                      Nhận đổi đồ
                    </span>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="grid grid-cols-5 gap-2.5">
                    {images.map((url, idx) => (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => setActiveImage(idx)}
                        aria-label={`Xem ảnh ${idx + 1}`}
                        className={`relative aspect-square overflow-hidden rounded-xl border bg-slate-100 transition ${
                          idx === currentImgIndex
                            ? "border-blue-600 ring-2 ring-blue-600/25"
                            : "border-slate-200 opacity-80 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={imageUrl(url)}
                          alt={`${product.data?.title} - ảnh ${idx + 1}`}
                          fill
                          unoptimized
                          loading={idx === 0 ? "eager" : undefined}
                          className="object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Detail Panel */}
              <div className="panel space-y-5 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {product.data.categoryName}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${productBadgeStyles[product.data.status]}`}
                    >
                      {productLabels[product.data.status]}
                    </span>
                    {product.data.itemCondition && (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {product.data.itemCondition}
                      </span>
                    )}
                  </div>
                  {product.data.viewCount != null && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 tabular-nums">
                      <Eye size={14} />
                      {product.data.viewCount} lượt xem
                    </span>
                  )}
                </div>

                <div>
                  <h1 className="text-2xl font-bold leading-snug text-slate-900">
                    {product.data.title}
                  </h1>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-rose-600 tabular-nums">
                    {money(product.data.price)}
                  </p>
                </div>

                {product.data.isExchange && (
                  <div className="flex gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50 p-4 text-sm text-emerald-900">
                    <RefreshCw size={20} className="mt-0.5 shrink-0 text-emerald-600" />
                    <div>
                      <strong className="font-semibold">Nhận trao đổi đồ (Barter)</strong>
                      <p className="mt-1 text-emerald-800">
                        Mong muốn: {product.data.exchangeTarget || "Món đồ phù hợp"}
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2 text-sm text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin size={16} className="shrink-0 text-blue-600" />
                    <span>
                      {product.data.campusLocation ||
                        "Thống nhất địa điểm với người bán"}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    Đăng lúc {dateTime(product.data.createdAt)}
                  </p>
                </div>

                {/* Seller Info Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/users/${product.data.sellerId}`}
                      className="flex min-w-0 items-center gap-3 group"
                    >
                      {product.data.sellerAvatarUrl ? (
                        <Image
                          src={imageUrl(product.data.sellerAvatarUrl)}
                          alt={product.data.sellerName}
                          width={44}
                          height={44}
                          unoptimized
                          className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                          {getInitials(product.data.sellerName, "SV")}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-semibold text-slate-900 group-hover:text-blue-600">
                            {product.data.sellerName}
                          </span>
                          {product.data.sellerVerified && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                              <UserCheck size={11} />
                              Đã xác thực
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-medium text-amber-600 tabular-nums">
                            <Star size={13} className="fill-amber-400 text-amber-400" />
                            {product.data.sellerTrustScore == null
                              ? "Chưa có đánh giá"
                              : `${product.data.sellerTrustScore}/5 uy tín`}
                          </span>
                        </div>
                      </div>
                    </Link>

                    <Link
                      href={`/users/${product.data.sellerId}`}
                      className="shrink-0 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Hồ sơ →
                    </Link>
                  </div>
                </div>

                {deleteError && <Notice>{deleteError}</Notice>}
                {reportSent && (
                  <Notice success>
                    Đã gửi báo cáo tin đăng. Bạn có thể theo dõi kết quả ở trang{" "}
                    <Link href="/reports" className="font-semibold underline">
                      Báo cáo
                    </Link>
                    .
                  </Notice>
                )}

                {user?.id === product.data.sellerId ? (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <Link href="/deals" className="btn-primary w-full">
                      Quản lý đề nghị nhận được
                    </Link>
                    {product.data.status === "AVAILABLE" && (
                      <div className="flex gap-3">
                        <Link
                          href={`/post?edit=${product.data.id}`}
                          className="btn-secondary flex-1"
                        >
                          <Pencil size={15} />
                          Chỉnh sửa tin
                        </Link>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmDeleteOpen(true)}
                          className="btn-danger flex-1"
                        >
                          <Trash2 size={15} />
                          Xóa tin
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5 border-t border-slate-100 pt-4">
                    {product.data.status !== "AVAILABLE" ? (
                      <Notice success>
                        Món đồ {productLabels[product.data.status].toLowerCase()}.
                        Bạn không thể gửi đề nghị mới.
                      </Notice>
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        {product.data.isExchange && (
                          <button
                            type="button"
                            onClick={() => propose("BARTER")}
                            className="btn-primary flex-1"
                          >
                            <RefreshCw size={16} />
                            Đề nghị đổi đồ
                          </button>
                        )}
                        {product.data.price != null && (
                          <button
                            type="button"
                            onClick={() => propose("PURCHASE")}
                            className={
                              product.data.isExchange
                                ? "btn-secondary flex-1"
                                : "btn-primary flex-1"
                            }
                          >
                            Đề nghị mua
                          </button>
                        )}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleMessageSeller}
                        className="btn-secondary flex-1"
                      >
                        <MessageCircle size={16} />
                        Nhắn tin với người bán
                      </button>
                      <button
                        type="button"
                        onClick={handleReportSeller}
                        className="btn-secondary text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        title="Báo cáo tin đăng hoặc người bán"
                      >
                        <Flag size={15} />
                        Báo cáo
                      </button>
                    </div>
                  </div>
                )}

                <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                  <ShieldCheck size={16} className="mt-0.5 shrink-0 text-blue-600" />
                  Hẹn gặp trực tiếp tại nơi công cộng (sảnh KTX, thư viện). Kiểm tra món đồ trước khi hai bên xác nhận giao nhận.
                </p>
              </div>
            </div>

            <section className="panel mt-6">
              <h2 className="mb-3 text-base font-bold text-slate-900">Mô tả chi tiết món đồ</h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {product.data.description || "Người đăng chưa bổ sung mô tả."}
              </p>
            </section>

            {mode && (
              <BarterModal
                product={product.data}
                type={mode}
                onClose={() => setMode(null)}
              />
            )}

            {reportOpen && (
              <ReportModal
                userId={product.data.sellerId}
                name={product.data.sellerName}
                onClose={() => setReportOpen(false)}
                onSaved={() => setReportSent(true)}
              />
            )}

            {confirmDeleteOpen && (
              <Modal
                title="Xác nhận xóa tin đăng"
                onClose={() => !deleting && setConfirmDeleteOpen(false)}
              >
                <p className="text-sm leading-relaxed text-slate-600">
                  Bạn có chắc chắn muốn xóa tin{" "}
                  <strong className="text-slate-900">&ldquo;{product.data.title}&rdquo;</strong>?
                  Nếu tin từng có lịch sử giao dịch cũ, hệ thống sẽ tự động ẩn tin để bảo toàn lịch sử.
                </p>
                {deleteError && (
                  <div className="mt-3">
                    <Notice>{deleteError}</Notice>
                  </div>
                )}
                <div className="mt-5 flex justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDeleteOpen(false)}
                    className="btn-secondary"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void confirmDelete()}
                    className="btn-danger"
                  >
                    {deleting ? "Đang xóa…" : "Xác nhận xóa"}
                  </button>
                </div>
              </Modal>
            )}
          </>
        )
      )}
    </main>
  );
}
