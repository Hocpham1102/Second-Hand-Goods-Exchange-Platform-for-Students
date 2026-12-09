import type { Product, Report } from "./types";

export type { Product, Report };

export const AUTH_TOKEN_KEY = "campus-token";
export const AUTH_EVENT = "campus-auth";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AuthUser {
  token?: string | null;
  type?: string;
  id: number;
  studentCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
  role: string;
  status: string;
  isVerified: boolean;
  universityName?: string | null;
  campus?: string | null;
  trustScore: number | null;
}

export interface UserProfile {
  id: number;
  studentCode: string;
  email?: string | null;
  fullName: string;
  phone?: string | null;
  universityName?: string | null;
  campus?: string | null;
  avatarUrl?: string | null;
  trustScore: number | null;
  role: string;
  status: string;
  isVerified: boolean;
  createdAt?: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  verifiedUsers: number;
  totalProducts: number;
}

export interface AdminUser {
  id: number;
  studentCode: string;
  email?: string | null;
  fullName: string;
  phone?: string | null;
  universityName?: string | null;
  campus?: string | null;
  trustScore: number | null;
  role: string;
  status: string;
  isVerified: boolean;
  productCount: number;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  number: number;
  size?: number;
  totalPages: number;
  totalElements: number;
  first?: boolean;
  last?: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
}

export interface ProductPayload {
  title: string;
  description?: string | null;
  price: number | null;
  isExchange: boolean;
  exchangeTarget?: string | null;
  itemCondition?: string | null;
  campusLocation?: string | null;
  categoryId: number;
  imageUrls: string[];
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function clearAuthToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function json(data: unknown): string {
  return JSON.stringify(data);
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return "Không thể xử lý yêu cầu. Vui lòng thử lại.";
}

const inflightGets = new Map<string, Promise<ApiResponse<unknown>>>();

export function getApiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
  if (!raw) return "/api/v1";
  if (/^https?:\/\//i.test(raw) && !/\/api\/v1$/i.test(raw)) {
    return `${raw}/api/v1`;
  }
  return raw;
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);
  const token = getAuthToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const canDedupe = method === "GET" && !options.signal && !options.body;
  const dedupKey = canDedupe ? `${token || ""}:${path}` : "";

  if (canDedupe) {
    const existing = inflightGets.get(dedupKey);
    if (existing) {
      return existing as Promise<ApiResponse<T>>;
    }
  }

  const exec = (async (): Promise<ApiResponse<T>> => {
    let response: Response;
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    try {
      response = await fetch(
        `${getApiBase()}${normalizedPath}`,
        { ...options, headers, cache: "no-store" },
      );
    } catch {
      throw new ApiError("Không kết nối được máy chủ. Vui lòng thử lại.", 0);
    }

    const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;
    if (!response.ok || !body?.success) {
      if (
        response.status === 401 &&
        typeof window !== "undefined" &&
        localStorage.getItem(AUTH_TOKEN_KEY) === token
      ) {
        clearAuthToken();
      }
      const details =
        body?.data && typeof body.data === "object"
          ? Object.values(body.data).join(". ")
          : "";
      throw new ApiError(
        details ||
          body?.message ||
          (response.status === 401 || response.status === 403
            ? "Vui lòng đăng nhập hoặc kiểm tra quyền truy cập."
            : "Không thể xử lý yêu cầu. Vui lòng thử lại."),
        response.status,
      );
    }
    return body;
  })();

  if (canDedupe) {
    inflightGets.set(dedupKey, exec as Promise<ApiResponse<unknown>>);
    exec.finally(() => {
      if (inflightGets.get(dedupKey) === exec) {
        inflightGets.delete(dedupKey);
      }
    }).catch(() => {});
  }

  return exec;
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await request<T>(path, options);
  return res.data;
}

export function imageUrl(path?: string | null): string {
  if (!path) return "";
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const originBase = getApiBase().replace(/\/api\/v1$/i, "").replace(/\/+$/, "");
  if (/^https?:\/\//i.test(originBase)) {
    return `${originBase}${normalizedPath}`;
  }
  return normalizedPath;
}

export async function getCategories(): Promise<Category[]> {
  return api<Category[]>("/categories");
}

export const categoryApi = {
  list: () => request<Category[]>("/categories"),
  create: (data: { name: string; slug?: string; description?: string; icon?: string }) =>
    request<Category>("/categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (id: number, data: { name: string; slug?: string; description?: string; icon?: string }) =>
    request<Category>(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  remove: (id: number) =>
    request<void>(`/categories/${id}`, {
      method: "DELETE",
    }),
};

export async function getProducts(params?: {
  keyword?: string;
  categoryId?: string | number;
  sellerId?: string | number;
  campus?: string;
  isExchange?: boolean;
  minPrice?: string | number;
  maxPrice?: string | number;
  page?: number;
  size?: number;
  sort?: string;
}): Promise<PageResponse<Product>> {
  const searchParams = new URLSearchParams();
  if (params?.keyword?.trim()) searchParams.set("keyword", params.keyword.trim());
  if (params?.categoryId !== undefined && params.categoryId !== "") {
    searchParams.set("categoryId", String(params.categoryId));
  }
  if (params?.sellerId !== undefined && params.sellerId !== "") {
    searchParams.set("sellerId", String(params.sellerId));
  }
  if (params?.campus?.trim()) searchParams.set("campus", params.campus.trim());
  if (params?.isExchange !== undefined) {
    searchParams.set("isExchange", String(params.isExchange));
  }
  if (params?.minPrice !== undefined && params.minPrice !== "") {
    searchParams.set("minPrice", String(params.minPrice));
  }
  if (params?.maxPrice !== undefined && params.maxPrice !== "") {
    searchParams.set("maxPrice", String(params.maxPrice));
  }
  if (params?.page !== undefined) searchParams.set("page", String(params.page));
  if (params?.size !== undefined) searchParams.set("size", String(params.size));
  if (params?.sort) searchParams.set("sort", params.sort);
  const query = searchParams.toString();
  return api<PageResponse<Product>>(`/products${query ? `?${query}` : ""}`);
}

export async function getProductById(id: string | number): Promise<Product> {
  return api<Product>(`/products/${id}`);
}

export async function createProduct(payload: ProductPayload): Promise<Product> {
  return api<Product>("/products", {
    method: "POST",
    body: json(payload),
  });
}

export async function updateProduct(
  id: string | number,
  payload: ProductPayload,
): Promise<Product> {
  return api<Product>(`/products/${id}`, {
    method: "PUT",
    body: json(payload),
  });
}

export async function deleteProduct(id: string | number): Promise<void> {
  await api<void>(`/products/${id}`, { method: "DELETE" });
}

export async function uploadImage(file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.set("file", file);
  return api<{ url: string }>("/upload", {
    method: "POST",
    body: form,
  });
}

export const authApi = {
  login: async (credentials: { studentCode: string; password: string }) => {
    return request<AuthUser>("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
  },

  register: async (data: {
    studentCode: string;
    password: string;
    fullName: string;
    email?: string;
    phone?: string;
    universityName?: string;
    campus?: string;
  }) => {
    return request<AuthUser>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getMe: async () => {
    return request<AuthUser>("/auth/me");
  },
};

export const userApi = {
  getProfile: async () => {
    return request<UserProfile>("/users/me");
  },

  updateProfile: async (data: {
    fullName: string;
    email?: string;
    phone?: string;
    universityName?: string;
    campus?: string;
    avatarUrl?: string;
  }) => {
    return request<UserProfile>("/users/me", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    return request<null>("/users/me/password", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
};

export const adminApi = {
  getStats: async () => {
    return request<AdminStats>("/admin/stats");
  },

  getUsers: async (params?: {
    keyword?: string;
    status?: string;
    role?: string;
    page?: number;
    size?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.keyword) searchParams.append("keyword", params.keyword);
    if (params?.status) searchParams.append("status", params.status);
    if (params?.role) searchParams.append("role", params.role);
    if (params?.page !== undefined) searchParams.append("page", params.page.toString());
    if (params?.size !== undefined) searchParams.append("size", params.size.toString());

    return request<PageResponse<AdminUser>>(`/admin/users?${searchParams.toString()}`);
  },

  updateUserStatus: async (userId: number, status: "ACTIVE" | "LOCKED", reason?: string) => {
    return request<AdminUser>(`/admin/users/${userId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, reason }),
    });
  },

  toggleVerifyUser: async (userId: number) => {
    return request<AdminUser>(`/admin/users/${userId}/verify`, {
      method: "PUT",
    });
  },
};

export interface ChatConversation {
  id: number;
  otherUserId: number;
  otherUserName: string;
  otherAvatarUrl: string | null;
  productId: number | null;
  productTitle: string | null;
  lastMessage: string | null;
  updatedAt: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  senderName: string;
  content: string;
  read: boolean;
  createdAt: string;
  /** Mã tạm do client sinh khi gửi, server trả lại để thay tin "đang gửi" bằng tin thật. */
  clientId?: string | null;
  /** Chỉ dùng ở client: trạng thái của tin đang gửi. */
  status?: "sending" | "failed";
}

export interface ChatError {
  clientId: string | null;
  conversationId: number | null;
  message: string;
}

export interface ReadReceipt {
  conversationId: number;
  readerId: number;
}

export interface AppNotification {
  id: number;
  type: string;
  content: string;
  senderId: number | null;
  senderName: string | null;
  referenceId: number | null;
  read: boolean;
  createdAt: string;
}

export const chatApi = {
  conversations: () => request<ChatConversation[]>("/chat/conversations"),
  startConversation: (data: { otherUserId?: number; productId?: number; otherStudentCode?: string }) =>
    request<ChatConversation>("/chat/conversations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  messages: (conversationId: number, options?: { before?: number; size?: number }) => {
    const params = new URLSearchParams();
    if (options?.before) params.set("before", String(options.before));
    if (options?.size) params.set("size", String(options.size));
    const query = params.toString();
    return request<ChatMessage[]>(`/chat/conversations/${conversationId}/messages${query ? `?${query}` : ""}`);
  },
  markRead: (conversationId: number) =>
    request<void>(`/chat/conversations/${conversationId}/read`, { method: "PUT" }),
  /** Tổng số tin nhắn chưa đọc. */
  unreadCount: () => request<number>("/chat/unread-count"),
};

export const notificationApi = {
  list: () => request<AppNotification[]>("/notifications"),
  unreadCount: () => request<number>("/notifications/unread-count"),
  markRead: (id: number) =>
    request<AppNotification>(`/notifications/${id}/read`, { method: "PUT" }),
  markAllRead: () => request<void>("/notifications/read-all", { method: "PUT" }),
};

export interface CreateReportPayload {
  reportedUserId: number;
  transactionId?: number | null;
  reason: string;
  description: string;
  evidenceUrl?: string | null;
  evidenceUrls?: string[];
}

export const reportApi = {
  create: (data: CreateReportPayload) =>
    api<Report>("/reports", {
      method: "POST",
      body: json(data),
    }),
  resolve: (
    id: number,
    data: { status: "CONFIRMED" | "DISMISSED" | string; resolutionNote: string },
  ) =>
    api<Report>(`/reports/${id}/resolve`, {
      method: "POST",
      body: json(data),
    }),
};
