"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ImagePlus, X, RefreshCw } from "lucide-react";
import { Category, createProduct, getCategories, uploadImage, imageUrl } from "@/lib/api";

export default function PostPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [isExchange, setIsExchange] = useState(false);
  const [exchangeTarget, setExchangeTarget] = useState("");
  const [itemCondition, setItemCondition] = useState("Còn tốt");
  const [campusLocation, setCampusLocation] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { getCategories().then(setCategories).catch(e => setError(e.message)); }, []);

  async function handleImages(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, 6 - imageUrls.length);
    if (!files.length) return;
    setUploading(true); setError("");
    try {
      const urls: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) throw new Error("Chỉ được chọn file hình ảnh");
        if (file.size > 10 * 1024 * 1024) throw new Error("Mỗi ảnh tối đa 10MB");
        const result = await uploadImage(file);
        urls.push(result.url);
      }
      setImageUrls(prev => [...prev, ...urls]);
    } catch (e) { setError(e instanceof Error ? e.message : "Upload ảnh thất bại"); }
    finally { setUploading(false); e.target.value = ""; }
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setMessage("");
    if (!categoryId) return setError("Vui lòng chọn danh mục");
    if (isExchange && !exchangeTarget.trim()) return setError("Vui lòng nhập món đồ muốn đổi");
    setSubmitting(true);
    try {
      await createProduct({ title, description, price: price ? Number(price) : null, isExchange, exchangeTarget: isExchange ? exchangeTarget : null, itemCondition, campusLocation, categoryId: Number(categoryId), imageUrls });
      setMessage("Đăng tin thành công. Bạn có thể vào Chợ đồ cũ để xem bài đăng.");
      setTitle(""); setDescription(""); setPrice(""); setExchangeTarget(""); setCampusLocation(""); setImageUrls([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Đăng tin thất bại. Hãy kiểm tra bạn đã đăng nhập chưa."); }
    finally { setSubmitting(false); }
  }

  return <div className="min-h-screen bg-slate-50"><header className="bg-white border-b"><div className="max-w-4xl mx-auto px-4 h-16 flex items-center"><Link href="/" className="text-sm font-semibold"><ArrowLeft className="inline w-4 h-4 mr-1" /> Trang chủ</Link></div></header><main className="max-w-4xl mx-auto px-4 py-8"><div className="bg-white border rounded-2xl p-6 md:p-8"><h1 className="text-2xl font-bold">Đăng tin bán / đổi đồ</h1><p className="mt-1 text-sm text-slate-500">Điền đầy đủ thông tin để sinh viên khác dễ tìm thấy món đồ của bạn.</p>{error && <div className="mt-5 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}{message && <div className="mt-5 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">{message}</div>}<form onSubmit={submit} className="mt-6 space-y-5"><div><label className="block text-sm font-semibold mb-1">Tên món đồ *</label><input required value={title} onChange={e => setTitle(e.target.value)} className="w-full p-3 border rounded-lg" placeholder="Ví dụ: Giáo trình Cấu trúc dữ liệu" /></div><div className="grid md:grid-cols-2 gap-4"><div><label className="block text-sm font-semibold mb-1">Danh mục *</label><select required value={categoryId} onChange={e => setCategoryId(e.target.value)} className="w-full p-3 border rounded-lg"><option value="">Chọn danh mục</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div><div><label className="block text-sm font-semibold mb-1">Tình trạng</label><select value={itemCondition} onChange={e => setItemCondition(e.target.value)} className="w-full p-3 border rounded-lg"><option>Mới 100%</option><option>Mới 95%</option><option>Còn tốt</option><option>Đã qua sử dụng</option></select></div></div><div className="grid md:grid-cols-2 gap-4"><div><label className="block text-sm font-semibold mb-1">Giá bán (VNĐ)</label><input type="number" min="0" value={price} onChange={e => setPrice(e.target.value)} className="w-full p-3 border rounded-lg" placeholder="Để trống nếu thỏa thuận" /></div><div><label className="block text-sm font-semibold mb-1">Campus / KTX</label><input value={campusLocation} onChange={e => setCampusLocation(e.target.value)} className="w-full p-3 border rounded-lg" placeholder="Ví dụ: KTX Khu A" /></div></div><label className="flex items-center gap-2 p-3 rounded-lg border cursor-pointer"><input type="checkbox" checked={isExchange} onChange={e => setIsExchange(e.target.checked)} /><RefreshCw className="w-4 h-4 text-emerald-600" /><span className="text-sm font-semibold">Tôi muốn trao đổi (Barter)</span></label>{isExchange && <div><label className="block text-sm font-semibold mb-1">Muốn đổi lấy *</label><input required value={exchangeTarget} onChange={e => setExchangeTarget(e.target.value)} className="w-full p-3 border rounded-lg" placeholder="Ví dụ: Giáo trình Cơ sở dữ liệu" /></div>}<div><label className="block text-sm font-semibold mb-1">Mô tả</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={5} className="w-full p-3 border rounded-lg" placeholder="Mô tả tình trạng, phụ kiện, cách giao nhận..." /></div><div><label className="block text-sm font-semibold mb-2">Ảnh sản phẩm (tối đa 6 ảnh, 10MB/ảnh)</label><div className="flex flex-wrap gap-3">{imageUrls.map((url, i) => <div key={url} className="relative w-24 h-24"><img src={url.startsWith("http") ? url : imageUrl(url)} alt="" className="w-full h-full object-cover rounded-lg border" /><button type="button" onClick={() => setImageUrls(prev => prev.filter((_, index) => index !== i))} className="absolute -right-2 -top-2 bg-red-600 text-white rounded-full p-1"><X className="w-3 h-3" /></button></div>)}{imageUrls.length < 6 && <label className="w-24 h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-slate-400 cursor-pointer"><ImagePlus /><span className="text-xs mt-1">Thêm ảnh</span><input type="file" accept="image/*" multiple hidden onChange={handleImages} /></label>}</div>{uploading && <p className="mt-2 text-sm text-blue-600">Đang upload ảnh...</p>}</div><button disabled={submitting || uploading} className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50">{submitting ? "Đang đăng..." : "Đăng tin"}</button></form></div></main></div>;
}
