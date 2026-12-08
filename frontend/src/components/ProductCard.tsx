import React from "react";
import Link from "next/link";
import Image from "next/image";
import { MapPin, RefreshCw, Star, Tag, UserCheck } from "lucide-react";
import { imageUrl } from "@/lib/api";
import {
  getInitials,
  money,
  productBadgeStyles,
  productLabels,
  type Product,
} from "@/lib/types";

export function ProductCard({
  product,
  showStatus = false,
  priority = false,
  footer,
}: {
  product: Product;
  showStatus?: boolean;
  priority?: boolean;
  footer?: React.ReactNode;
}) {
  const titleAlreadyHasCondition =
    !!product.itemCondition &&
    product.title.toLowerCase().includes(product.itemCondition.toLowerCase());

  const sellerInitials = getInitials(product.sellerName, "SV");
  const sellerAvatar = product.sellerAvatarUrl ? imageUrl(product.sellerAvatarUrl) : "";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
      <Link
        href={`/products/${product.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100"
        aria-label={`Xem ${product.title}`}
      >
        {product.imageUrls?.[0] ? (
          <Image
            src={imageUrl(product.imageUrls[0])}
            alt={product.title}
            fill
            unoptimized
            loading={priority ? "eager" : undefined}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-tr from-slate-100 to-slate-200">
            <Tag size={38} className="text-slate-300" />
          </div>
        )}

        {product.isExchange && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-sm">
            <RefreshCw size={11} />
            ĐỔI ĐỒ
          </span>
        )}

        {(showStatus || product.status !== "AVAILABLE") && (
          <span
            className={`absolute right-2.5 top-2.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${productBadgeStyles[product.status]}`}
          >
            {productLabels[product.status]}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-slate-500">
            {product.categoryName}
          </span>
          {product.itemCondition && !titleAlreadyHasCondition && (
            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {product.itemCondition}
            </span>
          )}
        </div>

        <Link
          href={`/products/${product.id}`}
          className="line-clamp-2 min-h-[2.5rem] text-[15px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-blue-600"
        >
          {product.title}
        </Link>

        <p className="mt-2 text-lg font-bold tracking-tight text-rose-600 tabular-nums">
          {money(product.price)}
        </p>

        {product.isExchange && (
          <p className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-emerald-50/90 px-2.5 py-2 text-xs text-emerald-800">
            <RefreshCw size={13} className="mt-0.5 shrink-0 text-emerald-600" />
            <span className="line-clamp-1">
              Đổi: {product.exchangeTarget || "Món đồ phù hợp"}
            </span>
          </p>
        )}

        <div className="mt-auto pt-3">
          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <p className="flex items-center gap-1.5 truncate">
              <MapPin size={13} className="shrink-0 text-slate-400" />
              <span className="truncate">
                {product.campusLocation || "Chưa ghi khu vực"}
              </span>
            </p>

            <Link
              href={`/users/${product.sellerId}`}
              className="flex items-center justify-between gap-2 rounded-lg py-0.5 text-slate-700 transition-colors hover:text-blue-600"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {sellerAvatar ? (
                  <Image
                    src={sellerAvatar}
                    alt={product.sellerName}
                    width={20}
                    height={20}
                    unoptimized
                    className="h-5 w-5 shrink-0 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700">
                    {sellerInitials}
                  </span>
                )}
                <span className="truncate font-medium">{product.sellerName}</span>
                {product.sellerVerified && (
                  <UserCheck size={12} className="shrink-0 text-blue-600" />
                )}
              </span>

              <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-amber-600 tabular-nums">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                {product.sellerTrustScore == null
                  ? "Mới"
                  : product.sellerTrustScore.toFixed(1)}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {footer && (
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-3">
          {footer}
        </div>
      )}
    </article>
  );
}
