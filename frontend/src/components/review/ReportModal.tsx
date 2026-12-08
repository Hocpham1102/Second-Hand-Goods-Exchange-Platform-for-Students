"use client";
import { useId, useState } from "react";
import { api, errorMessage, json } from "@/lib/api";
import { reasonLabels } from "@/lib/types";
import { Modal, Notice } from "@/components/ui";

export function ReportModal({
  userId,
  name,
  dealId,
  onClose,
  onSaved,
}: {
  userId: number;
  name: string;
  dealId?: number;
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
      await api("/reports", {
        method: "POST",
        body: json({
          ...Object.fromEntries(form.entries()),
          reportedUserId: userId,
          transactionId: dealId ?? null,
        }),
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
    <Modal title={`Báo cáo ${name}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        {error && <Notice>{error}</Notice>}
        <p className="text-sm text-slate-500">
          {dealId ? `Liên quan giao dịch #${dealId}. ` : ""}Quản trị viên sẽ xem
          xét thông tin và bằng chứng của bạn.
        </p>
        <div>
          <label htmlFor={`${uid}-reason`} className="field-label">
            Lý do
          </label>
          <select id={`${uid}-reason`} name="reason" className="field">
            {Object.entries(reasonLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-description`} className="field-label">
            Mô tả sự việc
          </label>
          <textarea
            id={`${uid}-description`}
            name="description"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            className="field"
            placeholder="Nêu thời điểm, sự việc và thông tin liên quan (ít nhất 10 ký tự)…"
          />
        </div>
        <div>
          <label htmlFor={`${uid}-evidenceUrl`} className="field-label">
            Liên kết bằng chứng (không bắt buộc)
          </label>
          <input
            id={`${uid}-evidenceUrl`}
            name="evidenceUrl"
            type="url"
            pattern="https?://.*"
            maxLength={1000}
            className="field"
            placeholder="https://…"
          />
        </div>
        <p className="text-xs text-slate-500">
          Báo cáo chưa xác minh không làm thay đổi điểm tín nhiệm. Bạn có thể
          theo dõi kết quả ở trang Báo cáo.
        </p>
        <button disabled={busy} className="btn-danger w-full">
          {busy ? "Đang gửi…" : "Gửi báo cáo"}
        </button>
      </form>
    </Modal>
  );
}
