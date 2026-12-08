"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bike,
  BookOpen,
  Home as HomeIcon,
  Laptop,
  MapPin,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useApi } from "@/lib/use-api";
import type { Category } from "@/lib/api";
import type { Page, Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Notice, Pagination } from "@/components/ui";

function categoryIcon(item: Category) {
  const key = (item.icon || item.slug || "").toLowerCase();
  if (key.includes("book") || key.includes("giao-trinh")) return BookOpen;
  if (key.includes("home") || key.includes("ktx")) return HomeIcon;
  if (key.includes("laptop") || key.includes("dien-tu")) return Laptop;
  if (key.includes("bike") || key.includes("phuong-tien")) return Bike;
  if (key.includes("activity") || key.includes("the-thao")) return Activity;
  return Package;
}

const CAMPUS_FILTERS = [
  "",
  "Khu A",
  "Khu B",
  "Bách Khoa",
  "KHTN",
  "Kinh Tế - Luật",
];

export default function Marketplace() {
  const [campus, setCampus] = useState("");
  const [exchange, setExchange] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [draftKeyword, setDraftKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);

  const query = new URLSearchParams({ page: String(page), size: "12" });
  if (keyword) query.set("keyword", keyword);
  if (campus) query.set("campus", campus);
  if (exchange) query.set("isExchange", "true");
  if (category) query.set("categoryId", category);

  const products = useApi<Page<Product>>(`/products?${query}`);
  const categories = useApi<Category[]>("/categories");

  return (
    <>
      {/* Compact Hero */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50/90 via-blue-50/40 to-slate-50 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-blue-800 shadow-xs">
              <ShieldCheck size={15} className="text-blue-600" />
              Giao dịch sinh viên · Tín nhiệm từ đánh giá thực tế
            </div>

            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              Trao đổi &amp; mua bán đồ cũ{" "}
              <span className="text-blue-600">
                ngay tại KTX &amp; khuôn viên trường
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Đổi giáo trình kỳ trước lấy kỳ sau, thanh lý đồ phòng trọ. Gửi đề
              nghị, hẹn gặp trực tiếp và cùng xác nhận giao nhận.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <MapPin size={13} />
                Khu vực
              </span>
              {CAMPUS_FILTERS.map((value) => {
                const selected = campus === value;
                return (
                  <button
                    key={value || "all"}
                    type="button"
                    onClick={() => {
                      setCampus(value);
                      setPage(0);
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {value || "Tất cả"}
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="hidden w-80 shrink-0 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-sm lg:block">
            <h2 className="font-bold text-slate-900">Từ món đồ đến cuộc hẹn</h2>
            <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                  1
                </span>
                <span>Chọn món đồ và gửi đề nghị đổi hoặc mua.</span>
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-700">
                  2
                </span>
                <span>Chủ món đồ chấp nhận để giữ chỗ an toàn.</span>
              </li>
              <li className="flex gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 font-bold text-emerald-700">
                  3
                </span>
                <span>Gặp trực tiếp, cả hai xác nhận và đánh giá.</span>
              </li>
            </ol>
            <Link href="/deals" className="btn-primary mt-4 w-full py-2 text-xs">
              Quản lý giao dịch
              <ArrowRight size={14} />
            </Link>
          </aside>
        </div>
      </section>

      <main className="page-wrap">
        {/* Category Strip: scrollable horizontal on mobile (no orphan 5th item), 5-col grid on md+ */}
        <div className="mb-6 flex snap-x gap-2.5 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:gap-3 md:overflow-visible md:pb-0">
          {categories.data?.map((item) => {
            const Icon = categoryIcon(item);
            const active = category === String(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCategory(active ? "" : String(item.id));
                  setPage(0);
                }}
                aria-pressed={active}
                className={`flex min-w-[144px] shrink-0 snap-start flex-col items-center justify-center rounded-2xl border bg-white px-3 py-3.5 text-center transition-all md:min-w-0 ${
                  active
                    ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20"
                    : "border-slate-200 hover:border-blue-300 hover:shadow-xs"
                }`}
              >
                <span
                  className={`mb-2 flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                    active ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600"
                  }`}
                >
                  <Icon size={20} />
                </span>
                <span className="line-clamp-2 text-xs font-semibold text-slate-800 sm:text-sm">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single Inline Search Bar */}
        <form
          className="mb-5 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setKeyword(draftKeyword.trim());
            setPage(0);
          }}
        >
          <div className="relative flex-1">
            <label htmlFor="marketplace-search" className="sr-only">
              Tìm kiếm món đồ
            </label>
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-3 text-slate-400"
            />
            <input
              id="marketplace-search"
              name="keyword"
              value={draftKeyword}
              onChange={(event) => setDraftKeyword(event.target.value)}
              className="field mt-0 pl-10 pr-9"
              placeholder="Tìm giáo trình, quạt KTX, máy tính Casio…"
            />
            {(draftKeyword || keyword) && (
              <button
                type="button"
                aria-label="Xóa từ khóa"
                onClick={() => {
                  setDraftKeyword("");
                  setKeyword("");
                  setPage(0);
                }}
                className="absolute right-2.5 top-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <button type="submit" className="btn-primary shrink-0">
            Tìm kiếm
          </button>
        </form>

        {/* Filter Controls & Count */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setExchange(false);
                setPage(0);
              }}
              className={exchange ? "btn-secondary" : "btn-primary"}
            >
              Tất cả tin mới
            </button>
            <button
              type="button"
              onClick={() => {
                setExchange(true);
                setPage(0);
              }}
              className={exchange ? "btn-primary" : "btn-secondary"}
            >
              <RefreshCw size={15} />
              Đổi đồ (Barter)
            </button>
            {(campus || category || keyword || exchange) && (
              <button
                type="button"
                onClick={() => {
                  setCampus("");
                  setCategory("");
                  setKeyword("");
                  setDraftKeyword("");
                  setExchange(false);
                  setPage(0);
                }}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="tabular-nums">
              {products.data
                ? `${products.data.totalElements} món đồ sẵn sàng`
                : "Đang tải…"}
            </span>
            <Link
              href="/products"
              className="hidden text-xs font-semibold text-blue-600 hover:underline sm:inline"
            >
              Lọc theo giá →
            </Link>
          </div>
        </div>

        {products.loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
              >
                <div className="aspect-[4/3] w-full bg-slate-100" />
                <div className="space-y-2.5 p-4">
                  <div className="h-3 w-24 rounded bg-slate-100" />
                  <div className="h-4 w-full rounded bg-slate-100" />
                  <div className="h-5 w-28 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : products.error ? (
          <Notice>
            {products.error}
            <button type="button" onClick={products.reload} className="ml-2 underline">
              Thử lại
            </button>
          </Notice>
        ) : !products.data?.content.length ? (
          <Empty title="Chưa có món đồ phù hợp">
            <p>Thử khu vực hoặc từ khóa khác, hoặc đăng món đồ của bạn.</p>
            <Link
              href="/post"
              className="mt-3 inline-block font-semibold text-blue-600 hover:underline"
            >
              Đăng tin mới
            </Link>
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.data.content.map((product, idx) => (
              <ProductCard key={product.id} product={product} priority={idx < 4} />
            ))}
          </div>
        )}

        {products.data && (
          <Pagination
            page={page}
            pages={products.data.totalPages}
            onChange={setPage}
          />
        )}
      </main>
    </>
  );
}
