"use client";
import Link from "next/link";
import { useState } from "react";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Notice } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { productLabels, type Product } from "@/lib/types";

export default function InventoryPage() {
  return (
    <main className="page-wrap">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Kho đồ của tôi</h1>
          <p className="mt-2 text-sm text-slate-500">
            Chọn món đồ sẵn sàng trong kho khi gửi đề nghị đổi đồ.
          </p>
        </div>
        <Link href="/post" className="btn-primary">
          Đăng món đồ mới
        </Link>
      </div>
      <RequireAuth>
        <Inventory />
      </RequireAuth>
    </main>
  );
}
function Inventory() {
  const products = useApi<Product[]>("/deals/inventory");
  const [status, setStatus] = useState("");
  const visible = products.data?.filter(
    (item) => !status || item.status === status,
  );
  return (
    <>
      <label className="field-label mb-6 max-w-xs">
        Trạng thái món đồ
        <select
          className="field"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">Tất cả món đồ</option>
          {Object.entries(productLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {products.loading ? (
        <p role="status">Đang tải kho đồ…</p>
      ) : products.error ? (
        <Notice>
          {products.error}
          <button onClick={products.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : !visible?.length ? (
        <Empty title="Chưa có món đồ trong bộ lọc này">
          <Link href="/post" className="text-blue-600">
            Đăng món đồ đầu tiên
          </Link>
        </Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </>
  );
}
