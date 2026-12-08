"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, PlusCircle, Trash2 } from "lucide-react";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Modal, Notice } from "@/components/ui";
import { deleteProduct, errorMessage } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { productLabels, type Product, type ProductStatus } from "@/lib/types";

type FilterKey = "" | ProductStatus;

export default function InventoryPage() {
  return (
    <main className="page-wrap">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kho đồ của tôi
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Quản lý món đồ đã đăng, cập nhật trạng thái hoặc chọn làm vật phẩm đề nghị đổi đồ.
          </p>
        </div>
        <Link href="/post" className="btn-primary">
          <PlusCircle size={16} />
          Đăng món đồ mới
        </Link>
      </div>
      <RequireAuth
        title="Đăng nhập để xem kho đồ của bạn"
        description="Dùng MSSV để quản lý các tin đã đăng, chỉnh sửa giá hoặc chọn món dùng để trao đổi."
      >
        <Inventory />
      </RequireAuth>
    </main>
  );
}

function Inventory() {
  const products = useApi<Product[]>("/deals/inventory");
  const [status, setStatus] = useState<FilterKey>("");
  const [actionError, setActionError] = useState("");
  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const items = products.data || [];
  const counts: Record<FilterKey, number> = {
    "": items.filter((item) => item.status !== "HIDDEN").length,
    AVAILABLE: items.filter((item) => item.status === "AVAILABLE").length,
    RESERVED: items.filter((item) => item.status === "RESERVED").length,
    COMPLETED: items.filter((item) => item.status === "COMPLETED").length,
    HIDDEN: items.filter((item) => item.status === "HIDDEN").length,
  };

  const visible = items.filter((item) =>
    status ? item.status === status : item.status !== "HIDDEN",
  );

  async function confirmDelete() {
    if (!confirmTarget) return;
    setActionError("");
    setDeleting(true);
    try {
      await deleteProduct(confirmTarget.id);
      setConfirmTarget(null);
      products.reload();
    } catch (err) {
      setActionError(errorMessage(err));
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const tabs: Array<{ key: FilterKey; label: string }> = [
    { key: "", label: "Tất cả" },
    { key: "AVAILABLE", label: productLabels.AVAILABLE },
    { key: "RESERVED", label: productLabels.RESERVED },
    { key: "COMPLETED", label: productLabels.COMPLETED },
    { key: "HIDDEN", label: productLabels.HIDDEN },
  ];

  return (
    <>
      <div
        role="tablist"
        aria-label="Lọc trạng thái kho đồ"
        className="mb-6 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const active = status === tab.key;
          return (
            <button
              key={tab.key || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatus(tab.key)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                active
                  ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {actionError && (
        <div className="mb-5">
          <Notice>{actionError}</Notice>
        </div>
      )}

      {products.loading ? (
        <p role="status" className="py-12 text-center text-slate-500">
          Đang tải kho đồ…
        </p>
      ) : products.error ? (
        <Notice>
          {products.error}
          <button type="button" onClick={products.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : !visible.length ? (
        <Empty title="Chưa có món đồ trong bộ lọc này">
          <Link href="/post" className="font-semibold text-blue-600 hover:underline">
            Đăng món đồ mới
          </Link>
        </Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              showStatus
              priority={idx < 4}
              footer={
                product.status === "AVAILABLE" ? (
                  <div className="flex gap-2">
                    <Link
                      href={`/post?edit=${product.id}`}
                      className="btn-secondary flex-1 py-1.5 text-xs"
                    >
                      <Pencil size={13} />
                      Sửa
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(product)}
                      className="btn-danger flex-1 py-1.5 text-xs"
                    >
                      <Trash2 size={13} />
                      Xóa
                    </button>
                  </div>
                ) : (
                  <Link
                    href={`/products/${product.id}`}
                    className="inline-flex w-full items-center justify-center py-1.5 text-center text-xs font-semibold leading-5 text-blue-600 hover:underline"
                  >
                    Xem chi tiết tin đăng →
                  </Link>
                )
              }
            />
          ))}
        </div>
      )}

      {confirmTarget && (
        <Modal
          title="Xác nhận xóa món đồ"
          onClose={() => !deleting && setConfirmTarget(null)}
        >
          <p className="text-sm leading-relaxed text-slate-600">
            Bạn có chắc chắn muốn xóa tin{" "}
            <strong className="text-slate-900">&ldquo;{confirmTarget.title}&rdquo;</strong>?
            Nếu sản phẩm từng tham gia giao dịch trước đây, tin sẽ được chuyển sang trạng thái Đã ẩn.
          </p>
          <div className="mt-5 flex justify-end gap-2.5">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmTarget(null)}
              className="btn-secondary"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void confirmDelete()}
              className="btn-danger"
            >
              {deleting ? "Đang xóa…" : "Xác nhận xóa"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
