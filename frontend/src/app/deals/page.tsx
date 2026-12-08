"use client";
import { useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { DealCard } from "@/components/deal/DealCard";
import { Empty, Notice, Pagination } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { dealLabels, type Deal, type Page } from "@/lib/types";

export default function DealsPage() {
  return (
    <main className="page-wrap">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Giao dịch của tôi
      </h1>
      <p className="mb-6 mt-1.5 text-sm text-slate-500">
        Theo dõi đề nghị đã gửi, đề nghị nhận được và lịch sử hẹn gặp tại trường.
      </p>
      <RequireAuth
        title="Đăng nhập để quản lý giao dịch"
        description="Dùng MSSV để gửi đề nghị mua hoặc đổi đồ, theo dõi lịch hẹn và đánh giá đối tác."
      >
        <Deals />
      </RequireAuth>
    </main>
  );
}

const DIRECTION_TABS = [
  { key: "all", label: "Tất cả giao dịch", mobileLabel: "Tất cả" },
  { key: "incoming", label: "Đề nghị nhận được", mobileLabel: "Nhận được" },
  { key: "outgoing", label: "Đề nghị đã gửi", mobileLabel: "Đã gửi" },
] as const;

const TYPE_OPTIONS = [
  { key: "", label: "Tất cả hình thức" },
  { key: "BARTER", label: "Đổi đồ (Barter)" },
  { key: "PURCHASE", label: "Mua bán" },
] as const;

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
      <div className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {/* Direction Segmented Tabs + Type Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Hướng giao dịch"
            className="grid w-full grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex sm:w-auto"
          >
            {DIRECTION_TABS.map((item) => {
              const active = direction === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setDirection(item.key);
                    setPage(0);
                  }}
                  className={`rounded-lg px-2 py-1.5 text-center text-xs sm:px-3 sm:text-sm font-semibold transition ${
                    active
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span className="sm:hidden">{item.mobileLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TYPE_OPTIONS.map((opt) => {
              const active = type === opt.key;
              return (
                <button
                  key={opt.key || "all-type"}
                  type="button"
                  onClick={() => {
                    setType(opt.key);
                    setPage(0);
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="mr-1 text-xs font-semibold text-slate-400">
            Trạng thái:
          </span>
          <button
            type="button"
            onClick={() => {
              setStatus("");
              setPage(0);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              status === ""
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
            }`}
          >
            Tất cả
          </button>
          {Object.entries(dealLabels).map(([key, label]) => {
            const active = status === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatus(key);
                  setPage(0);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500 tabular-nums">
          {deals.data?.totalElements ?? "…"} giao dịch
        </p>
        <button type="button" onClick={deals.reload} className="btn-secondary text-xs">
          <RefreshCw size={14} />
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
          <button type="button" onClick={deals.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : !deals.data?.content.length ? (
        <Empty
          title="Chưa có giao dịch trong bộ lọc này"
          icon={<RefreshCw className="mx-auto mb-3 text-slate-400" size={38} />}
        >
          <Link href="/" className="font-semibold text-blue-600 hover:underline">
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
