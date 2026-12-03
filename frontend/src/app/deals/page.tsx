"use client";
import { useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { DealCard } from "@/components/deal/DealCard";
import { Empty, Notice, Pagination } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { dealLabels, type Deal, type Page } from "@/lib/types";

export default function DealsPage() {
  return (
    <main className="page-wrap">
      <h1 className="text-2xl font-bold text-slate-900">Giao dịch của tôi</h1>
      <p className="mb-6 mt-2 text-sm text-slate-500">
        Đề nghị đã gửi, đề nghị nhận được và lịch sử hẹn gặp tại trường.
      </p>
      <RequireAuth>
        <Deals />
      </RequireAuth>
    </main>
  );
}
function Deals() {
  const [status, setStatus] = useState("");
  const [direction, setDirection] = useState("all");
  const [type, setType] = useState("");
  const [page, setPage] = useState(0);
  const query = new URLSearchParams({ direction, page: String(page) });
  if (status) query.set("status", status);
  if (type) query.set("type", type);
  const deals = useApi<Page<Deal>>(`/deals?${query}`);
  return (
    <>
      <div className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <label className="field-label">
          Hướng đề nghị
          <select
            value={direction}
            onChange={(event) => {
              setDirection(event.target.value);
              setPage(0);
            }}
            className="field"
          >
            <option value="all">Tất cả giao dịch</option>
            <option value="incoming">Đề nghị nhận được</option>
            <option value="outgoing">Đề nghị đã gửi</option>
          </select>
        </label>
        <label className="field-label">
          Trạng thái
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(0);
            }}
            className="field"
          >
            <option value="">Tất cả trạng thái</option>
            {Object.entries(dealLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Hình thức
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(0);
            }}
            className="field"
          >
            <option value="">Đổi đồ & mua bán</option>
            <option value="BARTER">Đổi đồ (Barter)</option>
            <option value="PURCHASE">Mua bán</option>
          </select>
        </label>
      </div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {deals.data?.totalElements ?? "…"} giao dịch
        </p>
        <button onClick={deals.reload} className="btn-secondary">
          Làm mới
        </button>
      </div>
      {deals.loading ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Đang tải giao dịch…
        </p>
      ) : deals.error ? (
        <Notice>
          {deals.error}
          <button onClick={deals.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : !deals.data?.content.length ? (
        <Empty title="Chưa có giao dịch trong bộ lọc này">
          <Link href="/" className="text-blue-600">
            Tìm món đồ và gửi đề nghị đầu tiên
          </Link>
        </Empty>
      ) : (
        <div className="space-y-5">
          {deals.data.content.map((deal) => (
            <DealCard key={deal.id} deal={deal} onChanged={deals.reload} />
          ))}
        </div>
      )}
      {deals.data && (
        <Pagination
          page={page}
          pages={deals.data.totalPages}
          onChange={setPage}
        />
      )}
    </>
  );
}
