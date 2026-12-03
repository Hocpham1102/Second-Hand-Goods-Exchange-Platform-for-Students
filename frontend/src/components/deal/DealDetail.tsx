"use client";
import Link from "next/link";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { DealCard } from "@/components/deal/DealCard";
import { Notice } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import type { Deal } from "@/lib/types";

export function DealDetail({ id }: { id: string }) {
  return (
    <main className="page-wrap max-w-4xl">
      <Link
        href="/deals"
        className="mb-5 inline-block text-sm font-medium text-blue-600"
      >
        ← Giao dịch của tôi
      </Link>
      <h1 className="mb-6 text-2xl font-bold">Chi tiết giao dịch #{id}</h1>
      <RequireAuth>
        <Detail id={id} />
      </RequireAuth>
    </main>
  );
}
function Detail({ id }: { id: string }) {
  const deal = useApi<Deal>(`/deals/${id}`);
  return (
    <>
      <div className="mb-4 flex justify-end">
        <button className="btn-secondary" onClick={deal.reload}>
          Làm mới trạng thái
        </button>
      </div>
      {deal.loading ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Đang tải giao dịch…
        </p>
      ) : deal.error ? (
        <Notice>
          {deal.error}
          <button onClick={deal.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : (
        deal.data && (
          <DealCard deal={deal.data} onChanged={deal.reload} detailed />
        )
      )}
    </>
  );
}
