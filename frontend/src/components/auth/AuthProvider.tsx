"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, ApiError, errorMessage, json } from "@/lib/api";
import type { User } from "@/lib/types";
import { Modal, Notice } from "@/components/ui";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: () => void;
  logout: () => void;
  refresh: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider missing");
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const refresh = useCallback(async () => {
    const token = localStorage.getItem("campus-token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const current = await api<User>("/auth/me");
      if (localStorage.getItem("campus-token") === token) setUser(current);
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 403) &&
        localStorage.getItem("campus-token") === token
      ) {
        localStorage.removeItem("campus-token");
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(refresh);
    const changed = () => {
      void refresh();
    };
    window.addEventListener("storage", changed);
    window.addEventListener("campus-auth", changed);
    return () => {
      window.removeEventListener("storage", changed);
      window.removeEventListener("campus-auth", changed);
    };
  }, [refresh]);
  function logout() {
    localStorage.removeItem("campus-token");
    setUser(null);
  }
  return (
    <AuthContext.Provider
      value={{ user, loading, login: () => setOpen(true), logout, refresh }}
    >
      {children}
      {open && (
        <AuthModal
          onClose={() => setOpen(false)}
          onSuccess={(user) => {
            setUser(user);
            setOpen(false);
          }}
        />
      )}
    </AuthContext.Provider>
  );
}
function AuthModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: (user: User) => void;
}) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const user = await api<User>(
        register ? "/auth/register" : "/auth/login",
        {
          method: "POST",
          body: json(Object.fromEntries(form.entries())),
        },
      );
      if (!user.token) throw new Error("Máy chủ chưa cấp phiên đăng nhập.");
      localStorage.setItem("campus-token", user.token);
      onSuccess(user);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={register ? "Đăng ký tài khoản sinh viên" : "Đăng nhập bằng MSSV"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice>{error}</Notice>}
        <label className="field-label">
          Mã số sinh viên
          <input
            className="field"
            name="studentCode"
            required
            autoComplete="username"
            maxLength={100}
          />
        </label>
        {register && (
          <>
            <label className="field-label">
              Họ và tên
              <input
                className="field"
                name="fullName"
                required
                maxLength={100}
                autoComplete="name"
              />
            </label>
            <label className="field-label">
              Trường đại học
              <input className="field" name="universityName" maxLength={200} />
            </label>
            <label className="field-label">
              Khu vực / KTX
              <input className="field" name="campus" maxLength={200} />
            </label>
          </>
        )}
        <label className="field-label">
          Mật khẩu
          <input
            className="field"
            name="password"
            type="password"
            required
            minLength={register ? 6 : 1}
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        {!register && (
          <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800">
            Tài khoản mẫu: <strong>20210001</strong> / <strong>123456</strong>
          </p>
        )}
        <button disabled={busy} className="btn-primary w-full">
          {busy ? "Đang xử lý…" : register ? "Tạo tài khoản" : "Đăng nhập"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setRegister(!register);
            setError("");
          }}
          className="w-full text-sm font-medium text-blue-600"
        >
          {register
            ? "Đã có tài khoản? Đăng nhập"
            : "Chưa có tài khoản? Đăng ký MSSV"}
        </button>
      </form>
    </Modal>
  );
}
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading, login } = useAuth();
  if (loading)
    return (
      <p className="py-12 text-center text-slate-500" role="status">
        Đang kiểm tra phiên đăng nhập…
      </p>
    );
  if (!user)
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="text-lg font-bold">Đăng nhập để quản lý giao dịch</h2>
        <p className="my-3 text-sm text-slate-500">
          Dùng MSSV để gửi đề nghị, theo dõi lịch hẹn và đánh giá đối tác.
        </p>
        <button onClick={login} className="btn-primary">
          Đăng nhập / Đăng ký
        </button>
      </div>
    );
  return children;
}
