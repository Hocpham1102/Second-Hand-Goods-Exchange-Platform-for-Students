"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, Link2, Upload, X } from "lucide-react";
import { errorMessage, reportApi, uploadImage } from "@/lib/api";
import { reasonLabels } from "@/lib/types";
import { Modal, Notice } from "@/components/ui";

const MAX_EVIDENCE_IMAGES = 5;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|gif)$/i;

interface EvidenceFileItem {
  id: string;
  file: File;
  previewUrl: string;
  uploadedUrl?: string;
}

function isAllowedEvidenceImage(file: File): boolean {
  if (file.type === "image/svg+xml") return false;
  if (ALLOWED_MIME_TYPES.has(file.type)) return true;
  if (!file.type && ALLOWED_EXTENSIONS.test(file.name)) return true;
  return false;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const [reason, setReason] = useState("SCAM");
  const [description, setDescription] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceFileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [error, setError] = useState("");

  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    previewUrlsRef.current = evidenceFiles.map((item) => item.previewUrl);
  }, [evidenceFiles]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function addFiles(files: File[]) {
    const nonEmpty = files.filter((file) => file.size > 0);
    if (!nonEmpty.length) return;

    setError("");
    if (evidenceFiles.length + nonEmpty.length > MAX_EVIDENCE_IMAGES) {
      setError(`Chỉ được đính kèm tối đa ${MAX_EVIDENCE_IMAGES} ảnh bằng chứng.`);
      return;
    }

    const nextItems: EvidenceFileItem[] = [];
    for (const file of nonEmpty) {
      if (!isAllowedEvidenceImage(file)) {
        nextItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        setError("Chỉ hỗ trợ ảnh định dạng JPG, PNG, WEBP hoặc GIF.");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        nextItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        setError(`Ảnh "${file.name}" vượt quá dung lượng tối đa 10 MB.`);
        return;
      }
      nextItems.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setEvidenceFiles((prev) => [...prev, ...nextItems]);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    addFiles(selected);
  }

  function handleDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (busy || evidenceFiles.length >= MAX_EVIDENCE_IMAGES) return;
    addFiles(Array.from(event.dataTransfer.files || []));
  }

  function removeFile(id: string) {
    if (busy) return;
    setEvidenceFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedDesc = description.trim();
    if (trimmedDesc.length < 10) {
      setError("Mô tả sự việc phải có ít nhất 10 ký tự.");
      return;
    }

    const trimmedExternalUrl = evidenceUrl.trim();
    if (trimmedExternalUrl && !/^https?:\/\/\S+$/i.test(trimmedExternalUrl)) {
      setError("Liên kết bằng chứng phải bắt đầu bằng http:// hoặc https://.");
      return;
    }

    setBusy(true);
    setError("");
    setUploadStatus("");

    try {
      const uploadedUrls: string[] = [];
      const total = evidenceFiles.length;

      for (let i = 0; i < total; i += 1) {
        const item = evidenceFiles[i];
        if (item.uploadedUrl) {
          uploadedUrls.push(item.uploadedUrl);
          continue;
        }
        setUploadStatus(`Đang tải ảnh (${i + 1}/${total})…`);
        const uploaded = await uploadImage(item.file);
        uploadedUrls.push(uploaded.url);
        setEvidenceFiles((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, uploadedUrl: uploaded.url } : entry,
          ),
        );
      }

      setUploadStatus("Đang gửi báo cáo…");
      await reportApi.create({
        reportedUserId: userId,
        transactionId: dealId ?? null,
        reason,
        description: trimmedDesc,
        evidenceUrl: trimmedExternalUrl || null,
        evidenceUrls: uploadedUrls,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      setUploadStatus("");
    }
  }

  const count = evidenceFiles.length;

  return (
    <Modal title={`Báo cáo ${name}`} onClose={() => !busy && onClose()}>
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
          <select
            id={`${uid}-reason`}
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={busy}
            className="field"
          >
            {Object.entries(reasonLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${uid}-description`} className="field-label">
            Mô tả sự việc <span className="text-rose-500">*</span>
          </label>
          <textarea
            id={`${uid}-description`}
            name="description"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={busy}
            className="field"
            placeholder="Nêu thời điểm, sự việc và thông tin liên quan (ít nhất 10 ký tự)…"
          />
        </div>

        {/* Multi-image evidence upload */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="field-label">
              Ảnh bằng chứng{" "}
              <span className="font-normal text-slate-400">(không bắt buộc)</span>
            </span>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              {count}/{MAX_EVIDENCE_IMAGES} ảnh
            </span>
          </div>

          <label
            htmlFor={`${uid}-evidenceFiles`}
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy && count < MAX_EVIDENCE_IMAGES) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
              busy || count >= MAX_EVIDENCE_IMAGES
                ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
                : isDragging
                  ? "cursor-pointer border-blue-500 bg-blue-50/70"
                  : "cursor-pointer border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/30"
            }`}
          >
            <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600 shadow-xs">
              {count === 0 ? <ImagePlus size={20} /> : <Upload size={20} />}
            </span>
            <span className="text-sm font-semibold text-slate-700">
              {count >= MAX_EVIDENCE_IMAGES
                ? `Đã đạt tối đa ${MAX_EVIDENCE_IMAGES} ảnh bằng chứng`
                : "Chọn ảnh chụp màn hình hoặc kéo thả vào đây"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              JPG, PNG, WEBP, GIF · Tối đa 5 ảnh, mỗi ảnh tối đa 10 MB
            </span>
            <input
              id={`${uid}-evidenceFiles`}
              name="evidenceFiles"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              disabled={busy || count >= MAX_EVIDENCE_IMAGES}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {count > 0 && (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {evidenceFiles.map((item, idx) => (
                <div
                  key={item.id}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={`Bằng chứng ${idx + 1}: ${item.file.name}`}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/75 to-transparent px-1.5 pb-1 pt-3 text-[10px] font-medium text-white">
                    <span className="block truncate tabular-nums">
                      {formatFileSize(item.file.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removeFile(item.id)}
                    aria-label={`Gỡ ảnh ${item.file.name}`}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white shadow-xs transition-colors hover:bg-rose-600 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor={`${uid}-evidenceUrl`}
            className="field-label flex items-center gap-1.5"
          >
            <Link2 size={14} className="text-slate-400" />
            <span>Liên kết bằng chứng ngoài (không bắt buộc)</span>
          </label>
          <input
            id={`${uid}-evidenceUrl`}
            name="evidenceUrl"
            type="url"
            pattern="https?://.*"
            maxLength={1000}
            value={evidenceUrl}
            onChange={(e) => setEvidenceUrl(e.target.value)}
            disabled={busy}
            className="field"
            placeholder="https://…"
          />
        </div>

        <p className="text-xs text-slate-500">
          Báo cáo chưa xác minh không làm thay đổi điểm tín nhiệm. Bạn có thể
          theo dõi kết quả ở trang Báo cáo.
        </p>

        <button type="submit" disabled={busy} className="btn-danger w-full py-2.5">
          {busy ? uploadStatus || "Đang gửi…" : "Gửi báo cáo"}
        </button>
      </form>
    </Modal>
  );
}
