"use client";
import { useId, useState } from "react";
import { Star } from "lucide-react";
import { api, errorMessage, json } from "@/lib/api";
import { Modal, Notice } from "@/components/ui";

export function ReviewModal({
  dealId,
  name,
  onClose,
  onSaved,
}: {
  dealId: number;
  name: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const uid = useId();
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api(`/deals/${dealId}/reviews`, {
        method: "POST",
        body: json({ rating, comment: form.get("comment") }),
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
    <Modal title={`Đánh giá ${name}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={submit}>
        {error && <Notice>{error}</Notice>}
        <p className="text-sm text-slate-500">
          Nhận xét dựa trên giao dịch đã hoàn tất. Mỗi bên được đánh giá một
          lần.
        </p>
        <fieldset>
          <legend className="field-label mb-2">Mức độ hài lòng</legend>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="relative cursor-pointer">
                <input
                  className="peer sr-only"
                  type="radio"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  aria-label={`${value} sao`}
                />
                <Star
                  size={36}
                  className={`rounded p-1 peer-focus-visible:outline peer-focus-visible:outline-blue-600 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`}
                />
              </label>
            ))}
          </div>
          <p className="mt-1 text-sm text-amber-700">{rating} / 5 sao</p>
        </fieldset>
        <div>
          <label htmlFor={`${uid}-comment`} className="field-label">
            Nhận xét
          </label>
          <textarea
            id={`${uid}-comment`}
            name="comment"
            required
            maxLength={1000}
            rows={4}
            className="field"
            placeholder="Đúng hẹn, món đồ đúng mô tả, thái độ trao đổi…"
          />
        </div>
        <button disabled={busy} className="btn-primary w-full">
          {busy ? "Đang gửi…" : "Gửi đánh giá"}
        </button>
      </form>
    </Modal>
  );
}
