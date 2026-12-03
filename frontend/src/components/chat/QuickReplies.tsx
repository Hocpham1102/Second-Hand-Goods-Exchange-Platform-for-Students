"use client";

import { Zap } from "lucide-react";

/** Mẫu câu hỏi nhanh khi chat về một món đồ. */
export const PRODUCT_QUICK_REPLIES = [
  "Món này còn không bạn?",
  "Giá có thương lượng được không ạ?",
  "Cho mình xem thêm ảnh thật được không?",
  "Đồ còn bảo hành / có lỗi gì không bạn?",
  "Hẹn ở sảnh KTX nhé!",
  "Mình lấy nhé, khi nào giao được bạn?",
] as const;

/** Mẫu câu dùng cho cuộc trò chuyện riêng (không gắn món đồ). */
export const GENERAL_QUICK_REPLIES = [
  "Chào bạn!",
  "Hẹn ở sảnh KTX nhé!",
  "Mình đang tới, đợi mình chút nhé.",
  "Cảm ơn bạn nhiều!",
] as const;

interface QuickRepliesProps {
  /** Có gắn với món đồ không -> chọn bộ câu phù hợp. */
  forProduct: boolean;
  disabled?: boolean;
  onPick: (text: string) => void;
}

export default function QuickReplies({ forProduct, disabled, onPick }: QuickRepliesProps) {
  const replies = forProduct ? PRODUCT_QUICK_REPLIES : GENERAL_QUICK_REPLIES;
  return (
    <div className="flex items-center gap-2 overflow-x-auto border-t bg-white px-3 pt-3 [scrollbar-width:thin]">
      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-slate-400">
        <Zap className="h-3.5 w-3.5" /> Hỏi nhanh:
      </span>
      {replies.map((text) => (
        <button
          key={text}
          type="button"
          disabled={disabled}
          onClick={() => onPick(text)}
          className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
