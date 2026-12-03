export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const token =
    typeof window !== "undefined" ? localStorage.getItem("campus-token") : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}${path}`,
      { ...options, headers, cache: "no-store" },
    );
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Vui lòng thử lại.", 0);
  }
  const body = await response.json().catch(() => null);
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
  return body.data as T;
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
