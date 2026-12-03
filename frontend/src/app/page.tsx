"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, MapPin, RefreshCw, PlusCircle, BookOpen, Home as HomeIcon, Laptop, Bike, Activity, Tag, Star } from "lucide-react";
import { Category, Product, getCategories, getProducts, imageUrl } from "@/lib/api";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  Home: HomeIcon,
  Laptop,
  Bike,
  Activity,
};

function money(value?: number | null) {
  return value == null ? "Thỏa thuận" : `${value.toLocaleString("vi-VN")} đ`;
}

export default function Home() {
  const [keyword, setKeyword] = useState("");
  const [campus, setCampus] = useState("");
  const [isExchange, setIsExchange] = useState<boolean | undefined>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProducts() {
    setLoading(true);
    setError("");
    try {
      const result = await getProducts({ keyword, campus, isExchange, page: 0, size: 8, sort: "createdAt,desc" });
      setProducts(result.content);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể tải danh sách sản phẩm");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setCategories([]));
    loadProducts();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="font-bold text-xl text-slate-900">Campus<span className="text-blue-600">Exchange</span></Link>
          <form onSubmit={(e) => { e.preventDefault(); loadProducts(); }} className="flex-1 max-w-xl relative hidden md:block">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm giáo trình, quạt KTX, máy tính..." className="w-full pl-9 pr-4 py-2 rounded-full bg-slate-100 border border-transparent focus:bg-white focus:border-blue-500 focus:outline-none text-sm" />
          </form>
          <Link href="/post" className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"><PlusCircle className="w-4 h-4" />Đăng tin</Link>
        </div>
      </header>
    <div className="flex-1 flex flex-col font-sans">

      <section className="bg-gradient-to-b from-blue-50 to-transparent py-10 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="max-w-3xl">
            <span className="inline-flex px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">Marketplace dành cho sinh viên</span>
            <h1 className="mt-3 text-4xl font-extrabold text-slate-900">Mua bán & trao đổi đồ cũ ngay trong trường</h1>
            <p className="mt-3 text-slate-600">Tìm đồ theo campus/KTX, đăng tin bán hoặc trao đổi và kết nối trực tiếp với sinh viên.</p>
            <form onSubmit={(e) => { e.preventDefault(); loadProducts(); }} className="mt-6 flex gap-2 md:hidden">
              <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Bạn đang tìm gì?" className="flex-1 px-4 py-3 rounded-xl border border-slate-300" />
              <button className="px-4 rounded-xl bg-blue-600 text-white"><Search /></button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2">
              {["", "KTX Khu A", "KTX Khu B", "ĐH Bách Khoa", "ĐH KHTN", "ĐH Kinh Tế - Luật"].map((item) => (
                <button key={item || "all"} onClick={async () => { setCampus(item); setLoading(true); try { const result = await getProducts({ keyword, campus: item, isExchange, page: 0, size: 8, sort: "createdAt,desc" }); setProducts(result.content); } catch (e) { setError(e instanceof Error ? e.message : "Không thể tải danh sách sản phẩm"); } finally { setLoading(false); } }} className={`px-3 py-1.5 rounded-full border text-xs ${campus === item ? "bg-blue-600 text-white border-blue-600" : "bg-white border-slate-200 text-slate-600"}`}>
                  <MapPin className="inline w-3.5 h-3.5 mr-1" />{item || "Tất cả"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4"><h2 className="text-lg font-bold">Danh mục</h2><Link href="/products" className="text-sm text-blue-600">Xem tất cả →</Link></div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {categories.map((cat) => {
              const Icon = iconMap[cat.icon || ""] || Tag;
              return <Link href={`/products?categoryId=${cat.id}`} key={cat.id} className="bg-white p-4 rounded-xl border hover:border-blue-400 flex flex-col items-center text-center"><span className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Icon /></span><span className="mt-2 text-sm font-semibold">{cat.name}</span></Link>;
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-5">
          <button onClick={async () => { setIsExchange(undefined); setLoading(true); try { const result = await getProducts({ keyword, campus, page: 0, size: 8, sort: "createdAt,desc" }); setProducts(result.content); } catch (e) { setError(e instanceof Error ? e.message : "Không thể tải danh sách sản phẩm"); } finally { setLoading(false); } }} className={`px-4 py-2 rounded-lg text-sm font-semibold ${isExchange === undefined ? "bg-slate-900 text-white" : "bg-white border"}`}>Tin mới</button>
          <button onClick={async () => { setIsExchange(true); setLoading(true); try { const result = await getProducts({ keyword, campus, isExchange: true, page: 0, size: 8, sort: "createdAt,desc" }); setProducts(result.content); } catch (e) { setError(e instanceof Error ? e.message : "Không thể tải danh sách sản phẩm"); } finally { setLoading(false); } }} className={`px-4 py-2 rounded-lg text-sm font-semibold ${isExchange === true ? "bg-emerald-600 text-white" : "bg-white border"}`}><RefreshCw className="inline w-4 h-4 mr-1" />Đổi đồ</button>
          <Link href="/products" className="ml-auto px-4 py-2 bg-white border rounded-lg text-sm font-semibold">Tìm kiếm nâng cao</Link>
        </div>

        {error && <div className="p-4 mb-5 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
        {loading ? <div className="py-16 text-center text-slate-500">Đang tải sản phẩm...</div> : products.length === 0 ? <div className="py-16 text-center bg-white rounded-xl border">Chưa có sản phẩm phù hợp.</div> : <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((item) => <Link href={`/products/${item.id}`} key={item.id} className="bg-white rounded-xl border overflow-hidden hover:shadow-lg transition-shadow">
            <div className="h-44 bg-slate-100 relative flex items-center justify-center overflow-hidden">
              {item.imageUrls?.[0] ? <img src={imageUrl(item.imageUrls[0])} alt={item.title} className="w-full h-full object-cover" /> : <Tag className="w-10 h-10 text-slate-300" />}
              {item.isExchange && <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[11px] font-bold px-2 py-1 rounded">ĐỔI ĐỒ</span>}
            </div>
            <div className="p-4"><div className="text-xs text-slate-400">{item.categoryName}</div><h3 className="mt-1 font-semibold line-clamp-2 min-h-10">{item.title}</h3><div className="mt-2 text-lg font-bold text-rose-600">{money(item.price)}</div><div className="mt-3 pt-3 border-t text-xs text-slate-500 flex justify-between"><span className="truncate mr-2"><MapPin className="inline w-3 h-3" /> {item.campusLocation || "Chưa cập nhật"}</span><span className="text-amber-500"><Star className="inline w-3 h-3 fill-current" /> {item.sellerTrustScore?.toFixed(1) ?? "-"}</span></div></div>
          </Link>)}
        </div>}
      </main>
    </div>
    </div>
  );
}
