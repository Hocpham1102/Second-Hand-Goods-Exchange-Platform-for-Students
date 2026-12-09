"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Bell, CheckCheck, MessageCircle } from "lucide-react";
import { AppNotification, notificationApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { acquireRealtimeClient, RealtimeDestinations } from "@/lib/realtime";

function isDealNotification(type: string) {
  return type.startsWith("DEAL_");
}

function notificationHref(item: AppNotification) {
  if (item.type === "NEW_MESSAGE") {
    return item.referenceId ? `/chat?conversationId=${item.referenceId}` : "/chat";
  }
  if (isDealNotification(item.type)) {
    return item.referenceId ? `/deals/${item.referenceId}` : "/deals";
  }
  return null;
}

async function fetchNotifications() {
  try {
    const [list, unread] = await Promise.all([
      notificationApi.list(),
      notificationApi.unreadCount(),
    ]);
    return {
      items: list.success ? list.data || [] : null,
      count: unread.success ? unread.data || 0 : null,
    };
  } catch (error) {
    console.error("Không thể tải thông báo", error);
    return null;
  }
}

export default function NotificationBell() {
  const { user, token } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const knownIdsRef = useRef<Set<number>>(new Set());

  const refresh = useCallback(() => {
    return fetchNotifications().then((data) => {
      if (!data) return;
      if (data.items) {
        knownIdsRef.current = new Set(data.items.map((item) => item.id));
        setItems(data.items);
      }
      if (data.count !== null) setCount(data.count);
    });
  }, []);

  const userId = user?.id;

  useEffect(() => {
    if (!userId || !token) {
      knownIdsRef.current.clear();
      return;
    }
    let active = true;
    fetchNotifications().then((data) => {
      if (!active || !data) return;
      if (data.items) {
        knownIdsRef.current = new Set(data.items.map((item) => item.id));
        setItems(data.items);
      }
      if (data.count !== null) setCount(data.count);
    });
    const { client, release } = acquireRealtimeClient(token);

    const offNotification = client.subscribe(
      RealtimeDestinations.notifications,
      (frame) => {
        if (!active) return;
        const incoming = JSON.parse(frame.body) as AppNotification;
        const isNew = !knownIdsRef.current.has(incoming.id);
        knownIdsRef.current.add(incoming.id);
        setItems((old) =>
          [incoming, ...old.filter((item) => item.id !== incoming.id)].slice(
            0,
            50,
          ),
        );
        if (isNew && !incoming.read) {
          setCount((old) => old + 1);
        }
      },
    );

    // Server đẩy số chưa đọc chính xác mỗi khi có thay đổi (đọc ở trang chat, tab khác, "đọc tất cả"...).
    // Khi đó tải lại danh sách để trạng thái đã đọc/chưa đọc của từng mục khớp với server.
    const offCount = client.subscribe(
      RealtimeDestinations.notificationCount,
      (frame) => {
        if (!active) return;
        const { count: serverCount } = JSON.parse(frame.body) as {
          count: number;
        };
        setCount(serverCount);
        void notificationApi
          .list()
          .then((res) => {
            if (!active) return;
            if (res.success) {
              const list = res.data || [];
              knownIdsRef.current = new Set(list.map((item) => item.id));
              setItems(list);
            }
          })
          .catch(() => {});
      },
    );

    // Sau khi mất kết nối rồi kết nối lại, có thể đã lỡ thông báo -> đồng bộ lại.
    let wasConnected = client.isConnected;
    let hasDropped = false;
    const offStatus = client.onStatusChange((connected) => {
      if (!connected && wasConnected) hasDropped = true;
      if (connected && hasDropped) {
        hasDropped = false;
        void refresh();
      }
      wasConnected = connected;
    });

    return () => {
      active = false;
      offNotification();
      offCount();
      offStatus();
      release();
    };
  }, [userId, token, refresh]);

  // Đóng dropdown khi click ra ngoài hoặc nhấn Escape.
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const markOneRead = async (item: AppNotification) => {
    if (item.read) return;
    // Cập nhật giao diện trước, lỗi thì tải lại từ server.
    setItems((old) =>
      old.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
    );
    setCount((old) => Math.max(0, old - 1));
    try {
      await notificationApi.markRead(item.id);
    } catch (error) {
      console.error("Không thể đánh dấu đã đọc", error);
      void refresh();
    }
  };

  const markAllRead = async () => {
    setItems((old) => old.map((item) => ({ ...item, read: true })));
    setCount(0);
    try {
      await notificationApi.markAllRead();
    } catch (error) {
      console.error("Không thể đánh dấu tất cả đã đọc", error);
      void refresh();
    }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Thông báo"
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100"
      >
        <Bell className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-rose-600 px-1 text-center text-[10px] font-bold leading-[18px] text-white ring-2 ring-white tabular-nums">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-[60] mt-2 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 p-3">
            <span className="font-semibold text-slate-900">Thông báo</span>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={count === 0}
              className="flex items-center gap-1 text-xs text-blue-600 hover:underline disabled:cursor-default disabled:text-slate-400 disabled:no-underline"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Đọc tất cả
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                Bạn chưa có thông báo.
              </p>
            ) : (
              items.map((item) => {
                const href = notificationHref(item);
                const dealNotif = isDealNotification(item.type);
                const className = `flex w-full gap-3 border-b border-slate-100 p-3 text-left hover:bg-slate-50 ${item.read ? "bg-white" : "bg-blue-50/70"}`;
                const inner = (
                  <>
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        dealNotif
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {dealNotif ? (
                        <ArrowLeftRight className="h-4 w-4" />
                      ) : (
                        <MessageCircle className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-800">
                        {item.content}
                      </span>
                      <span className="mt-1 block text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </span>
                    {!item.read && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </>
                );
                const onClick = () => {
                  void markOneRead(item);
                  setOpen(false);
                };
                return href ? (
                  <Link
                    key={item.id}
                    href={href}
                    onClick={onClick}
                    className={className}
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={onClick}
                    className={className}
                  >
                    {inner}
                  </button>
                );
              })
            )}
          </div>
          <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-100">
            <Link
              href="/deals"
              onClick={() => setOpen(false)}
              className="block p-3 text-center text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Xem giao dịch
            </Link>
            <Link
              href="/chat"
              onClick={() => setOpen(false)}
              className="block p-3 text-center text-sm font-semibold text-blue-600 hover:bg-blue-50"
            >
              Mở tin nhắn
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
