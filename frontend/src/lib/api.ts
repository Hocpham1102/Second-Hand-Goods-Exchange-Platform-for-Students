export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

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

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const token =
    typeof window === "undefined"
      ? null
      : localStorage.getItem("campus-token");

  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}${path}`,
      { ...options, headers, cache: "no-store" },
    );
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Vui lòng thử lại.", 0);
  }

  const body = await response.json().catch(() => null) as ApiResponse<T> | null;
  if (!response.ok || !body?.success) {
    if (
      response.status === 401 &&
      typeof window !== "undefined" &&
      localStorage.getItem("campus-token") === token
    ) {
      localStorage.removeItem("campus-token");
      window.dispatchEvent(new Event("campus-auth"));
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

  return body.data;
}

export function json(value: unknown) {
  return JSON.stringify(value);
}

export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Đã xảy ra lỗi. Vui lòng thử lại.";
}

export function getToken() {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("campus-token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken")
  );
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
export interface AuthUser {
  id: number;
  studentCode: string;
  fullName: string;
  email: string | null;
  role: string;
  status: string;
  isVerified: boolean;
  universityName: string | null;
  campus: string | null;
  trustScore: number;
  token?: string;
}

export interface UserProfile extends AuthUser {
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AdminUser extends UserProfile {
  productCount: number;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  verifiedUsers: number;
  totalProducts: number;
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
}

export interface AdminProduct {
  id: number;
  title: string;
  description: string | null;
  price: number | null;
  status: "AVAILABLE" | "RESERVED" | "COMPLETED" | "HIDDEN";
  sellerName: string;
  sellerStudentCode: string;
  categoryName: string;
  createdAt: string;
}

export type AdminTransaction = {
  id: number;
  type: "PURCHASE" | "BARTER";
  status: "PENDING" | "RESERVED" | "COMPLETED" | "REJECTED" | "CANCELLED";
  requesterName: string;
  requesterStudentCode: string;
  ownerName: string;
  ownerStudentCode: string;
  productTitle: string;
  offeredProductTitle: string | null;
  agreedPrice: number | null;
  closingReason: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface ProductModerationEntry {
  id: number;
  productId: number;
  productTitle: string;
  action: "HIDE" | "RESTORE";
  reason: string;
  adminName: string;
  createdAt: string;
}

export interface ProductWarning {
  id: number;
  productId: number;
  productTitle: string;
  action: "HIDE" | "RESTORE";
  reason: string;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

function getAuthHeader(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token =
    localStorage.getItem("campus-token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function authRequest<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}/api/v1${endpoint}`;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...getAuthHeader(),
    ...options.headers,
  };

  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new Error("Không thể kết nối đến máy chủ Backend. Hãy kiểm tra backend tại localhost:8080.");
  }

  const data = await res.json().catch(() => null) as ApiResponse<T> | null;
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Lỗi yêu cầu (${res.status})`);
  }
  return data;
}

export const authApi = {
  login: async (credentials: { studentCode: string; password: string }) => {
    return authRequest<AuthUser>("/auth/login", {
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
    return authRequest<AuthUser>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getMe: async () => {
    return authRequest<AuthUser>("/auth/me");
  },
};

export const userApi = {
  getProfile: async () => {
    return authRequest<UserProfile>("/users/me");
  },

  updateProfile: async (data: {
    fullName: string;
    email?: string;
    phone?: string;
    universityName?: string;
    campus?: string;
    avatarUrl?: string;
  }) => {
    return authRequest<UserProfile>("/users/me", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    return authRequest<null>("/users/me/password", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
};

export const adminApi = {
  getStats: async () => {
    return authRequest<AdminStats>("/admin/stats");
  },

  getProducts: async (params?: {
    status?: string;
    page?: number;
    size?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append("status", params.status);
    if (params?.page !== undefined) searchParams.append("page", params.page.toString());
    if (params?.size !== undefined) searchParams.append("size", params.size.toString());
    return authRequest<PageResponse<AdminProduct>>(`/admin/products?${searchParams}`);
  },

  getTransactions: async (params?: {
    status?: string;
    page?: number;
    size?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append("status", params.status);
    if (params?.page !== undefined) searchParams.append("page", params.page.toString());
    if (params?.size !== undefined) searchParams.append("size", params.size.toString());
    return authRequest<PageResponse<AdminTransaction>>(`/admin/transactions?${searchParams}`);
  },

  getProductModerations: async (page = 0, size = 20) =>
    authRequest<PageResponse<ProductModerationEntry>>(
      `/admin/product-moderations?page=${page}&size=${size}`,
    ),

  hideProduct: async (productId: number, reason: string) =>
    authRequest<ProductModerationEntry>(`/admin/products/${productId}/hide`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  restoreProduct: async (productId: number, reason: string) =>
    authRequest<ProductModerationEntry>(`/admin/products/${productId}/restore`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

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

    return authRequest<PageResponse<AdminUser>>(`/admin/users?${searchParams.toString()}`);
  },

  updateUserStatus: async (userId: number, status: "ACTIVE" | "LOCKED", reason?: string) => {
    return authRequest<AdminUser>(`/admin/users/${userId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, reason }),
    });
  },

  toggleVerifyUser: async (userId: number) => {
    return authRequest<AdminUser>(`/admin/users/${userId}/verify`, {
      method: "PUT",
    });
  },
};

export const moderationApi = {
  getMyProductWarnings: async () =>
    authRequest<ProductWarning[]>("/users/me/product-moderation"),
};
