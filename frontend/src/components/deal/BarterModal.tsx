"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import {
  futureInput,
  money,
  type Deal,
  type DealType,
  type Product,
} from "@/lib/types";
import { Empty, Modal, Notice } from "@/components/ui";

export function BarterModal({
  product,
  type,
  onClose,
}: {
  product: Product;
  type: DealType;
  onClose: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inventory = useApi<Product[]>(
    type === "BARTER" ? "/deals/inventory" : null,
  );
  const available =
    inventory.data?.filter(
      (item) => item.status === "AVAILABLE" && item.id !== product.id,
    ) || [];
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const deal = await api<Deal>("/deals", {
        method: "POST",
        body: json({
          productId: product.id,
          type,
          offeredProductId:
            type === "BARTER" ? Number(form.get("offeredProductId")) : null,
          meetingPlace: form.get("meetingPlace"),
          meetingTime: `${form.get("meetingTime")}:00`,
          message: form.get("message"),
        }),
      });
      onClose();
      router.push(`/deals/${deal.id}`);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={type === "BARTER" ? "Đề nghị đổi đồ" : "Đề nghị mua & hẹn gặp"}
      onClose={onClose}
    >
      <div className="mb-5 rounded-xl bg-blue-50 p-3 text-sm">
        <p className="font-semibold text-blue-900">{product.title}</p>
        <p className="mt-1 text-blue-700">
          {type === "BARTER"
            ? `Mong muốn: ${product.exchangeTarget || "Trao đổi món đồ phù hợp"}`
            : `Giá thỏa thuận: ${money(product.price)}`}
        </p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice>{error}</Notice>}
        {type === "BARTER" && (
          <>
            {inventory.loading ? (
              <p role="status">Đang tải kho đồ…</p>
            ) : inventory.error ? (
              <Notice>
                {inventory.error}
                <button
                  type="button"
                  onClick={inventory.reload}
                  className="ml-2 underline"
                >
                  Thử lại
                </button>
              </Notice>
            ) : !available.length ? (
              <Empty title="Chưa có món đồ sẵn sàng trao đổi">
                <Link
                  href="/post"
                  className="mt-3 inline-block font-semibold text-blue-600"
                >
                  Đăng món đồ của bạn trước
                </Link>
              </Empty>
            ) : (
              <label className="field-label">
                Chọn món đồ trong kho của tôi
                <select
                  name="offeredProductId"
                  required
                  className="field"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Chọn một món đồ
                  </option>
                  {available.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}
        <label className="field-label">
          Địa điểm gặp tại trường / KTX
          <input
            name="meetingPlace"
            required
            maxLength={300}
            className="field"
            defaultValue={product.campusLocation || ""}
            placeholder="Ví dụ: Sảnh KTX Khu A"
          />
        </label>
        <label className="field-label">
          Thời gian hẹn
          <input
            name="meetingTime"
            required
            type="datetime-local"
            className="field"
            defaultValue={futureInput()}
          />
        </label>
        <label className="field-label">
          Lời nhắn
          <textarea
            name="message"
            rows={3}
            maxLength={1000}
            className="field"
            placeholder="Tình trạng món đồ, cách nhận biết khi gặp…"
          />
        </label>
        <p className="text-xs leading-relaxed text-slate-500">
          Đề nghị đang chờ chưa giữ chỗ. Món đồ chỉ được giữ khi chủ món đồ chấp
          nhận. Hai bên cần xác nhận đã giao nhận để hoàn tất.
        </p>
        <button
          disabled={busy || (type === "BARTER" && !available.length)}
          className="btn-primary w-full"
        >
          {busy ? "Đang gửi…" : "Gửi đề nghị"}
        </button>
      </form>
    </Modal>
  );
}
