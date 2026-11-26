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
