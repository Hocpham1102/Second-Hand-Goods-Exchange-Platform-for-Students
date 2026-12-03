"use client";

import { FormEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MessageCircle, Send, ArrowLeft, Loader2, RotateCw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { chatApi, ChatConversation, ChatError, ChatMessage, ReadReceipt } from "@/lib/api";
import { acquireRealtimeClient, RealtimeClient, RealtimeDestinations } from "@/lib/realtime";
import QuickReplies from "@/components/chat/QuickReplies";

const PAGE_SIZE = 50;
const SEND_TIMEOUT_MS = 10000;

function newClientId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

let tempIdCounter = 0;
/** id âm tạm thời cho tin đang gửi (tin thật từ server luôn có id dương). */
function nextTempId() {
  tempIdCounter += 1;
  return -tempIdCounter;
}

function sortConversations(list: ChatConversation[]) {
  return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export default function ChatPage() {
  // useSearchParams cần nằm trong Suspense khi build Next.js.
  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center"><Loader2 className="animate-spin" /></div>}>
      <ChatPageInner />
    </Suspense>
  );
}

function ChatPageInner() {
  const { user, token, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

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
      // Người dùng đã chuyển sang cuộc trò chuyện khác trong lúc chờ -> bỏ kết quả cũ.
      if (selectedRef.current?.id !== conversation.id) return;
      const history = response.data || [];
      scrollToBottomRef.current = true;
      setMessages((old) => {
        // Giữ lại các tin realtime đến trong lúc đang tải lịch sử.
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
      // Giữ nguyên vị trí cuộn sau khi chèn tin cũ lên đầu.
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

  // Tải danh sách + kết nối realtime.
  useEffect(() => {
    if (!user || !token) return;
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
          // Thay tin "đang gửi" bằng tin thật từ server.
          if (incoming.clientId && old.some((m) => m.clientId === incoming.clientId)) {
            return old.map((m) => m.clientId === incoming.clientId ? { ...incoming, status: undefined } : m);
          }
          return [...old, incoming];
        });
        if (!isMine && document.visibilityState === "visible") markConversationRead(incoming.conversationId);
      }

      // Cập nhật danh sách cuộc trò chuyện tại chỗ, không cần gọi lại API.
      if (conversationsRef.current.some((c) => c.id === incoming.conversationId)) {
        setConversations((old) => sortConversations(old.map((c) => c.id !== incoming.conversationId ? c : {
          ...c,
          lastMessage: incoming.content,
          updatedAt: incoming.createdAt,
          unreadCount: !isMine && !(isOpen && document.visibilityState === "visible") ? c.unreadCount + 1 : c.unreadCount,
        })));
      } else {
        void loadConversations(); // cuộc trò chuyện mới do người khác tạo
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

    let wasConnected = client.isConnected;
    const offStatus = client.onStatusChange((connected) => {
      if (!active) return;
      setSocketReady(connected);
      // Kết nối lại sau khi rớt mạng: đồng bộ lại để không sót tin.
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
      offStatus();
      release();
      clientRef.current = null;
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, [user, token, loadConversations, markConversationRead]);

  // Mở cuộc trò chuyện theo URL: ?conversationId= (từ thông báo), ?productId= / ?userId= (từ trang sản phẩm).
  useEffect(() => {
    if (!user || loading) return;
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
  }, [user, loading, searchParams, loadConversations, openConversation, router]);

  // Quay lại tab: đánh dấu đã đọc cuộc trò chuyện đang mở.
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
    // Chỉ cuộn khung tin nhắn, không dùng scrollIntoView (sẽ cuộn cả trang và che mất tiêu đề).
    const container = scrollRef.current;
    if (scrollToBottomRef.current && container) container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const startByStudentCode = async () => {
    const studentCode = window.prompt("Nhập mã số sinh viên (MSSV) của người bạn muốn nhắn tin:");
    if (!studentCode?.trim()) return;
    try {
      const response = await chatApi.startConversation({ otherStudentCode: studentCode.trim() });
      if (response.success && response.data) {
        await loadConversations();
        await openConversation(response.data);
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Không thể tạo cuộc trò chuyện.");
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
      // Không nhận được phản hồi trong thời gian chờ -> đánh dấu lỗi để người dùng gửi lại.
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

  /** Gửi một nội dung (từ ô nhập hoặc mẫu câu hỏi nhanh). Trả về true nếu đã gửi. */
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

  if (isLoading || loading) return <div className="flex flex-1 items-center justify-center"><Loader2 className="animate-spin" /></div>;
  if (!user) return null;

  const lastSeenOwnId = [...messages].reverse().find((m) => m.senderId === user.id && m.id > 0 && m.read)?.id;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-3 py-6 sm:px-6">
      <div className="mb-4 flex items-center gap-3">
        <MessageCircle className="h-7 w-7 text-blue-600" />
        <div><h1 className="text-2xl font-bold text-slate-900">Tin nhắn</h1><p className="text-sm text-slate-500">Trò chuyện trực tiếp với người mua và người bán</p></div>
        {!socketReady && <span className="ml-auto flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-700"><Loader2 className="h-3 w-3 animate-spin" /> Đang kết nối…</span>}
      </div>
      <div className="grid min-h-[620px] flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[320px_1fr]">
        <aside className={`${selected ? "hidden md:block" : "block"} border-r border-slate-200`}>
          <div className="flex items-center justify-between border-b p-4">
            <span className="font-semibold text-slate-800">Cuộc trò chuyện</span>
            <button onClick={() => void startByStudentCode()} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">Chat mới</button>
          </div>
          {conversations.length === 0 ? <p className="p-6 text-sm text-slate-500">Chưa có cuộc trò chuyện nào. Bạn có thể bắt đầu chat từ trang sản phẩm.</p> :
            conversations.map((conversation) => (
              <button key={conversation.id} onClick={() => void openConversation(conversation)}
                className={`w-full border-b border-slate-100 p-4 text-left hover:bg-blue-50 ${selected?.id === conversation.id ? "bg-blue-50" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`flex items-center gap-1.5 text-slate-800 ${conversation.unreadCount > 0 ? "font-bold" : "font-semibold"}`}>
                    {conversation.unreadCount > 0 && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-600" />}
                    {conversation.otherUserName}
                  </span>
                  {conversation.unreadCount > 0 && <span className="min-w-[20px] rounded-full bg-rose-600 px-1.5 py-0.5 text-center text-xs font-bold text-white">{conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}</span>}
                </div>
                {conversation.productTitle && <p className="mt-1 truncate text-xs text-blue-600">Sản phẩm: {conversation.productTitle}</p>}
                <p className={`mt-1 truncate text-sm ${conversation.unreadCount > 0 ? "font-semibold text-slate-900" : "text-slate-500"}`}>{conversation.lastMessage || "Bắt đầu cuộc trò chuyện"}</p>
              </button>
            ))}
        </aside>
        <section className={`${selected ? "flex" : "hidden md:flex"} min-w-0 flex-col`}>
          {selected ? <>
            <div className="flex items-center gap-3 border-b p-4">
              <button className="md:hidden" onClick={() => { setSelected(null); selectedRef.current = null; }} aria-label="Quay lại"><ArrowLeft /></button>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">{selected.otherUserName.slice(0, 2).toUpperCase()}</div>
              <div><p className="font-semibold text-slate-900">{selected.otherUserName}</p><p className="text-xs text-slate-500">{selected.productTitle || "Trò chuyện riêng"}</p></div>
            </div>
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
              {hasOlder && <div className="text-center">
                <button onClick={() => void loadOlder()} disabled={loadingOlder} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-50">
                  {loadingOlder ? "Đang tải…" : "Tải tin cũ hơn"}
                </button>
              </div>}
              {loadingMessages && <div className="flex justify-center py-6"><Loader2 className="animate-spin text-slate-400" /></div>}
              {messages.map((message) => {
                const mine = message.senderId === user.id;
                return <div key={message.clientId ?? message.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 shadow-sm ${!mine ? "border border-slate-200 bg-white text-slate-800" : message.status === "failed" ? "bg-rose-500 text-white" : "bg-blue-600 text-white"} ${message.status === "sending" ? "opacity-60" : ""}`}>
                    <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
                    <p className={`mt-1 text-right text-[10px] ${mine ? "text-blue-100" : "text-slate-400"}`}>
                      {message.status === "sending" ? "Đang gửi…" : new Date(message.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  {message.status === "failed" && <button onClick={() => retry(message)} className="mt-1 flex items-center gap-1 text-xs text-rose-600 hover:underline"><RotateCw className="h-3 w-3" /> Gửi thất bại – thử lại</button>}
                  {message.id === lastSeenOwnId && <span className="mt-0.5 text-[10px] text-slate-400">Đã xem</span>}
                </div>;
              })}
            </div>
            {errorText && <div className="flex items-center justify-between border-t bg-rose-50 px-4 py-2 text-xs text-rose-700">
              <span>{errorText}</span>
              <button onClick={() => setErrorText(null)} className="ml-2 font-semibold">Đóng</button>
            </div>}
            <QuickReplies forProduct={!!selected.productId} disabled={!socketReady} onPick={(reply) => { sendContent(reply); }} />
            <form onSubmit={sendMessage} className="flex gap-2 p-3">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} placeholder={socketReady ? "Nhập tin nhắn..." : "Đang kết nối lại…"} className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500" />
              <button disabled={!text.trim() || !socketReady} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"><Send className="h-4 w-4" /><span className="hidden sm:inline">Gửi</span></button>
            </form>
          </> : <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-400"><MessageCircle className="mb-3 h-14 w-14" /><p className="font-medium">Chọn một cuộc trò chuyện</p><p className="mt-1 text-sm">Tin nhắn sẽ hiển thị tại đây.</p></div>}
        </section>
      </div>
    </main>
  );
}
