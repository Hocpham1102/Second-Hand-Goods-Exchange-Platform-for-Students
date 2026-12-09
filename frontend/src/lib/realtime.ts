import SockJS from "sockjs-client";

/**
 * STOMP client tối giản chạy trên SockJS (mặc định) hoặc WebSocket thuần, dùng CHUNG một kết nối cho cả trang
 * (NotificationBell + trang chat), có heartbeat, reconnect với backoff và tự dừng khi JWT không hợp lệ.
 */

export interface RealtimeMessage {
  destination: string;
  body: string;
}

type FrameHandler = (message: RealtimeMessage) => void;
type StatusHandler = (connected: boolean) => void;

interface Subscription {
  id: string;
  destination: string;
  handlers: Set<FrameHandler>;
}

const HEARTBEAT_MS = 10000;
const MAX_BACKOFF_MS = 30000;

function escapeHeader(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r/g, "\\r").replace(/\n/g, "\\n").replace(/:/g, "\\c");
}

function unescapeHeader(value: string) {
  return value.replace(/\\(.)/g, (_, c: string) => (c === "n" ? "\n" : c === "r" ? "\r" : c === "c" ? ":" : c));
}

function resolveRealtimeEndpoint(transport: "sockjs" | "native"): string {
  const origin = window.location.origin;
  const rawWsUrl = (process.env.NEXT_PUBLIC_WS_URL || "").trim().replace(/\/+$/, "");
  if (rawWsUrl) {
    const defaultPath = transport === "native" ? "/ws-native" : "/ws";
    const normalizedWsUrl = /^(?:https?|wss?):\/\/[^/]+$/i.test(rawWsUrl)
      ? `${rawWsUrl}${defaultPath}`
      : rawWsUrl;
    if (transport === "native") {
      if (/^wss?:\/\//i.test(normalizedWsUrl)) return normalizedWsUrl;
      if (/^https?:\/\//i.test(normalizedWsUrl)) return normalizedWsUrl.replace(/^http/i, "ws");
      const path = normalizedWsUrl.startsWith("/") ? normalizedWsUrl : `/${normalizedWsUrl}`;
      return `${origin.replace(/^http/i, "ws")}${path}`;
    }
    if (/^https?:\/\//i.test(normalizedWsUrl)) return normalizedWsUrl;
    if (/^wss?:\/\//i.test(normalizedWsUrl)) return normalizedWsUrl.replace(/^ws/i, "http");
    const path = normalizedWsUrl.startsWith("/") ? normalizedWsUrl : `/${normalizedWsUrl}`;
    return `${origin}${path}`;
  }

  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "/api/v1").trim().replace(/\/+$/, "");
  const httpBase = apiBase.replace(/\/api\/v1$/i, "").replace(/\/+$/, "");
  const isAbsolute = /^https?:\/\//i.test(httpBase);

  if (transport === "native") {
    return isAbsolute
      ? `${httpBase.replace(/^http/i, "ws")}/ws-native`
      : `${origin.replace(/^http/i, "ws")}/ws-native`;
  }
  return isAbsolute ? `${httpBase}/ws` : `${origin}/ws`;
}

export class RealtimeClient {
  private socket: WebSocket | null = null;
  private buffer = "";
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastServerActivity = 0;
  private serverHeartbeatMs = 0;
  private attempts = 0;
  private stopped = true;
  private connected = false;
  private subscriptions = new Map<string, Subscription>();
  private statusHandlers = new Set<StatusHandler>();
  private nextSubId = 0;

  constructor(private readonly token: string) {}

  get isConnected() {
    return this.connected && this.socket?.readyState === WebSocket.OPEN;
  }

  activate() {
    if (!this.stopped) return;
    this.stopped = false;
    this.connect();
  }

  deactivate() {
    this.stopped = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.stopHeartbeat();
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      // Gỡ handler trước để không xử lý frame trả về từ phiên đang đóng.
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      // Kèm receipt -> server trả RECEIPT thay vì ERROR "Session closed.".
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(`DISCONNECT\nreceipt:bye-${Date.now()}\n\n\u0000`);
      }
      socket.close();
    }
    this.setConnected(false);
  }

  /** Thử kết nối lại ngay (vd: khi người dùng quay lại tab), bỏ qua thời gian chờ backoff. */
  reconnectNow() {
    if (this.stopped || this.isConnected) return;
    if (this.socket && this.socket.readyState === WebSocket.CONNECTING) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.attempts = 0;
    this.connect();
  }

  /** Đăng ký nhận tin từ một destination. Trả về hàm hủy đăng ký. */
  subscribe(destination: string, handler: FrameHandler): () => void {
    let sub = this.subscriptions.get(destination);
    if (!sub) {
      sub = { id: `sub-${this.nextSubId++}`, destination, handlers: new Set() };
      this.subscriptions.set(destination, sub);
      if (this.isConnected) this.sendFrame("SUBSCRIBE", { id: sub.id, destination, ack: "auto" });
    }
    sub.handlers.add(handler);
    return () => {
      const current = this.subscriptions.get(destination);
      if (!current) return;
      current.handlers.delete(handler);
      if (current.handlers.size === 0) {
        this.subscriptions.delete(destination);
        if (this.isConnected) this.sendFrame("UNSUBSCRIBE", { id: current.id });
      }
    };
  }

  /** Theo dõi trạng thái kết nối. Handler được gọi ngay với trạng thái hiện tại. */
  onStatusChange(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    handler(this.isConnected);
    return () => { this.statusHandlers.delete(handler); };
  }

  publish(destination: string, body: string) {
    if (!this.isConnected) throw new Error("Kết nối chat chưa sẵn sàng.");
    this.sendFrame("SEND", { destination, "content-type": "application/json" }, body);
  }

  private setConnected(value: boolean) {
    if (this.connected === value) return;
    this.connected = value;
    this.statusHandlers.forEach((h) => h(value));
  }

  private connect() {
    if (this.stopped || typeof window === "undefined") return;
    const transport =
      process.env.NEXT_PUBLIC_WS_TRANSPORT === "native" ? "native" : "sockjs";
    const endpoint = resolveRealtimeEndpoint(transport);
    // Mặc định: STOMP qua SockJS (endpoint /ws). SockJS tự chuyển sang xhr-streaming / long-polling
    // khi mạng hoặc proxy chặn WebSocket. Đặt NEXT_PUBLIC_WS_TRANSPORT=native để dùng WebSocket thuần.
    const socket: WebSocket =
      transport === "native"
        ? new WebSocket(endpoint)
        : (new SockJS(endpoint) as unknown as WebSocket);
    this.buffer = "";
    this.socket = socket;

    socket.onopen = () => {
      this.sendFrame("CONNECT", {
        "accept-version": "1.2",
        // "0,10000": client KHÔNG cam kết gửi heartbeat (Chrome làm chậm timer ở tab nền nên có thể trễ,
        // khiến server tưởng client đã chết và đóng phiên "Session closed."), nhưng yêu cầu server gửi
        // heartbeat mỗi 10s để client phát hiện mất kết nối.
        "heart-beat": `0,${HEARTBEAT_MS}`,
        Authorization: `Bearer ${this.token}`,
      });
    };

    socket.onmessage = (event) => {
      this.lastServerActivity = Date.now();
      this.buffer += String(event.data);
      let boundary = this.buffer.indexOf("\u0000");
      while (boundary >= 0) {
        const raw = this.buffer.slice(0, boundary).replace(/^[\r\n]+/, "");
        this.buffer = this.buffer.slice(boundary + 1);
        if (raw) this.handleFrame(raw);
        boundary = this.buffer.indexOf("\u0000");
      }
      // Phần còn lại chỉ là heartbeat (xuống dòng) thì bỏ đi.
      if (/^[\r\n]*$/.test(this.buffer)) this.buffer = "";
    };

    socket.onclose = () => {
      if (this.socket !== socket) return; // socket cũ, bỏ qua
      this.stopHeartbeat();
      this.setConnected(false);
      this.scheduleReconnect();
    };
    socket.onerror = () => socket.close();
  }

  private scheduleReconnect() {
    if (this.stopped) return;
    const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** this.attempts) + Math.random() * 500;
    this.attempts += 1;
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  private handleFrame(raw: string) {
    const separator = raw.indexOf("\n\n");
    const head = separator < 0 ? raw : raw.slice(0, separator);
    const body = separator < 0 ? "" : raw.slice(separator + 2);
    const [command, ...headerLines] = head.split("\n").map((line) => line.replace(/\r$/, ""));
    const headers: Record<string, string> = {};
    for (const line of headerLines) {
      const idx = line.indexOf(":");
      if (idx > 0 && !(line.slice(0, idx) in headers)) headers[line.slice(0, idx)] = unescapeHeader(line.slice(idx + 1));
    }

    if (command === "CONNECTED") {
      this.attempts = 0;
      this.setConnected(true);
      this.startHeartbeat(headers["heart-beat"]);
      this.subscriptions.forEach((sub) =>
        this.sendFrame("SUBSCRIBE", { id: sub.id, destination: sub.destination, ack: "auto" }));
    } else if (command === "MESSAGE") {
      const destination = headers.destination || "";
      const sub = this.subscriptions.get(destination);
      sub?.handlers.forEach((handler) => {
        try {
          handler({ destination, body });
        } catch (error) {
          console.error("Lỗi xử lý tin realtime", error);
        }
      });
    } else if (command === "ERROR") {
      const message = headers.message || body;
      // JWT sai/hết hạn: không reconnect vô hạn, chờ người dùng đăng nhập lại (token mới => client mới).
      if (/UNAUTHORIZED|JWT/i.test(message)) {
        this.stopped = true;
        console.warn("Kết nối realtime bị từ chối:", message);
      } else {
        // Vd "Session closed.": server đóng phiên -> socket sẽ đóng và client tự kết nối lại.
        console.warn("Kết nối realtime bị server đóng, đang kết nối lại…", message);
      }
    }
  }

  private startHeartbeat(serverHeader?: string) {
    this.stopHeartbeat();
    const [sx] = (serverHeader || "0,0").split(",").map(Number);
    // Client đã khai báo cx = 0 nên không gửi heartbeat; server gửi mỗi max(sx, cy).
    const sendEvery = 0;
    this.serverHeartbeatMs = sx > 0 ? Math.max(HEARTBEAT_MS, sx) : 0;
    this.lastServerActivity = Date.now();
    if (!sendEvery && !this.serverHeartbeatMs) return;
    const tick = Math.min(...[sendEvery, this.serverHeartbeatMs].filter(Boolean));
    this.heartbeatTimer = setInterval(() => {
      if (sendEvery && this.socket?.readyState === WebSocket.OPEN) this.socket.send("\n");
      if (this.serverHeartbeatMs && Date.now() - this.lastServerActivity > this.serverHeartbeatMs * 3) {
        this.socket?.close(); // server im lặng quá lâu -> coi như mất kết nối
      }
    }, tick);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }

  private sendFrame(command: string, headers: Record<string, string>, body = "") {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
    const headerText = Object.entries(headers).map(([key, value]) => `${key}:${escapeHeader(value)}`).join("\n");
    this.socket.send(`${command}\n${headerText}${headerText ? "\n" : ""}\n${body}\u0000`);
  }
}

/* ---------- Kết nối dùng chung (một kết nối / tab) ---------- */

let shared: { token: string; client: RealtimeClient; refs: number } | null = null;

/**
 * Lấy kết nối dùng chung cho token hiện tại. Mỗi lần gọi phải gọi hàm release() trả về khi không dùng nữa.
 * Khi token đổi (đăng nhập lại), kết nối cũ bị đóng và tạo kết nối mới.
 */
let wakeListenersInstalled = false;
function installWakeListeners() {
  if (wakeListenersInstalled || typeof window === "undefined") return;
  wakeListenersInstalled = true;
  const wake = () => {
    if (document.visibilityState === "visible") shared?.client.reconnectNow();
  };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", wake);
  window.addEventListener("focus", wake);
}

export function acquireRealtimeClient(token: string): { client: RealtimeClient; release: () => void } {
  installWakeListeners();
  if (!shared || shared.token !== token) {
    shared?.client.deactivate();
    shared = { token, client: new RealtimeClient(token), refs: 0 };
  }
  const entry = shared;
  entry.refs += 1;
  entry.client.activate();
  let released = false;
  return {
    client: entry.client,
    release: () => {
      if (released) return;
      released = true;
      entry.refs -= 1;
      // Trễ một chút để tránh đóng/mở liên tục khi chuyển trang hoặc React StrictMode chạy effect 2 lần.
      setTimeout(() => {
        if (entry.refs <= 0 && shared === entry) {
          entry.client.deactivate();
          shared = null;
        }
      }, 1000);
    },
  };
}

export const RealtimeDestinations = {
  messages: "/user/queue/messages",
  notifications: "/user/queue/notifications",
  notificationCount: "/user/queue/notification-count",
  readReceipts: "/user/queue/read-receipts",
  chatUnread: "/user/queue/chat-unread",
  errors: "/user/queue/errors",
} as const;
