"use client";

import { FormEvent, Suspense, useEffect, useId, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import { Category, Product, getCategories, getProducts } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Notice, Pagination } from "@/components/ui";

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <main className="page-wrap">
          <div className="py-16 text-center text-sm text-slate-500">
            Đang tải danh sách sản phẩm…
          </div>
        </main>
      }
    >
      <ProductsPageShell />
    </Suspense>
  );
}

function ProductsPageShell() {
  const searchParams = useSearchParams();
  return (
    <ProductsPageInner
      key={searchParams.toString()}
      initialKeyword={searchParams.get("keyword") || ""}
      initialCategoryId={searchParams.get("categoryId") || ""}
      initialCampus={searchParams.get("campus") || ""}
      initialType={searchParams.get("isExchange") || ""}
    />
  );
}

function ProductsPageInner({
  initialKeyword,
  initialCategoryId,
  initialCampus,
  initialType,
}: {
  initialKeyword: string;
  initialCategoryId: string;
  initialCampus: string;
  initialType: string;
}) {
  const uid = useId();
  const [categories, setCategories] = useState<Category[]>([]);
  const [keyword, setKeyword] = useState(initialKeyword);
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [campus, setCampus] = useState(initialCampus);
  const [type, setType] = useState(initialType);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("createdAt,desc");

  const [query, setQuery] = useState({
    keyword: initialKeyword,
    categoryId: initialCategoryId,
    campus: initialCampus,
    type: initialType,
    minPrice: "",
    maxPrice: "",
    sort: "createdAt,desc",
    page: 0,
    revision: 0,
  });

  const queryKey = JSON.stringify(query);
  const [result, setResult] = useState<{
    key: string;
    products: Product[];
    totalPages: number;
    totalElements: number;
    error: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCategories()
      .then((data) => {
        if (!cancelled) setCategories(data);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getProducts({
      keyword: query.keyword,
      categoryId: query.categoryId,
      campus: query.campus,
      isExchange: query.type === "" ? undefined : query.type === "true",
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      page: query.page,
      size: 12,
      sort: query.sort,
    }).then(
      (data) => {
        if (!cancelled) {
          setResult({
            key: queryKey,
            products: data.content,
            totalPages: data.totalPages,
            totalElements: data.totalElements,
            error: "",
          });
        }
      },
      (err: unknown) => {
        if (!cancelled) {
          setResult({
            key: queryKey,
            products: [],
            totalPages: 0,
            totalElements: 0,
            error: err instanceof Error ? err.message : "Không thể tải sản phẩm",
          });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [query, queryKey]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setQuery((prev) => ({
      keyword,
      categoryId,
      campus,
      type,
      minPrice,
      maxPrice,
      sort,
      page: 0,
      revision: prev.revision + 1,
    }));
  }

  function handleReset() {
    setKeyword("");
    setCategoryId("");
    setCampus("");
    setType("");
    setMinPrice("");
    setMaxPrice("");
    setSort("createdAt,desc");
    setQuery((prev) => ({
      keyword: "",
      categoryId: "",
      campus: "",
      type: "",
      minPrice: "",
      maxPrice: "",
      sort: "createdAt,desc",
      page: 0,
      revision: prev.revision + 1,
    }));
  }

  const loading = result?.key !== queryKey;
  const products = result?.key === queryKey ? result.products : [];
  const totalPages = result?.key === queryKey ? result.totalPages : 0;
  const totalElements = result?.key === queryKey ? result.totalElements : 0;
  const error = result?.key === queryKey ? result.error : "";

  const hasActiveFilters =
    !!query.keyword ||
    !!query.categoryId ||
    !!query.campus ||
    !!query.type ||
    !!query.minPrice ||
    !!query.maxPrice ||
    query.sort !== "createdAt,desc";

  return (
    <main className="page-wrap">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Tìm kiếm &amp; lọc đồ cũ
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Lọc theo danh mục, khu vực KTX, hình thức trao đổi và khoảng giá mong muốn.
        </p>
      </div>

      {/* Filter Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor={`${uid}-keyword`} className="sr-only">
              Từ khóa tìm kiếm
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              id={`${uid}-keyword`}
              name="keyword"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Nhập tên sách, đồ dùng, thiết bị…"
              className="field mt-0 pl-10"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 sm:flex-initial sm:px-6">
              Tìm kiếm
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary shrink-0"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Đặt lại</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <label
              htmlFor={`${uid}-category`}
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Danh mục
            </label>
            <select
              id={`${uid}-category`}
              name="categoryId"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="field mt-0"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor={`${uid}-campus`}
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Khu vực / KTX
            </label>
            <select
              id={`${uid}-campus`}
              name="campus"
              value={campus}
              onChange={(e) => setCampus(e.target.value)}
              className="field mt-0"
            >
              <option value="">Tất cả Campus / KTX</option>
              <option value="Khu A">KTX Khu A</option>
              <option value="Khu B">KTX Khu B</option>
              <option value="Bách Khoa">ĐH Bách Khoa</option>
              <option value="KHTN">ĐH KHTN</option>
              <option value="Kinh Tế - Luật">ĐH Kinh Tế - Luật</option>
              <option value="Làng Đại Học">Làng Đại Học</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor={`${uid}-type`}
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Hình thức
            </label>
            <select
              id={`${uid}-type`}
              name="type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="field mt-0"
            >
              <option value="">Bán + Đổi</option>
              <option value="false">Chỉ bán</option>
              <option value="true">Nhận đổi đồ</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Khoảng giá (đ)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor={`${uid}-minPrice`} className="sr-only">
                  Giá tối thiểu
                </label>
                <input
                  id={`${uid}-minPrice`}
                  name="minPrice"
                  type="number"
                  min="0"
                  step="1000"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Từ (đ)"
                  className="field mt-0 tabular-nums"
                />
              </div>
              <div>
                <label htmlFor={`${uid}-maxPrice`} className="sr-only">
                  Giá tối đa
                </label>
                <input
                  id={`${uid}-maxPrice`}
                  name="maxPrice"
                  type="number"
                  min="0"
                  step="1000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Đến (đ)"
                  className="field mt-0 tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Results Header + Sort */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 tabular-nums">
          {loading
            ? "Đang tìm kiếm…"
            : error
              ? "Không thể lọc theo điều kiện vừa chọn"
              : (
                  <>
                    Tìm thấy <strong className="text-slate-900">{totalElements}</strong> sản phẩm
                  </>
                )}
        </p>

        <div className="flex items-center gap-2">
          <label
            htmlFor={`${uid}-sort`}
            className="text-xs font-semibold text-slate-500 whitespace-nowrap"
          >
            Sắp xếp:
          </label>
          <select
            id={`${uid}-sort`}
            name="sort"
            value={sort}
            onChange={(e) => {
              const nextSort = e.target.value;
              setSort(nextSort);
              setQuery((prev) => ({
                ...prev,
                sort: nextSort,
                page: 0,
              }));
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="createdAt,desc">Mới nhất</option>
            <option value="price,asc">Giá thấp → cao</option>
            <option value="price,desc">Giá cao → thấp</option>
            <option value="viewCount,desc">Xem nhiều nhất</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <Notice>{error}</Notice>
        </div>
      )}

      <div className="mt-5">
        {loading ? (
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
        ) : products.length === 0 ? (
          <Empty title="Không tìm thấy sản phẩm phù hợp">
            <p>Thử nới lỏng khoảng giá, đổi từ khóa hoặc chọn danh mục khác.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="mt-3 font-semibold text-blue-600 hover:underline"
              >
                Xóa tất cả bộ lọc
              </button>
            )}
            {!hasActiveFilters && (
              <Link
                href="/post"
                className="mt-3 inline-block font-semibold text-blue-600 hover:underline"
              >
                Đăng tin mới
              </Link>
            )}
          </Empty>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p, idx) => (
                <ProductCard key={p.id} product={p} priority={idx < 4} />
              ))}
            </div>
            <Pagination
              page={query.page}
              pages={totalPages}
              onChange={(nextPage) =>
                setQuery((prev) => ({ ...prev, page: nextPage }))
              }
            />
          </>
        )}
      </div>
    </main>
  );
}
