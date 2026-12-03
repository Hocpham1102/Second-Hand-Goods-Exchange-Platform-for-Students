"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { RequireAuth } from "@/components/auth/AuthProvider";
import { Notice } from "@/components/ui";
import { api, errorMessage, json } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { Product } from "@/lib/types";

export default function PostPage() {
  return (
    <main className="page-wrap max-w-3xl">
      <h1 className="text-2xl font-bold">Đăng món đồ của bạn</h1>
      <p className="mb-6 mt-2 text-sm text-slate-500">
        Bổ sung vào kho cá nhân để bán hoặc dùng trong đề nghị đổi đồ.
      </p>
      <RequireAuth>
        <PostForm />
      </RequireAuth>
    </main>
  );
}
function PostForm() {
  const categories = useApi<{ id: number; name: string }[]>("/categories");
  const router = useRouter();
  const [exchange, setExchange] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const images: string[] = [];
      const files = form
        .getAll("images")
        .filter((file): file is File => file instanceof File && file.size > 0);
      if (files.length > 5) throw new Error("Chỉ chọn tối đa 5 ảnh.");
      for (const file of files) {
        if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024)
          throw new Error("Mỗi ảnh phải có dung lượng tối đa 10 MB.");
        const upload = new FormData();
        upload.set("file", file);
        const result = await api<{ url: string }>("/upload", {
          method: "POST",
          body: upload,
        });
        images.push(result.url);
      }
      const price = String(form.get("price") || "");
      const product = await api<Product>("/products", {
        method: "POST",
        body: json({
          title: form.get("title"),
          description: form.get("description"),
          price: price ? Number(price) : null,
          categoryId: Number(form.get("categoryId")),
          isExchange: exchange,
          exchangeTarget: form.get("exchangeTarget"),
          itemCondition: form.get("itemCondition"),
          campusLocation: form.get("campusLocation"),
          imageUrls: images,
        }),
      });
      router.push(`/products/${product.id}`);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="panel space-y-5">
      {error && <Notice>{error}</Notice>}
      <label className="field-label">
        Tên món đồ
        <input
          name="title"
          required
          maxLength={255}
          className="field"
          placeholder="Ví dụ: Giáo trình Cơ sở dữ liệu"
        />
      </label>
      <label className="field-label">
        Mô tả
        <textarea
          name="description"
          rows={4}
          maxLength={5000}
          className="field"
          placeholder="Tình trạng sử dụng, lỗi nếu có, phụ kiện đi kèm…"
        />
      </label>
      {categories.error && (
        <Notice>
          {categories.error}
          <button
            type="button"
            onClick={categories.reload}
            className="ml-2 underline"
          >
            Thử lại
          </button>
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">
          Danh mục
          <select name="categoryId" required className="field" defaultValue="">
            <option disabled value="">
              {categories.loading ? "Đang tải…" : "Chọn danh mục"}
            </option>
            {categories.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field-label">
          Tình trạng
          <input
            name="itemCondition"
            required
            maxLength={255}
            className="field"
            placeholder="Ví dụ: Còn tốt 95%"
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={exchange}
          onChange={(event) => setExchange(event.target.checked)}
        />
        Tôi nhận đề nghị đổi đồ
      </label>
      {exchange && (
        <label className="field-label">
          Món đồ mong muốn nhận
          <input
            name="exchangeTarget"
            maxLength={255}
            className="field"
            placeholder="Ví dụ: Giáo trình môn khác, dụng cụ học tập…"
          />
        </label>
      )}
      <label className="field-label">
        Giá bán (đồng)
        {exchange && (
          <span className="font-normal text-slate-500">
            {" "}
            · Để trống nếu chỉ trao đổi
          </span>
        )}
        <input
          name="price"
          type="number"
          min="0"
          max="9999999999.99"
          step="0.01"
          required={!exchange}
          className="field"
        />
      </label>
      <label className="field-label">
        Khu vực / địa điểm giao nhận
        <input
          name="campusLocation"
          required
          maxLength={255}
          className="field"
          placeholder="Sảnh KTX Khu A, thư viện trường…"
        />
      </label>
      <label className="field-label">
        Ảnh món đồ
        <input
          name="images"
          type="file"
          accept="image/*"
          multiple
          className="field"
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          Tối đa 5 ảnh, mỗi ảnh không quá 10 MB.
        </span>
      </label>
      <button
        disabled={busy || !categories.data?.length}
        className="btn-primary w-full"
      >
        {busy ? "Đang tải ảnh và đăng tin…" : "Đăng món đồ"}
      </button>
    </form>
  );
}
