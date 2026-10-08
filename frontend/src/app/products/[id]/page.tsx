"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Star, RefreshCw, Eye } from "lucide-react";
import { useParams } from "next/navigation";
import { Product, getProduct, imageUrl } from "@/lib/api";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { if (params.id) getProduct(Number(params.id)).then(setProduct).catch(e => setError(e.message)); }, [params.id]);

  if (error) return <div className="p-10 text-center text-red-600">{error}</div>;
  if (!product) return <div className="p-10 text-center">Đang tải...</div>;

  return <div className="min-h-screen bg-slate-50"><header className="bg-white border-b"><div className="max-w-6xl mx-auto px-4 h-16 flex items-center"><Link href="/products" className="text-sm font-semibold"><ArrowLeft className="inline w-4 h-4 mr-1" /> Quay lại chợ đồ cũ</Link></div></header><main className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-2 gap-8"><div className="bg-white rounded-2xl border overflow-hidden"><div className="aspect-square bg-slate-100 flex items-center justify-center">{product.imageUrls?.[0] ? <img src={imageUrl(product.imageUrls[0])} alt={product.title} className="w-full h-full object-contain" /> : <span className="text-slate-400">Chưa có ảnh</span>}</div>{product.imageUrls?.length > 1 && <div className="p-3 flex gap-2 overflow-x-auto">{product.imageUrls.map((url, i) => <img key={i} src={imageUrl(url)} alt="" className="w-20 h-20 object-cover rounded-lg border" />)}</div>}</div><div><span className="text-xs text-blue-600 font-semibold">{product.categoryName}</span><h1 className="mt-2 text-3xl font-extrabold text-slate-900">{product.title}</h1><div className="mt-4 text-2xl font-bold text-rose-600">{product.price == null ? "Thỏa thuận" : `${product.price.toLocaleString("vi-VN")} đ`}</div>{product.isExchange && <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-800"><RefreshCw className="inline w-4 h-4 mr-1" /><strong>Muốn đổi:</strong> {product.exchangeTarget}</div>}<div className="mt-6 space-y-3 text-sm text-slate-600"><p><strong>Tình trạng:</strong> {product.itemCondition || "Chưa cập nhật"}</p><p><MapPin className="inline w-4 h-4 mr-1" /><strong>Khu vực:</strong> {product.campusLocation || "Chưa cập nhật"}</p><p><Eye className="inline w-4 h-4 mr-1" />{product.viewCount} lượt xem</p></div><div className="mt-6 p-4 bg-white border rounded-xl"><h2 className="font-bold">Người đăng</h2><p className="mt-2 font-semibold">{product.sellerName}</p><p className="text-sm text-amber-500"><Star className="inline w-4 h-4 fill-current" /> {product.sellerTrustScore?.toFixed(1) ?? "Chưa có điểm"}</p></div><div className="mt-6"><h2 className="font-bold">Mô tả</h2><p className="mt-2 whitespace-pre-wrap text-slate-600 leading-7">{product.description || "Người bán chưa thêm mô tả."}</p></div></div></main></div>;
}
