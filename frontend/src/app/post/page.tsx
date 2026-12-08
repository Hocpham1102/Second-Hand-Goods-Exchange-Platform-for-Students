"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ImagePlus, MapPin, Sparkles, Upload, X } from "lucide-react";
import { RequireAuth, useAuth } from "@/components/auth/AuthProvider";
import { Notice } from "@/components/ui";
import {
  createProduct,
  errorMessage,
  imageUrl,
  updateProduct,
  uploadImage,
} from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { Product } from "@/lib/types";

interface NewFilePreview {
  id: string;
  file: File;
  previewUrl: string;
}

const CONDITION_PRESETS = ["Mới 100%", "Mới 95%", "Còn tốt", "Đã qua sử dụng"];
const LOCATION_PRESETS = [
  "Sảnh KTX Khu A",
  "Sảnh KTX Khu B",
  "Thư viện ĐH Bách Khoa",
  "Khuôn viên ĐH KHTN",
  "ĐH Kinh Tế - Luật",
];

export default function PostPage() {
  return (
    <Suspense
      fallback={
        <main className="page-wrap max-w-3xl">
          <p className="py-12 text-center text-slate-500">Đang tải biểu mẫu…</p>
        </main>
      }
    >
      <PostPageContent />
    </Suspense>
  );
}

function PostPageContent() {
  const searchParams = useSearchParams();
  const editParam = searchParams.get("edit");
  const editId = editParam && /^\d+$/.test(editParam.trim()) ? editParam.trim() : null;

  return (
    <main className="page-wrap max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {editId ? "Chỉnh sửa tin đăng" : "Đăng món đồ của bạn"}
      </h1>
      <p className="mb-6 mt-1.5 text-sm text-slate-500">
        {editId
          ? "Cập nhật thông tin món đồ đang ở trạng thái sẵn sàng."
          : "Bổ sung vào kho cá nhân để bán hoặc dùng trong đề nghị đổi đồ."}
      </p>
      <RequireAuth
        title="Đăng nhập để đăng tin đồ cũ"
        description="Dùng MSSV để đăng bán, trao đổi đồ dùng hoặc cập nhật món đồ trong kho cá nhân."
      >
        <PostFormLoader key={editId || "new"} editId={editId} />
      </RequireAuth>
    </main>
  );
}

function PostFormLoader({ editId }: { editId: string | null }) {
  const { user } = useAuth();
  const categories = useApi<{ id: number; name: string }[]>("/categories");
  const existingProduct = useApi<Product>(editId ? `/products/${editId}` : null);

  if (editId && existingProduct.loading) {
    return (
      <p role="status" className="py-12 text-center text-slate-500">
        Đang tải thông tin bài đăng…
      </p>
    );
  }

  if (editId && existingProduct.error) {
    return (
      <Notice>
        {existingProduct.error}
        <button type="button" onClick={existingProduct.reload} className="ml-2 underline">
          Thử lại
        </button>
      </Notice>
    );
  }

  if (editId && existingProduct.data) {
    if (user && existingProduct.data.sellerId !== user.id) {
      return (
        <div className="space-y-4">
          <Notice>Bạn không có quyền chỉnh sửa tin đăng của người khác.</Notice>
          <Link href={`/products/${editId}`} className="btn-secondary">
            ← Quay lại trang sản phẩm
          </Link>
        </div>
      );
    }

    if (existingProduct.data.status !== "AVAILABLE") {
      return (
        <div className="space-y-4">
          <Notice>
            Chỉ có thể chỉnh sửa tin đăng đang ở trạng thái Sẵn sàng.
          </Notice>
          <Link href="/inventory" className="btn-secondary">
            ← Quay lại kho đồ
          </Link>
        </div>
      );
    }
  }

  return (
    <PostForm
      key={existingProduct.data ? `edit-${existingProduct.data.id}` : "new"}
      editId={editId}
      initialProduct={existingProduct.data ?? null}
      categories={categories}
    />
  );
}

function PostForm({
  editId,
  initialProduct,
  categories,
}: {
  editId: string | null;
  initialProduct: Product | null;
  categories: {
    data: { id: number; name: string }[] | undefined;
    error: string | undefined;
    loading: boolean;
    reload: () => void;
  };
}) {
  const uid = useId();
  const router = useRouter();
  const [title, setTitle] = useState(initialProduct?.title ?? "");
  const [description, setDescription] = useState(initialProduct?.description ?? "");
  const [categoryId, setCategoryId] = useState(
    initialProduct ? String(initialProduct.categoryId) : "",
  );
  const [itemCondition, setItemCondition] = useState(
    initialProduct?.itemCondition ?? "",
  );
  const [exchange, setExchange] = useState(initialProduct?.isExchange ?? true);
  const [exchangeTarget, setExchangeTarget] = useState(
    initialProduct?.exchangeTarget ?? "",
  );
  const [price, setPrice] = useState(
    initialProduct?.price == null ? "" : String(initialProduct.price),
  );
  const [campusLocation, setCampusLocation] = useState(
    initialProduct?.campusLocation ?? "",
  );
  const [existingImages, setExistingImages] = useState<string[]>(
    initialProduct?.imageUrls ?? [],
  );
  const [newFiles, setNewFiles] = useState<NewFilePreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const previewUrlsRef = useRef<string[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    previewUrlsRef.current = newFiles.map((item) => item.previewUrl);
  }, [newFiles]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function addSelectedFiles(files: File[]) {
    const selected = files.filter((file) => file.size > 0);
    if (!selected.length) return;

    setError("");
    const totalCount = existingImages.length + newFiles.length + selected.length;
    if (totalCount > 5) {
      setError("Chỉ chọn tối đa 5 ảnh.");
      return;
    }

    const validPreviews: NewFilePreview[] = [];
    for (const file of selected) {
      if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
        validPreviews.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        setError("Mỗi ảnh phải là tệp hình ảnh có dung lượng tối đa 10 MB.");
        return;
      }
      validPreviews.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setNewFiles((prev) => [...prev, ...validPreviews]);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    addSelectedFiles(selected);
  }

  function handleDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (existingImages.length + newFiles.length >= 5) return;
    addSelectedFiles(Array.from(event.dataTransfer.files || []));
  }

  function removeExistingImage(index: number) {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== index));
  }

  function removeNewFile(id: string) {
    setNewFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (existingImages.length + newFiles.length > 5) {
        throw new Error("Chỉ chọn tối đa 5 ảnh.");
      }

      const uploadedUrls: string[] = [];
      for (const item of newFiles) {
        if (
          !item.file.type.startsWith("image/") ||
          item.file.size > 10 * 1024 * 1024
        ) {
          throw new Error("Mỗi ảnh phải có dung lượng tối đa 10 MB.");
        }
        const uploaded = await uploadImage(item.file);
        uploadedUrls.push(uploaded.url);
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        price: price.trim() === "" ? null : Number(price),
        categoryId: Number(categoryId),
        isExchange: exchange,
        exchangeTarget: exchange ? exchangeTarget.trim() : null,
        itemCondition: itemCondition.trim() || null,
        campusLocation: campusLocation.trim() || null,
        imageUrls: [...existingImages, ...uploadedUrls],
      };

      if (editId) {
        await updateProduct(editId, payload);
        router.push(`/products/${editId}`);
      } else {
        const product = await createProduct(payload);
        router.push(`/products/${product.id}`);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const parsedPrice = price.trim() === "" ? null : Number(price);
  const pricePreview =
    parsedPrice == null || Number.isNaN(parsedPrice)
      ? exchange
        ? "Chỉ trao đổi (không đặt giá bán)"
        : "Nhập giá bán bằng đồng"
      : parsedPrice === 0
        ? "0 đ (Tặng / Miễn phí)"
        : `${parsedPrice.toLocaleString("vi-VN")} đ`;

  const totalImages = existingImages.length + newFiles.length;

  return (
    <form onSubmit={submit} className="panel space-y-5">
      {error && <Notice>{error}</Notice>}

      <div>
        <label htmlFor={`${uid}-title`} className="field-label">
          Tên món đồ <span className="text-rose-500">*</span>
        </label>
        <input
          id={`${uid}-title`}
          name="title"
          required
          maxLength={255}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="field"
          placeholder="Ví dụ: Giáo trình Cơ sở dữ liệu"
        />
      </div>

      <div>
        <label htmlFor={`${uid}-description`} className="field-label">
          Mô tả
        </label>
        <textarea
          id={`${uid}-description`}
          name="description"
          rows={4}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="field"
          placeholder="Tình trạng sử dụng, lỗi nếu có, phụ kiện đi kèm…"
        />
      </div>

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
        <div>
          <label htmlFor={`${uid}-category`} className="field-label">
            Danh mục <span className="text-rose-500">*</span>
          </label>
          <select
            id={`${uid}-category`}
            name="categoryId"
            required
            className="field"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option disabled value="">
              {categories.loading ? "Đang tải…" : "Chọn danh mục"}
            </option>
            {categories.data?.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${uid}-condition`} className="field-label">
            Tình trạng <span className="text-rose-500">*</span>
          </label>
          <input
            id={`${uid}-condition`}
            name="itemCondition"
            required
            maxLength={255}
            value={itemCondition}
            onChange={(e) => setItemCondition(e.target.value)}
            className="field"
            placeholder="Ví dụ: Còn tốt 95%"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CONDITION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setItemCondition(preset)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  itemCondition === preset
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                }`}
              >
                <Sparkles size={10} />
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <label
          htmlFor={`${uid}-exchange`}
          className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800"
        >
          <input
            id={`${uid}-exchange`}
            name="isExchange"
            type="checkbox"
            checked={exchange}
            onChange={(event) => setExchange(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Tôi nhận đề nghị đổi đồ (Barter)
        </label>

        {exchange && (
          <div>
            <label htmlFor={`${uid}-exchangeTarget`} className="field-label">
              Món đồ mong muốn nhận <span className="text-rose-500">*</span>
            </label>
            <input
              id={`${uid}-exchangeTarget`}
              name="exchangeTarget"
              required={exchange}
              maxLength={255}
              value={exchangeTarget}
              onChange={(e) => setExchangeTarget(e.target.value)}
              className="field"
              placeholder="Ví dụ: Giáo trình môn khác, dụng cụ học tập…"
            />
          </div>
        )}
      </div>

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor={`${uid}-price`} className="field-label">
            Giá bán (đồng){!exchange && <span className="text-rose-500"> *</span>}
            {exchange && (
              <span className="font-normal text-slate-500">
                {" "}
                · Để trống nếu chỉ trao đổi
              </span>
            )}
          </label>
          <span className="text-xs font-semibold text-rose-600 tabular-nums">
            Hiển thị: {pricePreview}
          </span>
        </div>
        <input
          id={`${uid}-price`}
          name="price"
          type="number"
          min="0"
          max="9999999999.99"
          step="1000"
          required={!exchange}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Ví dụ: 50000"
          className="field tabular-nums"
        />
      </div>

      <div>
        <label htmlFor={`${uid}-campus`} className="field-label">
          Khu vực / địa điểm giao nhận <span className="text-rose-500">*</span>
        </label>
        <input
          id={`${uid}-campus`}
          name="campusLocation"
          required
          maxLength={255}
          value={campusLocation}
          onChange={(e) => setCampusLocation(e.target.value)}
          className="field"
          placeholder="Sảnh KTX Khu A, thư viện trường…"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {LOCATION_PRESETS.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setCampusLocation(loc)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                campusLocation === loc
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
              }`}
            >
              <MapPin size={10} />
              {loc}
            </button>
          ))}
        </div>
      </div>

      {/* Styled Upload Dropzone */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="field-label">Ảnh món đồ</span>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {totalImages}/5 ảnh
          </span>
        </div>

        <label
          htmlFor={`${uid}-images`}
          onDragOver={(e) => {
            e.preventDefault();
            if (totalImages < 5) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
            totalImages >= 5
              ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
              : isDragging
                ? "cursor-pointer border-blue-500 bg-blue-50/70"
                : "cursor-pointer border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/30"
          }`}
        >
          <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs border border-slate-200">
            {totalImages === 0 ? <ImagePlus size={22} /> : <Upload size={22} />}
          </span>
          <span className="text-sm font-semibold text-slate-700">
            {totalImages >= 5
              ? "Đã đạt tối đa 5 ảnh"
              : "Nhấn để chọn ảnh hoặc kéo thả vào đây"}
          </span>
          <span className="mt-1 text-xs text-slate-500">
            PNG, JPG, WEBP · Tối đa 5 ảnh, mỗi ảnh không quá 10 MB
          </span>
          <input
            id={`${uid}-images`}
            name="images"
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileChange}
            disabled={totalImages >= 5}
            className="sr-only"
          />
        </label>

        {totalImages > 0 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {existingImages.map((url, idx) => (
              <div
                key={`existing-${url}-${idx}`}
                className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
              >
                <Image
                  src={imageUrl(url)}
                  alt={`Ảnh đã tải ${idx + 1}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeExistingImage(idx)}
                  aria-label="Xóa ảnh"
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition-colors hover:bg-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            {newFiles.map((item, idx) => (
              <div
                key={item.id}
                className="relative aspect-square overflow-hidden rounded-xl border border-blue-200 bg-slate-100"
              >
                <Image
                  src={item.previewUrl}
                  alt={`Ảnh xem trước ${idx + 1}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeNewFile(item.id)}
                  aria-label="Xóa ảnh xem trước"
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white transition-colors hover:bg-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={busy || !categories.data?.length}
        className="btn-primary w-full py-3"
      >
        {busy
          ? editId
            ? "Đang cập nhật tin…"
            : "Đang tải ảnh và đăng tin…"
          : editId
            ? "Lưu thay đổi"
            : "Đăng món đồ"}
      </button>
    </form>
  );
}
