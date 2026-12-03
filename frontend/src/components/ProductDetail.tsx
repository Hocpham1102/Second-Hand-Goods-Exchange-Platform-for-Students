"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { MapPin, RefreshCw, Tag } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { BarterModal } from "@/components/deal/BarterModal";
import { Notice } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { money, productLabels, type DealType, type Product } from "@/lib/types";

export function ProductDetail({ id }: { id: string }) {
  const product = useApi<Product>(`/products/${id}`);
  const { user, login } = useAuth();
  const [mode, setMode] = useState<DealType | null>(null);
  function propose(type: DealType) {
    if (!user) login();
    else setMode(type);
  }
  return (
    <main className="page-wrap">
      <Link
        href="/"
        className="mb-5 inline-block text-sm font-medium text-blue-600"
      >
        ← Chợ đồ cũ
      </Link>
      {product.loading ? (
        <p role="status" className="py-12 text-center">
          Đang tải món đồ…
        </p>
      ) : product.error ? (
        <Notice>
          {product.error}
          <button onClick={product.reload} className="ml-2 underline">
            Thử lại
          </button>
        </Notice>
      ) : (
        product.data && (
          <>
            <div className="grid gap-7 md:grid-cols-2">
              <div className="space-y-3">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-slate-200">
                  {product.data.imageUrls[0] ? (
                    <Image
                      src={product.data.imageUrls[0]}
                      alt={product.data.title}
                      fill
                      unoptimized
                      className="object-contain"
                    />
                  ) : (
                    <Tag size={70} className="text-slate-400" />
                  )}
                </div>
                {product.data.imageUrls.length > 1 && (
                  <div className="grid grid-cols-3 gap-2">
                    {product.data.imageUrls.slice(1).map((url) => (
                      <div
                        key={url}
                        className="relative aspect-square overflow-hidden rounded-xl bg-slate-100"
                      >
                        <Image
                          src={url}
                          alt="Ảnh chi tiết món đồ"
                          fill
                          unoptimized
                          className="object-contain"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="panel space-y-5">
                <p className="text-sm text-slate-500">
                  {product.data.categoryName} ·{" "}
                  {productLabels[product.data.status]}
                </p>
                <h1 className="text-2xl font-bold leading-snug text-slate-900">
                  {product.data.title}
                </h1>
                <p className="text-3xl font-bold text-rose-600">
                  {money(product.data.price)}
                </p>
                {product.data.isExchange && (
                  <div className="flex gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                    <RefreshCw size={20} className="shrink-0" />
                    <div>
                      <strong>Nhận trao đổi đồ</strong>
                      <p className="mt-1">
                        Muốn: {product.data.exchangeTarget || "Món đồ phù hợp"}
                      </p>
                    </div>
                  </div>
                )}
                <p className="text-sm text-slate-600">
                  Tình trạng: {product.data.itemCondition || "Chưa mô tả"}
                </p>
                <p className="flex items-center gap-2 text-sm text-slate-600">
                  <MapPin size={17} />
                  {product.data.campusLocation ||
                    "Thống nhất địa điểm với người bán"}
                </p>
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-sm text-slate-500">Người đăng</p>
                  <Link
                    href={`/users/${product.data.sellerId}`}
                    className="mt-1 inline-block font-semibold text-blue-600"
                  >
                    {product.data.sellerName} · Xem hồ sơ tín nhiệm
                  </Link>
                </div>
                {user?.id === product.data.sellerId ? (
                  <Link href="/deals" className="btn-secondary w-full">
                    Xem các đề nghị nhận được
                  </Link>
                ) : product.data.status !== "AVAILABLE" ? (
                  <Notice success>
                    Món đồ {productLabels[product.data.status].toLowerCase()}.
                    Bạn không thể gửi đề nghị mới.
                  </Notice>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {product.data.isExchange && (
                      <button
                        onClick={() => propose("BARTER")}
                        className="btn-primary flex-1"
                      >
                        <RefreshCw size={16} />
                        Đề nghị đổi đồ
                      </button>
                    )}
                    {product.data.price != null && (
                      <button
                        onClick={() => propose("PURCHASE")}
                        className="btn-secondary flex-1"
                      >
                        Đề nghị mua
                      </button>
                    )}
                  </div>
                )}
                <p className="text-xs leading-relaxed text-slate-500">
                  Hẹn gặp trực tiếp tại nơi công cộng. Kiểm tra món đồ trước khi
                  hai bên xác nhận giao nhận.
                </p>
              </div>
            </div>
            <section className="panel mt-6">
              <h2 className="mb-3 font-bold">Mô tả món đồ</h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {product.data.description || "Người đăng chưa bổ sung mô tả."}
              </p>
            </section>
            {mode && (
              <BarterModal
                product={product.data}
                type={mode}
                onClose={() => setMode(null)}
              />
            )}
          </>
        )
      )}
    </main>
  );
}
