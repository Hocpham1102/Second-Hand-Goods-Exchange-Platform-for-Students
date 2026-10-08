export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(/\/$/, "");

export type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
};

export type Product = {
  id: number;
  title: string;
  description?: string | null;
  price?: number | null;
  isExchange: boolean;
  exchangeTarget?: string | null;
  itemCondition?: string | null;
  status: string;
  campusLocation?: string | null;
  imageUrls: string[];
  viewCount: number;
  sellerId: number;
  sellerName: string;
  sellerTrustScore?: number | null;
  categoryId: number;
  categoryName: string;
  createdAt: string;
};

export type PageResult<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token") || localStorage.getItem("accessToken");
}

export function imageUrl(path?: string | null) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status})`);
  }
  return body.data;
}

export async function getCategories() {
  return request<Category[]>("/api/v1/categories");
}

export async function getProducts(params: Record<string, string | number | boolean | null | undefined> = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  return request<PageResult<Product>>(`/api/v1/products?${search.toString()}`);
}

export async function getProduct(id: number) {
  return request<Product>(`/api/v1/products/${id}`);
}

export async function createProduct(payload: object) {
  return request<Product>("/api/v1/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function uploadImage(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return request<{ url: string }>("/api/v1/upload", {
    method: "POST",
    body: formData,
  });
}
