"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Search, MapPin, RefreshCw, Star, Tag } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Category, Product, getCategories, getProducts, imageUrl } from "@/lib/api";

function money(value?: number | null) { return value == null ? "Thỏa thuận" : `${value.toLocaleString("vi-VN")} đ`; }

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center">Đang tải...</div>}>
      <ProductsContent />
    </Suspense>
  );
}

function ProductsContent() {
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
  const [campus, setCampus] = useState(searchParams.get("campus") || "");
  const [type, setType] = useState(searchParams.get("isExchange") || "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function search(e?: FormEvent) {
    e?.preventDefault();
    setLoading(true); setError("");
    try {
      const result = await getProducts({ keyword, categoryId, campus, isExchange: type === "" ? undefined : type === "true", minPrice, maxPrice, page, size: 12, sort: "createdAt,desc" });
      setProducts(result.content); setTotalPages(result.totalPages);
    } catch (err) { setError(err instanceof Error ? err.message : "Không thể tải sản phẩm"); }
    finally { setLoading(false); }
  }

  useEffect(() => { getCategories().then(setCategories).catch(() => setCategories([])); }, []);
  useEffect(() => { search(); }, [page]);

  return <div className="min-h-screen bg-slate-50">
    <header className="bg-white border-b"><div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between"><Link href="/" className="font-bold text-xl">Campus<span className="text-blue-600">Exchange</span></Link><Link href="/post" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold">+ Đăng tin</Link></div></header>
    <main className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">Chợ đồ cũ</h1>
      <p className="mt-1 text-sm text-slate-500">Tìm kiếm, lọc và phân trang các tin đang còn hiệu lực.</p>
      <form onSubmit={(e) => { setPage(0); search(e); }} className="mt-6 bg-white border rounded-2xl p-5 grid md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative"><Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" /><input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Từ khóa..." className="w-full pl-9 p-2.5 border rounded-lg text-sm" /></div>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="p-2.5 border rounded-lg text-sm"><option value="">Tất cả danh mục</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select value={campus} onChange={(e) => setCampus(e.target.value)} className="p-2.5 border rounded-lg text-sm"><option value="">Tất cả Campus/KTX</option><option>KTX Khu A</option><option>KTX Khu B</option><option>ĐH Bách Khoa</option><option>ĐH KHTN</option><option>ĐH Kinh Tế - Luật</option></select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="p-2.5 border rounded-lg text-sm"><option value="">Bán + Đổi</option><option value="false">Bán</option><option value="true">Đổi</option></select>
        <div className="flex gap-2"><input type="number" min="0" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Giá từ" className="w-1/2 p-2.5 border rounded-lg text-sm" /><input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Đến" className="w-1/2 p-2.5 border rounded-lg text-sm" /></div>
        <button className="md:col-span-3 lg:col-span-6 py-2.5 rounded-lg bg-slate-900 text-white font-semibold text-sm">Tìm kiếm</button>
      </form>

      {error && <div className="mt-5 p-4 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
      {loading ? <div className="py-16 text-center">Đang tải...</div> : products.length === 0 ? <div className="mt-6 p-12 text-center bg-white border rounded-xl">Không tìm thấy sản phẩm phù hợp.</div> : <>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{products.map(p => <Link href={`/products/${p.id}`} key={p.id} className="bg-white rounded-xl border overflow-hidden hover:shadow-lg"><div className="h-44 bg-slate-100 relative flex items-center justify-center">{p.imageUrls?.[0] ? <img src={imageUrl(p.imageUrls[0])} alt={p.title} className="w-full h-full object-cover" /> : <Tag className="text-slate-300" />}{p.isExchange && <span className="absolute top-2 left-2 bg-emerald-600 text-white text-xs px-2 py-1 rounded"><RefreshCw className="inline w-3 h-3" /> Đổi</span>}</div><div className="p-4"><div className="text-xs text-slate-400">{p.categoryName}</div><h2 className="font-semibold mt-1 line-clamp-2 min-h-10">{p.title}</h2><div className="mt-2 font-bold text-rose-600">{money(p.price)}</div><div className="mt-3 text-xs text-slate-500 flex gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{p.campusLocation || "Chưa cập nhật"}</span></div><div className="mt-2 text-xs text-amber-500"><Star className="inline w-3 h-3 fill-current" /> {p.sellerTrustScore?.toFixed(1) ?? "-"}</div></div></Link>)}</div>
        <div className="mt-8 flex items-center justify-center gap-3"><button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-4 py-2 border rounded-lg disabled:opacity-40">← Trước</button><span className="text-sm">Trang {page + 1} / {Math.max(totalPages, 1)}</span><button disabled={page + 1 >= totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 border rounded-lg disabled:opacity-40">Sau →</button></div>
      </>}
    </main>
  </div>;
}
