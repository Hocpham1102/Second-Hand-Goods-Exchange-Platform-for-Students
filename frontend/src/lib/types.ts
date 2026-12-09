export type ProductStatus = "AVAILABLE" | "RESERVED" | "COMPLETED" | "HIDDEN";
export type DealStatus =
  | "PENDING"
  | "RESERVED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";
export type DealType = "PURCHASE" | "BARTER";
export type ReportStatus = "OPEN" | "CONFIRMED" | "DISMISSED";

export interface User {
  id: number;
  fullName: string;
  studentCode: string;
  role: string;
  trustScore: number | null;
  universityName?: string | null;
  campus?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  token?: string;
}

export interface Product {
  id: number;
  title: string;
  description: string | null;
  price: number | null;
  isExchange: boolean;
  exchangeTarget: string | null;
  itemCondition: string | null;
  status: ProductStatus;
  campusLocation: string | null;
  imageUrls: string[];
  viewCount?: number;
  sellerId: number;
  sellerName: string;
  sellerAvatarUrl?: string | null;
  sellerVerified?: boolean;
  sellerTrustScore: number | null;
  categoryId: number;
  categoryName: string;
  createdAt: string;
}

export interface Page<T> {
  content: T[];
  number: number;
  totalPages: number;
  totalElements: number;
}

export interface Person {
  id: number;
  fullName: string;
  studentCode: string;
}

export interface Item {
  id: number;
  title: string;
  status: ProductStatus;
  imageUrls: string[];
}

export interface Review {
  id: number;
  transactionId: number;
  reviewerId: number;
  reviewerName: string;
  recipientId: number;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Deal {
  id: number;
  type: DealType;
  status: DealStatus;
  requester: Person;
  owner: Person;
  product: Item;
  offeredProduct: Item | null;
  agreedPrice: number | null;
  meetingPlace: string;
  meetingTime: string;
  message: string | null;
  closingReason: string | null;
  requesterConfirmedAt: string | null;
  ownerConfirmedAt: string | null;
  acceptedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  reviews: Review[];
}

export interface Trust {
  userId: number;
  fullName: string;
  universityName: string | null;
  avatarUrl?: string | null;
  campus?: string | null;
  isVerified?: boolean;
  trustScore: number | null;
  reviewCount: number;
  completedDeals: number;
  confirmedReports: number;
}

export interface Report {
  id: number;
  reporterId: number;
  reporterName: string;
  reportedUserId: number;
  reportedUserName: string;
  transactionId: number | null;
  reason: string;
  description: string;
  evidenceUrl: string | null;
  evidenceUrls: string[];
  status: ReportStatus;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export const dealLabels: Record<DealStatus, string> = {
  PENDING: "Chờ phản hồi",
  RESERVED: "Đã giữ chỗ",
  COMPLETED: "Hoàn tất",
  REJECTED: "Từ chối",
  CANCELLED: "Đã hủy",
};

export const productLabels: Record<ProductStatus, string> = {
  AVAILABLE: "Sẵn sàng",
  RESERVED: "Đang giữ chỗ",
  COMPLETED: "Đã giao dịch",
  HIDDEN: "Đã ẩn",
};

export const productBadgeStyles: Record<ProductStatus, string> = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RESERVED: "bg-blue-50 text-blue-700 border-blue-200",
  COMPLETED: "bg-slate-100 text-slate-700 border-slate-200",
  HIDDEN: "bg-slate-100 text-slate-500 border-slate-200",
};

export const reportLabels: Record<ReportStatus, string> = {
  OPEN: "Đang xử lý",
  CONFIRMED: "Đã xác minh vi phạm",
  DISMISSED: "Đã bác bỏ",
};

export const reportBadgeStyles: Record<ReportStatus, string> = {
  OPEN: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-rose-50 text-rose-700 border-rose-200",
  DISMISSED: "bg-slate-100 text-slate-600 border-slate-200",
};

export const reasonLabels: Record<string, string> = {
  SCAM: "Nghi ngờ lừa đảo",
  NO_SHOW: "Không đến hẹn / bom hàng",
  ABUSE: "Quấy rối, xúc phạm",
  OTHER: "Vi phạm khác",
};

export function dateTime(value: string) {
  return new Date(value).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function money(value: number | null | undefined) {
  return value == null ? "Chỉ trao đổi" : `${value.toLocaleString("vi-VN")} đ`;
}

export function futureInput() {
  const date = new Date(Date.now() + 86400000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

/** Lấy chữ cái đầu các từ tên tiếng Việt (vd: "Nguyễn Văn An" -> "NA"). */
export function getInitials(name?: string | null, fallback = "SV"): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return fallback;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toLocaleUpperCase("vi-VN");
  }
  return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase("vi-VN");
}
