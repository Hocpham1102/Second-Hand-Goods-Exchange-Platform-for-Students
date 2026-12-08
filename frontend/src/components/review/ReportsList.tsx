"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { Flag, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Empty, Modal, Notice, Pagination } from "@/components/ui";
import { api, errorMessage, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import {
  dateTime,
  reasonLabels,
  reportBadgeStyles,
  reportLabels,
  type Page,
  type Report,
} from "@/lib/types";

export function ReportsList({ admin = false }: { admin?: boolean }) {
  const { user } = useAuth();
  const allowed = !admin || user?.role === "ROLE_ADMIN";
  const [status, setStatus] = useState(admin ? "OPEN" : "");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Report | null>(null);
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
          {reports.data.content.map((report) => (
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
              {report.evidenceUrl &&
                /^https?:\/\//i.test(report.evidenceUrl) && (
                  <a
                    href={report.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-sm font-medium text-blue-600 underline"
                  >
                    Mở liên kết bằng chứng
                  </a>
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
          ))}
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
    </>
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
      await api(`/reports/${report.id}/resolve`, {
        method: "POST",
        body: json(Object.fromEntries(form.entries())),
      });
      onSaved();
      onClose();
    } catch (error) {
      setError(errorMessage(error));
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
