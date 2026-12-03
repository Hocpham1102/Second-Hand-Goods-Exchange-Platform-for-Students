import Link from "next/link";
import Image from "next/image";
import { MapPin, RefreshCw, Tag } from "lucide-react";
import { money, productLabels, type Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:shadow-lg">
      <Link
        href={`/products/${product.id}`}
        className="relative flex h-44 items-center justify-center bg-gradient-to-tr from-slate-100 to-slate-200"
        aria-label={`Xem ${product.title}`}
      >
        {product.imageUrls[0] ? (
          <Image
            src={product.imageUrls[0]}
            alt={product.title}
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <Tag size={40} className="text-slate-300" />
        )}
        {product.isExchange && (
          <span className="absolute left-2.5 top-2.5 rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white">
            ĐỔI ĐỒ
          </span>
        )}
        {product.itemCondition && (
          <span className="absolute bottom-2.5 right-2.5 rounded bg-slate-900/70 px-2 py-1 text-xs text-white">
            {product.itemCondition}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="mb-1 text-xs text-slate-400">{product.categoryName}</p>
        <Link
          href={`/products/${product.id}`}
          className="line-clamp-2 font-semibold text-slate-900 group-hover:text-blue-600"
        >
          {product.title}
        </Link>
        <p className="my-2 text-lg font-bold text-rose-600">
          {money(product.price)}
        </p>
        {product.isExchange && (
          <p className="mb-3 flex items-start gap-1 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">
            <RefreshCw size={14} className="mt-0.5 shrink-0" />
            Muốn: {product.exchangeTarget || "Trao đổi món đồ phù hợp"}
          </p>
        )}
        <div className="mt-auto space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <p className="flex items-center gap-1">
            <MapPin size={14} />
            {product.campusLocation || "Chưa ghi khu vực"}
          </p>
          <Link
            href={`/users/${product.sellerId}`}
            className="font-medium text-blue-600"
          >
            {product.sellerName} ·{" "}
            {product.sellerTrustScore == null
              ? "Chưa có đánh giá"
              : `${product.sellerTrustScore}/5 ★`}
          </Link>
          {product.status !== "AVAILABLE" && (
            <p className="font-semibold text-amber-700">
              {productLabels[product.status]}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
