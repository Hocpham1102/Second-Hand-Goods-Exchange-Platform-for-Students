"use client";
import Link from "next/link";
import { useId, useState } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  Flag,
  MapPin,
  Star,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, errorMessage, json } from "@/lib/api";
import {
  dateTime,
  dealLabels,
  futureInput,
  money,
  type Deal,
} from "@/lib/types";
import { Modal, Notice } from "@/components/ui";
import { ReviewModal } from "@/components/review/ReviewModal";
import { ReportModal } from "@/components/review/ReportModal";

type Action = "accept" | "reject" | "cancel" | "confirm" | "meeting";
export function DealCard({
  deal,
  onChanged,
  detailed = false,
}: {
  deal: Deal;
  onChanged: () => void;
  detailed?: boolean;
}) {
  const { user, refresh } = useAuth();
  const [action, setAction] = useState<Action | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [message, setMessage] = useState("");
  const owner = deal.owner.id === user?.id;
  const partner = owner ? deal.requester : deal.owner;
  const confirmed = owner ? deal.ownerConfirmedAt : deal.requesterConfirmedAt;
  const hasConfirmation = !!(
    deal.ownerConfirmedAt || deal.requesterConfirmedAt
  );
  const reviewed = deal.reviews.some(
    (review) => review.reviewerId === user?.id,
  );
  const badge =
    deal.status === "COMPLETED"
      ? "bg-emerald-50 text-emerald-700"
      : deal.status === "RESERVED"
        ? "bg-blue-50 text-blue-700"
        : deal.status === "PENDING"
          ? "bg-amber-50 text-amber-700"
          : "bg-slate-100 text-slate-600";
  function changed() {
    setAction(null);
    setMessage("");
    onChanged();
  }
  return (
    <article className="panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold text-slate-900">Giao dịch #{deal.id}</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-500">
            {deal.type === "BARTER" ? "Đổi đồ" : "Mua bán"}
          </span>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${badge}`}
        >
          {dealLabels[deal.status]}
        </span>
      </div>
      <div
        className={`grid items-center gap-3 ${deal.offeredProduct ? "sm:grid-cols-[1fr_auto_1fr]" : ""}`}
      >
        <Link
          href={`/products/${deal.product.id}`}
          className="rounded-xl border border-slate-100 bg-slate-50 p-4 font-semibold text-slate-900 hover:text-blue-600"
        >
          <span className="mb-1 block text-xs font-normal text-slate-500">
            Món đồ của {deal.owner.fullName}
          </span>
          {deal.product.title}
        </Link>
        {deal.offeredProduct && (
          <>
            <ArrowLeftRight className="mx-auto text-emerald-600" size={22} />
            <Link
              href={`/products/${deal.offeredProduct.id}`}
              className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 font-semibold text-emerald-900 hover:text-emerald-600"
            >
              <span className="mb-1 block text-xs font-normal text-emerald-700">
                Đổi bằng món đồ của {deal.requester.fullName}
              </span>
              {deal.offeredProduct.title}
            </Link>
          </>
        )}
      </div>
      <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
        <p>
          <span className="text-slate-400">
            {owner ? "Đề nghị nhận từ" : "Đề nghị gửi đến"}{" "}
          </span>
          <Link
            href={`/users/${partner.id}`}
            className="font-semibold text-blue-600"
          >
            {partner.fullName}
          </Link>{" "}
          · {partner.studentCode}
        </p>
        {deal.type === "PURCHASE" && (
          <p>
            Giá đã ghi nhận:{" "}
            <strong className="text-rose-600">{money(deal.agreedPrice)}</strong>
          </p>
        )}
        <p className="flex items-start gap-2">
          <MapPin size={17} className="shrink-0 text-blue-500" />
          {deal.meetingPlace}
        </p>
        <p className="flex items-start gap-2">
          <CalendarDays size={17} className="shrink-0 text-blue-500" />
          {dateTime(deal.meetingTime)}
        </p>
      </div>
      {deal.message && (
        <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Lời nhắn: {deal.message}
        </p>
      )}
      {deal.closingReason && (
        <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
          Lý do đóng: {deal.closingReason}
        </p>
      )}
      {(deal.status === "RESERVED" || deal.status === "COMPLETED") && (
        <div className="grid gap-2 rounded-xl border border-slate-100 p-3 text-sm sm:grid-cols-2">
          {[
            { key: "requester", name: deal.requester.fullName, at: deal.requesterConfirmedAt },
            { key: "owner", name: deal.owner.fullName, at: deal.ownerConfirmedAt },
          ].map(({ key, name, at }) => (
            <p
              key={key}
              className={`flex items-center gap-2 ${at ? "text-emerald-700" : "text-slate-500"}`}
            >
              <CheckCircle2 size={17} />
              {name}: {at ? "đã xác nhận giao nhận" : "chưa xác nhận"}
            </p>
          ))}
        </div>
      )}
      {message && <Notice success>{message}</Notice>}
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {!detailed && (
          <Link href={`/deals/${deal.id}`} className="btn-secondary">
            Xem chi tiết
          </Link>
        )}
        {deal.status === "PENDING" && owner && (
          <>
            <button className="btn-primary" onClick={() => setAction("accept")}>
              Chấp nhận & giữ chỗ
            </button>
            <button className="btn-danger" onClick={() => setAction("reject")}>
              Từ chối
            </button>
          </>
        )}
        {((deal.status === "PENDING" && !owner) ||
          (deal.status === "RESERVED" && !hasConfirmation)) && (
          <>
            <button
              className="btn-secondary"
              onClick={() => setAction("meeting")}
            >
              Đổi lịch hẹn
            </button>
            <button className="btn-danger" onClick={() => setAction("cancel")}>
              Hủy giao dịch
            </button>
          </>
        )}
        {deal.status === "RESERVED" && (
          <button
            className="btn-primary"
            disabled={!!confirmed}
            onClick={() => setAction("confirm")}
          >
            {confirmed ? "Đã xác nhận · chờ đối tác" : "Xác nhận đã giao nhận"}
          </button>
        )}
        {deal.status === "COMPLETED" && (
          <button
            className="btn-secondary"
            disabled={reviewed}
            onClick={() => setReviewOpen(true)}
          >
            <Star size={16} />
            {reviewed ? "Đã đánh giá" : "Đánh giá đối tác"}
          </button>
        )}
        <button className="btn-secondary" onClick={() => setReportOpen(true)}>
          <Flag size={15} />
          Báo cáo vấn đề
        </button>
      </div>
      {detailed && (
        <>
          <div className="grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:grid-cols-3">
            <p>
              Gửi đề nghị
              <br />
              <strong className="mt-1 block text-slate-700">
                {dateTime(deal.createdAt)}
              </strong>
            </p>
            <p>
              Chấp nhận
              <br />
              <strong className="mt-1 block text-slate-700">
                {deal.acceptedAt ? dateTime(deal.acceptedAt) : "Chưa chấp nhận"}
              </strong>
            </p>
            <p>
              Hoàn tất
              <br />
              <strong className="mt-1 block text-slate-700">
                {deal.completedAt
                  ? dateTime(deal.completedAt)
                  : "Chưa hoàn tất"}
              </strong>
            </p>
          </div>
          {deal.reviews.length > 0 && (
            <section className="space-y-3 border-t border-slate-100 pt-4">
              <h2 className="font-bold">Đánh giá sau giao dịch</h2>
              {deal.reviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-xl bg-amber-50/60 p-3 text-sm"
                >
                  <p className="font-semibold">
                    {review.reviewerName}{" "}
                    <span className="ml-2 text-amber-600">
                      {review.rating}/5 ★
                    </span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-600">
                    {review.comment}
                  </p>
                </div>
              ))}
            </section>
          )}
        </>
      )}
      {action && (
        <ActionModal
          action={action}
          deal={deal}
          onClose={() => setAction(null)}
          onSaved={changed}
        />
      )}
      {reviewOpen && (
        <ReviewModal
          dealId={deal.id}
          name={partner.fullName}
          onClose={() => setReviewOpen(false)}
          onSaved={() => {
            onChanged();
            void refresh();
          }}
        />
      )}
      {reportOpen && (
        <ReportModal
          userId={partner.id}
          name={partner.fullName}
          dealId={deal.id}
          onClose={() => setReportOpen(false)}
          onSaved={() =>
            setMessage("Đã gửi báo cáo. Theo dõi kết quả ở trang Báo cáo.")
          }
        />
      )}
    </article>
  );
}

function normalizeMeetingTime(raw: FormDataEntryValue | null) {
  const value = String(raw || "").trim();
  return value.length === 16 ? `${value}:00` : value;
}

function ActionModal({
  action,
  deal,
  onClose,
  onSaved,
}: {
  action: Action;
  deal: Deal;
  onClose: () => void;
  onSaved: () => void;
}) {
  const uid = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const titles: Record<Action, string> = {
    accept: "Chấp nhận đề nghị",
    reject: "Từ chối đề nghị",
    cancel: "Hủy giao dịch",
    confirm: "Xác nhận đã giao nhận",
    meeting: "Cập nhật lịch hẹn",
  };
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const body =
      action === "meeting"
        ? {
            meetingPlace: form.get("meetingPlace"),
            meetingTime: normalizeMeetingTime(form.get("meetingTime")),
          }
        : action === "cancel" || action === "reject"
          ? { reason: form.get("reason") }
          : undefined;
    try {
      await api(`/deals/${deal.id}/${action}`, {
        method: action === "meeting" ? "PATCH" : "POST",
        body: body ? json(body) : undefined,
      });
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={titles[action]} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice>{error}</Notice>}
        {action === "accept" && (
          <>
            <p className="text-sm text-slate-600">
              Chấp nhận sẽ giữ chỗ{" "}
              {deal.type === "BARTER" ? "cả hai món đồ" : "món đồ"} và từ chối
              các đề nghị khác đang sử dụng cùng món đồ.
            </p>
            <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
              {deal.meetingPlace}
              <br />
              {dateTime(deal.meetingTime)}
            </div>
          </>
        )}
        {action === "confirm" && (
          <>
            <p className="text-sm leading-relaxed text-slate-600">
              Chỉ xác nhận khi bạn đã trực tiếp giao và nhận đúng món đồ
              {deal.type === "PURCHASE"
                ? ", đồng thời hoàn tất thanh toán"
                : ""}
              . Giao dịch hoàn tất khi cả hai bên cùng xác nhận.
            </p>
            <label htmlFor={`${uid}-confirm-check`} className="flex items-start gap-2 text-sm cursor-pointer">
              <input
                id={`${uid}-confirm-check`}
                name="confirmCheck"
                type="checkbox"
                required
                className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                Tôi đã giao nhận và đồng ý xác nhận. Sau bước này không thể hủy
                hoặc đổi lịch.
              </span>
            </label>
          </>
        )}
        {(action === "cancel" || action === "reject") && (
          <div>
            <label htmlFor={`${uid}-reason`} className="field-label">
              Lý do
            </label>
            <textarea
              id={`${uid}-reason`}
              name="reason"
              required
              maxLength={500}
              rows={3}
              className="field"
            />
            {action === "cancel" && (
              <span className="mt-2 block text-xs font-normal text-slate-500">
                Món đồ đang giữ chỗ sẽ được mở lại cho giao dịch khác.
              </span>
            )}
          </div>
        )}
        {action === "meeting" && (
          <>
            <div>
              <label htmlFor={`${uid}-meetingPlace`} className="field-label">
                Địa điểm gặp
              </label>
              <input
                id={`${uid}-meetingPlace`}
                name="meetingPlace"
                required
                maxLength={300}
                defaultValue={deal.meetingPlace}
                className="field"
              />
            </div>
            <div>
              <label htmlFor={`${uid}-meetingTime`} className="field-label">
                Thời gian hẹn
              </label>
              <input
                id={`${uid}-meetingTime`}
                name="meetingTime"
                type="datetime-local"
                required
                defaultValue={
                  new Date(deal.meetingTime) > new Date()
                    ? deal.meetingTime.slice(0, 16)
                    : futureInput()
                }
                className="field"
              />
            </div>
            <p className="text-xs text-slate-500">
              Hãy thống nhất với đối tác trước khi đổi lịch.
            </p>
          </>
        )}
        <button
          disabled={busy}
          className={`w-full ${action === "cancel" || action === "reject" ? "btn-danger" : "btn-primary"}`}
        >
          {busy ? "Đang xử lý…" : titles[action]}
        </button>
      </form>
    </Modal>
  );
}
