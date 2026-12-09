"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { chatApi } from "@/lib/api";
import { acquireRealtimeClient, RealtimeDestinations } from "@/lib/realtime";

async function fetchUnread() {
  try {
    const res = await chatApi.unreadCount();
    return res.data ?? 0;
  } catch (error) {
    console.error("Không thể tải số tin nhắn chưa đọc", error);
    return null;
  }
}

/**
 * Mục "Tin nhắn" trên Navbar, có DẤU ĐỎ đếm số tin nhắn chưa đọc, cập nhật realtime.
 * Server đẩy số mới qua /user/queue/chat-unread mỗi khi có tin tới hoặc khi người dùng đã đọc.
 */
export default function MessagesNavLink() {
  const { user, token } = useAuth();
  const pathname = usePathname();
  const [count, setCount] = useState(0);

  const userId = user?.id;

  useEffect(() => {
    if (!userId || !token) return;
    let active = true;
    fetchUnread().then((value) => { if (active && value !== null) setCount(value); });

    const { client, release } = acquireRealtimeClient(token);
    const offUnread = client.subscribe(RealtimeDestinations.chatUnread, (frame) => {
      if (!active) return;
      const { count: serverCount } = JSON.parse(frame.body) as { count: number };
      setCount(serverCount);
    });
    // Kết nối lại sau khi rớt mạng -> lấy lại số chính xác.
    let wasConnected = client.isConnected;
    let hasDropped = false;
    const offStatus = client.onStatusChange((connected) => {
      if (!connected && wasConnected) hasDropped = true;
      if (connected && hasDropped) {
        hasDropped = false;
        fetchUnread().then((value) => { if (active && value !== null) setCount(value); });
      }
      wasConnected = connected;
    });

    return () => {
      active = false;
      offUnread();
      offStatus();
      release();
    };
  }, [userId, token]);

  const effectiveCount = userId && token ? count : 0;

  // Hiện số tin chưa đọc trên tiêu đề tab trình duyệt, vd: "(3) CampusExchange".
  // Xóa tiền tố (N) khi đăng xuất hoặc khi component unmount.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\)\s*/, "");
    document.title =
      effectiveCount > 0
        ? `(${effectiveCount > 99 ? "99+" : effectiveCount}) ${base}`
        : base;
    return () => {
      document.title = document.title.replace(/^\(\d+\+?\)\s*/, "");
    };
  }, [effectiveCount, pathname]);

  if (!user) return null;

  const active = pathname?.startsWith("/chat");
  const label = effectiveCount > 99 ? "99+" : String(effectiveCount);

  return (
    <Link
      href="/chat"
      aria-label={effectiveCount > 0 ? `Tin nhắn, ${effectiveCount} tin chưa đọc` : "Tin nhắn"}
      className={`relative flex h-8 w-8 sm:h-10 lg:w-auto items-center justify-center gap-1.5 rounded-full lg:rounded-xl lg:px-2.5 text-sm font-semibold transition-colors hover:bg-blue-50 hover:text-blue-600 ${active ? "text-blue-600 bg-blue-50/70" : "text-slate-600"}`}
    >
      <span className="relative">
        <MessageCircle className="h-5 w-5" />
        {effectiveCount > 0 && (
          <span className="absolute -right-2 -top-1.5 flex">
            {/* vòng sáng nhấp nháy để dễ nhận biết có tin mới */}
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-60" />
            <span data-testid="chat-unread-badge" className="relative inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-white tabular-nums">
              {label}
            </span>
          </span>
        )}
      </span>
      <span className="hidden lg:inline">Tin nhắn</span>
    </Link>
  );
}
