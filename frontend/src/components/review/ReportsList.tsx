"use client";
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { Empty, Modal, Notice, Pagination } from "@/components/ui";
import { api, errorMessage, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import {
  dateTime,
  reasonLabels,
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
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        {admin && (
          <label className="field-label max-w-xs">
            Trạng thái
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(0);
              }}
              className="field"
            >
              <option value="">Tất cả báo cáo</option>
              {Object.entries(reportLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <button onClick={reports.reload} className="btn-secondary">
          Làm mới
        </button>
      </div>
      {reports.loading ? (
        <p role="status">Đang tải báo cáo…</p>
      ) : reports.error ? (
        <Notice>
          {reports.error}
          <button onClick={reports.reload} className="ml-2 underline">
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
        >
          Có thể báo cáo tài khoản từ hồ sơ tín nhiệm hoặc chi tiết giao dịch.
        </Empty>
      ) : (
        <div className="space-y-4">
          {reports.data.content.map((report) => (
            <article key={report.id} className="panel space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <h2 className="font-bold">
                  Báo cáo #{report.id} · {reasonLabels[report.reason]}
                </h2>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${report.status === "OPEN" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}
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
                      className="text-blue-600"
                    >
                      {report.reporterName}
                    </Link>{" "}
                    ·{" "}
                  </>
                )}
                Tài khoản bị báo cáo:{" "}
                <Link
                  href={`/users/${report.reportedUserId}`}
                  className="font-medium text-blue-600"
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
                      className="ml-2 text-blue-600"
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
                    className="inline-block text-sm text-blue-600 underline"
                  >
                    Mở bằng chứng
                  </a>
                )}
              {report.resolutionNote && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm">
                  <p className="font-semibold text-emerald-800">
                    Kết luận quản trị viên
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-600">
                    {report.resolutionNote}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                <p>
                  Gửi lúc {dateTime(report.createdAt)}
                  {report.resolvedAt &&
                    ` · Xử lý ${dateTime(report.resolvedAt)}`}
                </p>
                {admin && report.status === "OPEN" && (
                  <button
                    onClick={() => setSelected(report)}
                    className="btn-primary"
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
        <label className="field-label">
          Kết quả
          <select name="status" required defaultValue="" className="field">
            <option value="" disabled>
              Chọn kết quả xử lý
            </option>
            <option value="CONFIRMED">Xác minh có vi phạm</option>
            <option value="DISMISSED">Bác bỏ / không đủ bằng chứng</option>
          </select>
        </label>
        <label className="field-label">
          Kết luận
          <textarea
            name="resolutionNote"
            required
            maxLength={1000}
            rows={4}
            className="field"
          />
        </label>
        <button disabled={busy} className="btn-primary w-full">
          {busy ? "Đang lưu…" : "Lưu kết luận"}
        </button>
      </form>
    </Modal>
  );
}
