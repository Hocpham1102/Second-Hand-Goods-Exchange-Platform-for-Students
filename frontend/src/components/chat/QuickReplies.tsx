"use client";

import { Zap } from "lucide-react";

/** Mẫu câu hỏi nhanh khi chat về một món đồ. */
export const PRODUCT_QUICK_REPLIES = [
  "Món này còn không bạn?",
  "Giá có thương lượng được không ạ?",
  "Cho mình xem thêm ảnh thật nhé?",
  "Đồ có lỗi gì không bạn?",
  "Hẹn ở sảnh KTX nhé!",
  "Mình lấy nhé, khi nào giao được?",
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
    <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 bg-white px-3 pt-2.5 pb-1">
      <span className="mr-0.5 flex items-center gap-1 text-xs font-medium text-slate-400">
        <Zap className="h-3.5 w-3.5 text-amber-500" /> Hỏi nhanh:
      </span>
      {replies.map((text) => (
        <button
          key={text}
          type="button"
          disabled={disabled}
          onClick={() => onPick(text)}
          className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
