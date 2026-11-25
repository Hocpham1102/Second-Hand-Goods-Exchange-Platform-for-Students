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
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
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
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...getAuthHeader(),
    ...options.headers,
  };

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || `Lỗi yêu cầu (${res.status})`);
    }
    return data;
  } catch (error: unknown) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Không thể kết nối đến máy chủ Backend.");
  }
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
