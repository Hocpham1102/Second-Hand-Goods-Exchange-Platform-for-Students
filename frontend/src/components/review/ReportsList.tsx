"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  ImageIcon,
  RefreshCw,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Empty, Modal, Notice, Pagination } from "@/components/ui";
import { errorMessage, imageUrl, reportApi } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import {
  dateTime,
  reasonLabels,
  reportBadgeStyles,
  reportLabels,
  type Page,
  type Report,
} from "@/lib/types";

interface LightboxState {
  reportId: number;
  images: string[];
  index: number;
}

export function ReportsList({ admin = false }: { admin?: boolean }) {
  const { user } = useAuth();
  const allowed = !admin || user?.role === "ROLE_ADMIN";
  const [status, setStatus] = useState(admin ? "OPEN" : "");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Report | null>(null);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const query = new URLSearchParams({ page: String(page) });
  if (admin && status) query.set("status", status);
  const reports = useApi<Page<Report>>(
    allowed ? `/reports${admin ? "/admin" : ""}?${query}` : null,
  );

  if (!allowed)
    return <Notice>Bạn cần tài khoản quản trị viên để xử lý báo cáo.</Notice>;

  const adminFilterTabs = [
    { key: "OPEN", label: reportLabels.OPEN },
    { key: "CONFIRMED", label: reportLabels.CONFIRMED },
    { key: "DISMISSED", label: reportLabels.DISMISSED },
    { key: "", label: "Tất cả báo cáo" },
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {admin ? (
          <div className="flex flex-wrap gap-1.5">
            {adminFilterTabs.map((tab) => {
              const active = status === tab.key;
              return (
                <button
                  key={tab.key || "all"}
                  type="button"
                  onClick={() => {
                    setStatus(tab.key);
                    setPage(0);
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-purple-600 bg-purple-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500 tabular-nums">
            {reports.data
              ? `${reports.data.totalElements} báo cáo đã gửi`
              : "Đang tải…"}
          </p>
        )}

        <button type="button" onClick={reports.reload} className="btn-secondary text-xs">
          <RefreshCw size={14} />
          Làm mới
        </button>
      </div>

      {reports.loading ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Đang tải báo cáo…
        </p>
      ) : reports.error ? (
        <Notice>
          {reports.error}
          <button type="button" onClick={reports.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : !reports.data?.content.length ? (
        <Empty
          title={
            admin
              ? "Không có báo cáo trong bộ lọc này"
              : "Bạn chưa gửi báo cáo nào"
          }
          icon={
            admin ? (
              <ShieldCheck className="mx-auto mb-3 text-emerald-500" size={38} />
            ) : (
              <Flag className="mx-auto mb-3 text-slate-400" size={38} />
            )
          }
        >
          {admin
            ? "Hiện chưa có phản ánh nào phù hợp trạng thái đang chọn."
            : "Bạn có thể báo cáo tài khoản từ trang sản phẩm, hồ sơ tín nhiệm hoặc chi tiết giao dịch."}
        </Empty>
      ) : (
        <div className="space-y-4">
          {reports.data.content.map((report) => {
            const evidenceImages = (report.evidenceUrls ?? []).filter(Boolean);
            const hasExternalLink =
              !!report.evidenceUrl && /^https?:\/\//i.test(report.evidenceUrl);

            return (
              <article key={report.id} className="panel space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900">
                    Báo cáo #{report.id} · {reasonLabels[report.reason] || report.reason}
                  </h2>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${reportBadgeStyles[report.status]}`}
                  >
                    {reportLabels[report.status]}
                  </span>
                </div>

                <p className="text-sm text-slate-600">
                  {admin && (
                    <>
                      Người gửi:{" "}
                      <Link
                        href={`/users/${report.reporterId}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {report.reporterName}
                      </Link>{" "}
                      ·{" "}
                    </>
                  )}
                  Tài khoản bị báo cáo:{" "}
                  <Link
                    href={`/users/${report.reportedUserId}`}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    {report.reportedUserName}
                  </Link>
                </p>

                <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                  {report.description}
                </p>

                {report.transactionId && (
                  <p className="text-sm text-slate-500">
                    Liên quan giao dịch #{report.transactionId}
                    {!admin && (
                      <Link
                        href={`/deals/${report.transactionId}`}
                        className="ml-2 font-medium text-blue-600 hover:underline"
                      >
                        Xem giao dịch
                      </Link>
                    )}
                  </p>
                )}

                {evidenceImages.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <ImageIcon size={14} className="text-blue-600" />
                      <span className="tabular-nums">
                        Ảnh bằng chứng ({evidenceImages.length})
                      </span>
                      <span className="font-normal text-slate-400">
                        · Nhấn vào ảnh để phóng to
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                      {evidenceImages.map((url, idx) => (
                        <button
                          key={`${report.id}-ev-${idx}-${url}`}
                          type="button"
                          onClick={() =>
                            setLightbox({
                              reportId: report.id,
                              images: evidenceImages,
                              index: idx,
                            })
                          }
                          aria-label={`Phóng to ảnh bằng chứng ${idx + 1} của báo cáo #${report.id}`}
                          className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left transition hover:border-blue-400 hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imageUrl(url)}
                            alt={`Bằng chứng ${idx + 1} của báo cáo #${report.id}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                          />
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/0 transition group-hover:bg-slate-950/35">
                            <span className="flex h-8 w-8 scale-90 items-center justify-center rounded-full bg-white/95 text-slate-800 opacity-0 shadow-sm transition group-hover:scale-100 group-hover:opacity-100">
                              <ZoomIn size={16} />
                            </span>
                          </span>
                          <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                            {idx + 1}/{evidenceImages.length}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hasExternalLink && report.evidenceUrl && (
                  <div>
                    <a
                      href={report.evidenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 underline hover:text-blue-700"
                    >
                      <ExternalLink size={14} />
                      Mở liên kết bằng chứng
                    </a>
                  </div>
                )}

                {report.resolutionNote && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
                    <p className="font-semibold text-emerald-800">
                      Kết luận quản trị viên
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-700">
                      {report.resolutionNote}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-400">
                  <p>
                    Gửi lúc {dateTime(report.createdAt)}
                    {report.resolvedAt &&
                      ` · Xử lý ${dateTime(report.resolvedAt)}`}
                  </p>
                  {admin && report.status === "OPEN" && (
                    <button
                      type="button"
                      onClick={() => setSelected(report)}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Xử lý báo cáo
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {reports.data && (
        <Pagination
          page={page}
          pages={reports.data.totalPages}
          onChange={setPage}
        />
      )}

      {selected && (
        <ResolveModal
          report={selected}
          onClose={() => setSelected(null)}
          onSaved={reports.reload}
        />
      )}

      {lightbox && (
        <EvidenceLightbox
          state={lightbox}
          onClose={() => setLightbox(null)}
          onChangeIndex={(index) =>
            setLightbox((prev) => (prev ? { ...prev, index } : null))
          }
        />
      )}
    </>
  );
}

function EvidenceLightbox({
  state,
  onClose,
  onChangeIndex,
}: {
  state: LightboxState;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);

  const total = state.images.length;
  const safeIndex = Math.max(0, Math.min(state.index, total - 1));
  const currentUrl = state.images[safeIndex];

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft" && total > 1) {
        event.preventDefault();
        setZoomed(false);
        onChangeIndex((safeIndex - 1 + total) % total);
      } else if (event.key === "ArrowRight" && total > 1) {
        event.preventDefault();
        setZoomed(false);
        onChangeIndex((safeIndex + 1) % total);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onChangeIndex, safeIndex, total]);

  const goPrev = () => {
    if (total <= 1) return;
    setZoomed(false);
    onChangeIndex((safeIndex - 1 + total) % total);
  };

  const goNext = () => {
    if (total <= 1) return;
    setZoomed(false);
    onChangeIndex((safeIndex + 1) % total);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-label={`Xem ảnh bằng chứng báo cáo #${state.reportId}`}
      className="fixed inset-0 z-[80] m-0 flex h-dvh w-screen max-h-none max-w-none flex-col border-0 bg-slate-950/95 p-0 text-white backdrop:bg-slate-950/90"
    >
      {/* Top toolbar */}
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-950/80 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-white">
            Bằng chứng báo cáo #{state.reportId}
          </span>
          <span
            data-testid="lightbox-counter"
            className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-slate-100 tabular-nums"
          >
            {safeIndex + 1} / {total}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? "Thu gọn vừa màn hình" : "Phóng to chi tiết"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            {zoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
            <span className="hidden sm:inline">
              {zoomed ? "Vừa màn hình" : "Phóng to"}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng xem ảnh"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-rose-600/80"
          >
            <X size={18} />
          </button>
        </div>
      </header>

      {/* Main image viewport */}
      <div
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        className={`relative flex min-h-0 flex-1 p-4 sm:p-8 ${
          zoomed ? "overflow-auto" : "items-center justify-center overflow-hidden"
        }`}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Ảnh trước"
            className="fixed left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-white shadow-lg transition hover:bg-slate-800 sm:left-6"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl(currentUrl)}
          alt={`Bằng chứng ${safeIndex + 1} / ${total} của báo cáo #${state.reportId}`}
          onClick={() => setZoomed((z) => !z)}
          className={
            zoomed
              ? "m-auto max-w-none cursor-zoom-out rounded-lg shadow-2xl"
              : "max-h-full max-w-full cursor-zoom-in rounded-lg object-contain shadow-2xl"
          }
          style={zoomed ? { minWidth: "min(1400px, 160vw)" } : undefined}
        />

        {total > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Ảnh tiếp theo"
            className="fixed right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-white shadow-lg transition hover:bg-slate-800 sm:right-6"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {/* Bottom thumbnail strip when multiple images */}
      {total > 1 && (
        <footer className="flex shrink-0 items-center justify-center gap-2 overflow-x-auto border-t border-white/10 bg-slate-950/90 px-4 py-3">
          {state.images.map((url, idx) => (
            <button
              key={`lb-thumb-${idx}-${url}`}
              type="button"
              onClick={() => {
                setZoomed(false);
                onChangeIndex(idx);
              }}
              aria-label={`Chọn ảnh ${idx + 1}`}
              className={`relative h-14 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                idx === safeIndex
                  ? "border-blue-400 ring-2 ring-blue-400/40"
                  : "border-white/20 opacity-60 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(url)}
                alt={`Ảnh thu nhỏ ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </footer>
      )}
    </dialog>
  );
}

function ResolveModal({
  report,
  onClose,
  onSaved,
}: {
  report: Report;
  onClose: () => void;
  onSaved: () => void;
}) {
  const uid = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await reportApi.resolve(report.id, {
        status: String(form.get("status") || ""),
        resolutionNote: String(form.get("resolutionNote") || ""),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={`Xử lý báo cáo #${report.id}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice>{error}</Notice>}
        <p className="text-sm text-slate-500">
          Kiểm tra sự việc và bằng chứng trước khi kết luận. Kết quả sẽ hiển thị
          cho người gửi.
        </p>
        <div>
          <label htmlFor={`${uid}-status`} className="field-label">
            Kết quả
          </label>
          <select id={`${uid}-status`} name="status" required defaultValue="" className="field">
            <option value="" disabled>
              Chọn kết quả xử lý
            </option>
            <option value="CONFIRMED">Xác minh có vi phạm</option>
            <option value="DISMISSED">Bác bỏ / không đủ bằng chứng</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-note`} className="field-label">
            Kết luận
          </label>
          <textarea
            id={`${uid}-note`}
            name="resolutionNote"
            required
            maxLength={1000}
            rows={4}
            placeholder="Ghi rõ lý do xác minh hoặc bác bỏ…"
            className="field"
          />
        </div>
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Đang lưu…" : "Lưu kết luận"}
        </button>
      </form>
    </Modal>
  );
}
