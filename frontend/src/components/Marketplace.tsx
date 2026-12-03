"use client";
import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Home as HomeIcon,
  Laptop,
  Bike,
  Activity,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Search,
} from "lucide-react";
import { useApi } from "@/lib/use-api";
import type { Page, Product } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Notice, Pagination } from "@/components/ui";

export default function Marketplace() {
  const [campus, setCampus] = useState("");
  const [exchange, setExchange] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(0);
  const query = new URLSearchParams({ page: String(page), size: "12" });
  if (keyword) query.set("keyword", keyword);
  if (campus) query.set("campus", campus);
  if (exchange) query.set("isExchange", "true");
  if (category) query.set("categoryId", category);
  const products = useApi<Page<Product>>(`/products?${query}`);
  const categories = useApi<{ id: number; name: string }[]>("/categories");
  const icons = [BookOpen, HomeIcon, Laptop, Bike, Activity];
  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50 to-slate-50 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
              <ShieldCheck size={16} />
              Giao dịch sinh viên · Tín nhiệm từ đánh giá thực tế
            </p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Trao đổi & mua bán đồ cũ
              <br />
              <span className="text-blue-600">
                ngay tại ký túc xá & khuôn viên trường
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-slate-600">
              Đổi giáo trình kỳ trước lấy kỳ sau, thanh lý đồ phòng trọ. Gửi đề
              nghị, hẹn gặp và cùng xác nhận giao nhận.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                <MapPin size={14} />
                KHU VỰC
              </span>
              {[
                "",
                "Khu A",
                "Khu B",
                "Bách Khoa",
                "KHTN",
                "Kinh Tế - Luật",
              ].map((value) => (
                <button
                  key={value}
                  onClick={() => {
                    setCampus(value);
                    setPage(0);
                  }}
                  className={`rounded-full border px-3 py-1.5 text-xs ${campus === value ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-slate-600"}`}
                >
                  {value || "Tất cả"}
                </button>
              ))}
            </div>
          </div>
          <aside className="panel hidden max-w-sm space-y-3 text-sm lg:block">
            <h2 className="font-bold">Từ món đồ đến cuộc hẹn</h2>
            <p className="text-slate-600">
              1. Chọn món đồ và gửi đề nghị đổi hoặc mua.
            </p>
            <p className="text-slate-600">
              2. Chủ món đồ chấp nhận để giữ chỗ.
            </p>
            <p className="text-slate-600">
              3. Gặp trực tiếp, cả hai xác nhận và đánh giá.
            </p>
            <Link href="/deals" className="btn-primary w-full">
              Quản lý giao dịch
            </Link>
          </aside>
        </div>
      </section>
      <main className="page-wrap">
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {categories.data?.map((item, index) => {
            const Icon = icons[index % icons.length];
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCategory(
                    category === String(item.id) ? "" : String(item.id),
                  );
                  setPage(0);
                }}
                className={`rounded-xl border bg-white p-4 text-center transition hover:border-blue-400 ${category === String(item.id) ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200"}`}
              >
                <Icon className="mx-auto mb-2 text-blue-600" size={26} />
                <span className="text-sm font-semibold">{item.name}</span>
              </button>
            );
          })}
        </div>
        <form
          className="mb-5 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setKeyword(String(form.get("keyword") || "").trim());
            setPage(0);
          }}
        >
          <label className="relative flex-1">
            <span className="sr-only">Tìm kiếm món đồ</span>
            <Search
              size={17}
              className="absolute left-3 top-3.5 text-slate-400"
            />
            <input
              name="keyword"
              className="field mt-0 pl-10"
              placeholder="Tìm giáo trình, quạt KTX, máy tính Casio…"
            />
          </label>
          <button className="btn-primary">Tìm kiếm</button>
        </form>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex gap-2">
            <button
              onClick={() => {
                setExchange(false);
                setPage(0);
              }}
              className={exchange ? "btn-secondary" : "btn-primary"}
            >
              Tất cả tin mới
            </button>
            <button
              onClick={() => {
                setExchange(true);
                setPage(0);
              }}
              className={exchange ? "btn-primary" : "btn-secondary"}
            >
              <RefreshCw size={15} />
              Đổi đồ (Barter)
            </button>
          </div>
          <p className="text-sm text-slate-500">
            {products.data
              ? `${products.data.totalElements} món đồ sẵn sàng`
              : "Đang tải…"}
          </p>
        </div>
        {products.loading ? (
          <p role="status" className="py-12 text-center text-slate-500">
            Đang tải món đồ…
          </p>
        ) : products.error ? (
          <Notice>
            {products.error}
            <button onClick={products.reload} className="ml-2 underline">
              Thử lại
            </button>
          </Notice>
        ) : !products.data?.content.length ? (
          <Empty title="Chưa có món đồ phù hợp">
            <p>Thử khu vực hoặc từ khóa khác, hoặc đăng món đồ của bạn.</p>
            <Link
              href="/post"
              className="mt-3 inline-block font-semibold text-blue-600"
            >
              Đăng tin mới
            </Link>
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.data.content.map((product) => (
              <ProductCard key={product.id} product={product} />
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
