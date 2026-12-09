"use client";

import { FormEvent, Suspense, useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  MessageCircle,
  MessageSquarePlus,
  RotateCw,
  Send,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { chatApi, ChatConversation, ChatError, ChatMessage, imageUrl, ReadReceipt } from "@/lib/api";
import { acquireRealtimeClient, RealtimeClient, RealtimeDestinations } from "@/lib/realtime";
import { getInitials } from "@/lib/types";
import { Modal, Notice } from "@/components/ui";
import QuickReplies from "@/components/chat/QuickReplies";

const PAGE_SIZE = 50;
const SEND_TIMEOUT_MS = 10000;

function newClientId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

let tempIdCounter = 0;
function nextTempId() {
  tempIdCounter += 1;
  return -tempIdCounter;
}

function sortConversations(list: ChatConversation[]) {
  return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center p-12 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      }
    >
      <ChatPageInner />
    </Suspense>
  );
}

function ChatPageInner() {
  const { user, token, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid = useId();

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selected, setSelected] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // Modal tạo chat mới theo MSSV (thay thế window.prompt)
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [targetStudentCode, setTargetStudentCode] = useState("");
  const [startingChat, setStartingChat] = useState(false);
  const [newChatError, setNewChatError] = useState("");

  const clientRef = useRef<RealtimeClient | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<ChatConversation | null>(null);
  const conversationsRef = useRef<ChatConversation[]>([]);
  const userIdRef = useRef<number | null>(null);
  const scrollToBottomRef = useRef(true);
  const pendingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => { conversationsRef.current = conversations; }, [conversations]);
  useEffect(() => { userIdRef.current = user?.id ?? null; }, [user]);

  const loadConversations = useCallback(async () => {
    const response = await chatApi.conversations();
    if (response.success) setConversations(response.data || []);
    return response.data || [];
  }, []);

  const markConversationRead = useCallback((conversationId: number) => {
    setConversations((old) => old.map((item) => item.id === conversationId ? { ...item, unreadCount: 0 } : item));
    void chatApi.markRead(conversationId).catch((error) => console.error("Không thể đánh dấu đã đọc", error));
  }, []);

  const openConversation = useCallback(async (conversation: ChatConversation) => {
    setSelected(conversation);
    selectedRef.current = conversation;
    setMessages([]);
    setHasOlder(false);
    setErrorText(null);
    setLoadingMessages(true);
    try {
      const response = await chatApi.messages(conversation.id, { size: PAGE_SIZE });
      if (selectedRef.current?.id !== conversation.id) return;
      const history = response.data || [];
      scrollToBottomRef.current = true;
      setMessages((old) => {
        const known = new Set(history.map((m) => m.id));
        return [...history, ...old.filter((m) => m.conversationId === conversation.id && !known.has(m.id))];
      });
      setHasOlder(history.length >= PAGE_SIZE);
      markConversationRead(conversation.id);
    } catch (error) {
      if (selectedRef.current?.id === conversation.id) {
        setErrorText(error instanceof Error ? error.message : "Không thể tải tin nhắn.");
      }
    } finally {
      if (selectedRef.current?.id === conversation.id) setLoadingMessages(false);
    }
  }, [markConversationRead]);

  const loadOlder = async () => {
    const conversation = selectedRef.current;
    const oldest = messages.find((m) => m.id > 0);
    if (!conversation || !oldest || loadingOlder) return;
    setLoadingOlder(true);
    const container = scrollRef.current;
    const previousHeight = container?.scrollHeight ?? 0;
    try {
      const response = await chatApi.messages(conversation.id, { before: oldest.id, size: PAGE_SIZE });
      if (selectedRef.current?.id !== conversation.id) return;
      const older = response.data || [];
      scrollToBottomRef.current = false;
      setMessages((old) => {
        const known = new Set(old.map((m) => m.id));
        return [...older.filter((m) => !known.has(m.id)), ...old];
      });
      setHasOlder(older.length >= PAGE_SIZE);
      requestAnimationFrame(() => {
        if (container) container.scrollTop = container.scrollHeight - previousHeight;
      });
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : "Không thể tải tin cũ hơn.");
    } finally {
      setLoadingOlder(false);
    }
  };

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  const userId = user?.id;

  useEffect(() => {
    if (!userId || !token) return;
    let active = true;
    const timers = pendingTimers.current;

    (async () => {
      try {
        await loadConversations();
      } catch (error) {
        console.error(error);
      } finally {
        if (active) setLoading(false);
      }
    })();

    const { client, release } = acquireRealtimeClient(token);
    clientRef.current = client;

    const offMessages = client.subscribe(RealtimeDestinations.messages, (frame) => {
      if (!active) return;
      const incoming = JSON.parse(frame.body) as ChatMessage;
      const isMine = incoming.senderId === userIdRef.current;
      const isOpen = selectedRef.current?.id === incoming.conversationId;

      if (incoming.clientId) {
        const timer = timers.get(incoming.clientId);
        if (timer) clearTimeout(timer);
        timers.delete(incoming.clientId);
      }

      if (isOpen) {
        scrollToBottomRef.current = true;
        setMessages((old) => {
          if (old.some((m) => m.id === incoming.id)) return old;
          if (incoming.clientId && old.some((m) => m.clientId === incoming.clientId)) {
            return old.map((m) => m.clientId === incoming.clientId ? { ...incoming, status: undefined } : m);
          }
          return [...old, incoming];
        });
        if (!isMine && document.visibilityState === "visible") markConversationRead(incoming.conversationId);
      }

      if (conversationsRef.current.some((c) => c.id === incoming.conversationId)) {
        setConversations((old) => sortConversations(old.map((c) => c.id !== incoming.conversationId ? c : {
          ...c,
          lastMessage: incoming.content,
          updatedAt: incoming.createdAt,
          unreadCount: !isMine && !(isOpen && document.visibilityState === "visible") ? c.unreadCount + 1 : c.unreadCount,
        })));
      } else {
        void loadConversations();
      }
    });

    const offErrors = client.subscribe(RealtimeDestinations.errors, (frame) => {
      if (!active) return;
      const error = JSON.parse(frame.body) as ChatError;
      if (error.clientId) {
        const timer = timers.get(error.clientId);
        if (timer) clearTimeout(timer);
        timers.delete(error.clientId);
        setMessages((old) => old.map((m) => m.clientId === error.clientId ? { ...m, status: "failed" } : m));
      }
      setErrorText(error.message);
    });

    const offReceipts = client.subscribe(RealtimeDestinations.readReceipts, (frame) => {
      if (!active) return;
      const receipt = JSON.parse(frame.body) as ReadReceipt;
      if (selectedRef.current?.id !== receipt.conversationId) return;
      setMessages((old) => old.map((m) => m.senderId !== receipt.readerId && m.id > 0 ? { ...m, read: true } : m));
    });

    const offChatUnread = client.subscribe(RealtimeDestinations.chatUnread, (frame) => {
      if (!active) return;
      const { count } = JSON.parse(frame.body) as { count: number };
      if (count === 0) {
        setConversations((old) =>
          old.map((c) => (c.unreadCount > 0 ? { ...c, unreadCount: 0 } : c)),
        );
      }
      void loadConversations().catch(() => {});
    });

    let wasConnected = client.isConnected;
    const offStatus = client.onStatusChange((connected) => {
      if (!active) return;
      setSocketReady(connected);
      if (connected && !wasConnected) {
        void loadConversations().catch(() => {});
        const current = selectedRef.current;
        if (current) {
          void chatApi.messages(current.id, { size: PAGE_SIZE }).then((res) => {
            if (selectedRef.current?.id !== current.id || !res.data) return;
            const fresh = res.data;
            setMessages((old) => {
              const known = new Set(fresh.map((m) => m.id));
              const older = old.filter((m) => m.id > 0 && !known.has(m.id) && fresh.length > 0 && m.id < fresh[0].id);
              const pending = old.filter((m) => m.id < 0);
              return [...older, ...fresh, ...pending];
            });
          }).catch(() => {});
        }
      }
      wasConnected = connected;
    });

    return () => {
      active = false;
      offMessages();
      offErrors();
      offReceipts();
      offChatUnread();
      offStatus();
      release();
      clientRef.current = null;
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, [userId, token, loadConversations, markConversationRead]);

  useEffect(() => {
    if (!userId || loading) return;
    const conversationId = Number(searchParams.get("conversationId"));
    const productId = Number(searchParams.get("productId"));
    const otherUserId = Number(searchParams.get("userId"));
    if (!conversationId && !productId && !otherUserId) return;

    (async () => {
      try {
        if (conversationId) {
          const found = conversationsRef.current.find((c) => c.id === conversationId)
            ?? (await loadConversations()).find((c) => c.id === conversationId);
          if (found) await openConversation(found);
          else setErrorText("Không tìm thấy cuộc trò chuyện.");
        } else {
          const started = await chatApi.startConversation({
            ...(productId ? { productId } : {}),
            ...(otherUserId ? { otherUserId } : {}),
          });
          if (started.data) {
            await loadConversations();
            await openConversation(started.data);
          }
        }
      } catch (error) {
        setErrorText(error instanceof Error ? error.message : "Không thể mở cuộc trò chuyện.");
      } finally {
        router.replace("/chat");
      }
    })();
  }, [userId, loading, searchParams, loadConversations, openConversation, router]);

  useEffect(() => {
    const onVisible = () => {
      const current = selectedRef.current;
      if (document.visibilityState !== "visible" || !current) return;
      if (conversationsRef.current.find((c) => c.id === current.id)?.unreadCount) markConversationRead(current.id);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [markConversationRead]);

  useEffect(() => {
    const container = scrollRef.current;
    if (scrollToBottomRef.current && container) container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const handleStartByStudentCode = async (e: FormEvent) => {
    e.preventDefault();
    const code = targetStudentCode.trim();
    if (!code) {
      setNewChatError("Vui lòng nhập MSSV cần nhắn tin.");
      return;
    }
    setStartingChat(true);
    setNewChatError("");
    try {
      const response = await chatApi.startConversation({ otherStudentCode: code });
      if (response.success && response.data) {
        await loadConversations();
        await openConversation(response.data);
        setTargetStudentCode("");
        setNewChatOpen(false);
      }
    } catch (error) {
      setNewChatError(error instanceof Error ? error.message : "Không thể tạo cuộc trò chuyện.");
    } finally {
      setStartingChat(false);
    }
  };

  const publishMessage = (message: ChatMessage) => {
    const client = clientRef.current;
    const clientId = message.clientId!;
    try {
      if (!client) throw new Error("Kết nối chat chưa sẵn sàng.");
      client.publish("/app/chat.send", JSON.stringify({
        conversationId: message.conversationId, content: message.content, clientId,
      }));
      pendingTimers.current.set(clientId, setTimeout(() => {
        pendingTimers.current.delete(clientId);
        setMessages((old) => old.map((m) => m.clientId === clientId && m.status === "sending" ? { ...m, status: "failed" } : m));
      }, SEND_TIMEOUT_MS));
    } catch (error) {
      setMessages((old) => old.map((m) => m.clientId === clientId ? { ...m, status: "failed" } : m));
      setErrorText(error instanceof Error ? error.message : "Không thể gửi tin nhắn.");
    }
  };

  const sendMessage = (event: FormEvent) => {
    event.preventDefault();
    if (sendContent(text)) setText("");
  };

  const sendContent = (raw: string) => {
    const content = raw.trim();
    if (!content || !selected || !socketReady || !user) return false;
    const optimistic: ChatMessage = {
      id: nextTempId(), conversationId: selected.id, senderId: user.id,
      senderName: user.fullName, content, read: false, createdAt: new Date().toISOString(),
      clientId: newClientId(), status: "sending",
    };
    scrollToBottomRef.current = true;
    setMessages((old) => [...old, optimistic]);
    setErrorText(null);
    publishMessage(optimistic);
    return true;
  };

  const retry = (message: ChatMessage) => {
    if (!socketReady) return;
    const again: ChatMessage = { ...message, clientId: newClientId(), status: "sending" };
    setMessages((old) => old.map((m) => m.clientId === message.clientId ? again : m));
    setErrorText(null);
    publishMessage(again);
  };

  if (isLoading || loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-12 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!user) return null;

  const lastSeenOwnId = [...messages].reverse().find((m) => m.senderId === user.id && m.id > 0 && m.read)?.id;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-3 py-5 sm:px-6 sm:py-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <MessageCircle className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tin nhắn</h1>
          <p className="text-sm text-slate-500">Trò chuyện trực tiếp với người mua và người bán</p>
        </div>
        {!socketReady && (
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang kết nối…
          </span>
        )}
      </div>

      {errorText && (
        <div
          role="alert"
          className="mb-3 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
        >
          <span>{errorText}</span>
          <button
            type="button"
            onClick={() => setErrorText(null)}
            className="ml-3 shrink-0 font-semibold hover:underline"
          >
            Đóng
          </button>
        </div>
      )}

      <div className="grid h-[calc(100dvh-14.5rem)] min-h-[480px] max-h-[740px] flex-1 grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[320px_1fr]">
        {/* Sidebar Conversations */}
        <aside
          className={`${selected ? "hidden md:flex" : "flex"} min-h-0 min-w-0 flex-col border-slate-200 bg-white md:border-r`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 p-4">
            <span className="truncate font-semibold text-slate-800">
              Cuộc trò chuyện ({conversations.length})
            </span>
            <button
              type="button"
              onClick={() => {
                setNewChatError("");
                setTargetStudentCode("");
                setNewChatOpen(true);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Chat mới
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                <p>Chưa có cuộc trò chuyện nào.</p>
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  className="mt-3 font-semibold text-blue-600 hover:underline"
                >
                  Nhắn tin bằng MSSV
                </button>
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => void openConversation(conversation)}
                  className={`flex w-full items-start gap-3 border-b border-slate-100 p-3.5 text-left transition-colors hover:bg-blue-50/60 ${
                    selected?.id === conversation.id ? "bg-blue-50/90" : ""
                  }`}
                >
                  {conversation.otherAvatarUrl ? (
                    <Image
                      src={imageUrl(conversation.otherAvatarUrl)}
                      alt={conversation.otherUserName}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                      {getInitials(conversation.otherUserName, "SV")}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex items-center gap-1.5 truncate text-sm text-slate-900 ${
                          conversation.unreadCount > 0 ? "font-bold" : "font-semibold"
                        }`}
                      >
                        {conversation.unreadCount > 0 && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-rose-600" />
                        )}
                        <span className="truncate">{conversation.otherUserName}</span>
                      </span>
                      {conversation.unreadCount > 0 && (
                        <span className="min-w-[20px] shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 text-center text-[11px] font-bold text-white tabular-nums">
                          {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                        </span>
                      )}
                    </div>
                    {conversation.productTitle && (
                      <p className="mt-0.5 truncate text-xs font-medium text-blue-600">
                        {conversation.productTitle}
                      </p>
                    )}
                    <p
                      className={`mt-0.5 truncate text-xs ${
                        conversation.unreadCount > 0
                          ? "font-semibold text-slate-900"
                          : "text-slate-500"
                      }`}
                    >
                      {conversation.lastMessage || "Chưa có tin nhắn — nhấn để bắt đầu"}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Active Conversation Pane */}
        <section className={`${selected ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-col`}>
          {selected ? (
            <>
              <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-4 py-3">
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
                  onClick={() => {
                    setSelected(null);
                    selectedRef.current = null;
                  }}
                  aria-label="Quay lại danh sách"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                {selected.otherAvatarUrl ? (
                  <Image
                    src={imageUrl(selected.otherAvatarUrl)}
                    alt={selected.otherUserName}
                    width={40}
                    height={40}
                    unoptimized
                    className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                    {getInitials(selected.otherUserName, "SV")}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/users/${selected.otherUserId}`}
                    className="block truncate font-semibold text-slate-900 hover:text-blue-600"
                  >
                    {selected.otherUserName}
                  </Link>
                  {selected.productId ? (
                    <Link
                      href={`/products/${selected.productId}`}
                      className="block truncate text-xs text-blue-600 hover:underline"
                    >
                      Sản phẩm: {selected.productTitle}
                    </Link>
                  ) : (
                    <p className="text-xs text-slate-500">Trò chuyện riêng</p>
                  )}
                </div>
              </div>

              <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
                {hasOlder && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => void loadOlder()}
                      disabled={loadingOlder}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                    >
                      {loadingOlder ? "Đang tải…" : "Tải tin cũ hơn"}
                    </button>
                  </div>
                )}

                {loadingMessages ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center py-10 text-center text-slate-500">
                    <MessageCircle className="mb-2 h-10 w-10 text-slate-300" />
                    <p className="text-sm font-medium text-slate-700">
                      Chưa có tin nhắn nào
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-slate-400">
                      Hãy gửi lời chào hoặc chọn một câu hỏi nhanh bên dưới để bắt đầu trao đổi.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const mine = message.senderId === user.id;
                    return (
                      <div
                        key={message.clientId ?? message.id}
                        className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 shadow-xs ${
                            !mine
                              ? "border border-slate-200 bg-white text-slate-800"
                              : message.status === "failed"
                                ? "bg-rose-500 text-white"
                                : "bg-blue-600 text-white"
                          } ${message.status === "sending" ? "opacity-60" : ""}`}
                        >
                          <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                          <p
                            className={`mt-1 text-right text-[10px] tabular-nums ${
                              mine ? "text-blue-100" : "text-slate-400"
                            }`}
                          >
                            {message.status === "sending"
                              ? "Đang gửi…"
                              : new Date(message.createdAt).toLocaleTimeString("vi-VN", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                          </p>
                        </div>
                        {message.status === "failed" && (
                          <button
                            type="button"
                            onClick={() => retry(message)}
                            className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                          >
                            <RotateCw className="h-3 w-3" /> Gửi thất bại – thử lại
                          </button>
                        )}
                        {message.id === lastSeenOwnId && (
                          <span className="mt-0.5 text-[10px] text-slate-400">Đã xem</span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <QuickReplies
                forProduct={!!selected.productId}
                disabled={!socketReady}
                onPick={(reply) => {
                  sendContent(reply);
                }}
              />

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-100 bg-white p-3">
                <label htmlFor={`${uid}-message`} className="sr-only">
                  Nội dung tin nhắn
                </label>
                <input
                  id={`${uid}-message`}
                  name="message"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={5000}
                  placeholder={socketReady ? "Nhập tin nhắn…" : "Đang kết nối lại…"}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="submit"
                  disabled={!text.trim() || !socketReady}
                  className="btn-primary shrink-0 px-4"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Gửi</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center bg-slate-50/40 p-8 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <MessageCircle className="h-8 w-8" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Chọn một cuộc trò chuyện
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Trao đổi trực tiếp với sinh viên về tình trạng món đồ, thương lượng giá hoặc hẹn điểm giao nhận tại KTX.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setNewChatError("");
                    setTargetStudentCode("");
                    setNewChatOpen(true);
                  }}
                  className="btn-primary text-xs"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  Bắt đầu chat theo MSSV
                </button>
                <Link href="/products" className="btn-secondary text-xs">
                  <ShoppingBag className="h-4 w-4" />
                  Tìm món đồ để nhắn tin
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>

      {newChatOpen && (
        <Modal
          title="Bắt đầu cuộc trò chuyện mới"
          onClose={() => !startingChat && setNewChatOpen(false)}
        >
          <form onSubmit={handleStartByStudentCode} className="space-y-4">
            {newChatError && <Notice>{newChatError}</Notice>}
            <p className="text-sm text-slate-500">
              Nhập Mã số sinh viên (MSSV) của người bạn muốn nhắn tin trao đổi trực tiếp.
            </p>
            <div>
              <label htmlFor={`${uid}-new-code`} className="field-label">
                Mã số sinh viên (MSSV) <span className="text-rose-500">*</span>
              </label>
              <input
                id={`${uid}-new-code`}
                name="otherStudentCode"
                required
                value={targetStudentCode}
                onChange={(e) => setTargetStudentCode(e.target.value)}
                placeholder="Ví dụ: 20210002"
                className="field"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span>Gợi ý MSSV mẫu:</span>
              {["20210002", "20220105", "20230042"].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setTargetStudentCode(code)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                >
                  {code}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={startingChat}
                onClick={() => setNewChatOpen(false)}
                className="btn-secondary"
              >
                Hủy
              </button>
              <button type="submit" disabled={startingChat} className="btn-primary">
                {startingChat ? "Đang mở…" : "Mở cuộc trò chuyện"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
