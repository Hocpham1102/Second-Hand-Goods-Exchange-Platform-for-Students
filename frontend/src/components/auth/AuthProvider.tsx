"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  School,
  ShieldCheck,
  User,
  UserCheck,
} from "lucide-react";
import {
  AUTH_EVENT,
  AUTH_TOKEN_KEY,
  ApiError,
  authApi,
  clearAuthToken,
  errorMessage,
  getAuthToken,
  setAuthToken,
  userApi,
  type AuthUser,
  type UserProfile,
} from "@/lib/api";
import { Modal, Notice } from "@/components/ui";
import { BrandLogo } from "@/components/BrandLogo";

export interface RegisterInput {
  studentCode: string;
  password: string;
  fullName: string;
  email?: string;
  phone?: string;
  universityName?: string;
  campus?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  isAdmin: boolean;
  login: () => void;
  openLoginModal: () => void;
  loginWithCredentials: (studentCode: string, password: string) => Promise<UserProfile | null>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider missing");
  return context;
}

function toFallbackProfile(authUser: AuthUser): UserProfile {
  return {
    id: authUser.id,
    studentCode: authUser.studentCode,
    email: authUser.email ?? null,
    fullName: authUser.fullName,
    phone: authUser.phone ?? null,
    universityName: authUser.universityName ?? null,
    campus: authUser.campus ?? null,
    avatarUrl: authUser.avatarUrl ?? null,
    trustScore: authUser.trustScore ?? null,
    role: authUser.role,
    status: authUser.status,
    isVerified: authUser.isVerified,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const suppressAuthEventRef = useRef(false);

  const refresh = useCallback(async () => {
    const currentToken = getAuthToken();
    if (!currentToken) {
      setToken(null);
      setUser(null);
      setLoading(false);
      return;
    }
    setToken(currentToken);
    try {
      const res = await userApi.getProfile();
      if (getAuthToken() === currentToken) {
        setToken(currentToken);
        setUser(res.data);
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        getAuthToken() === currentToken
      ) {
        suppressAuthEventRef.current = true;
        clearAuthToken();
        suppressAuthEventRef.current = false;
        setToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
    const onAuthChanged = () => {
      if (suppressAuthEventRef.current) return;
      void refresh();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === AUTH_TOKEN_KEY) {
        void refresh();
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(AUTH_EVENT, onAuthChanged);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(AUTH_EVENT, onAuthChanged);
    };
  }, [refresh]);

  const applyAuthSession = useCallback(async (authUser: AuthUser): Promise<UserProfile | null> => {
    const authToken = authUser.token || "";
    if (!authToken) {
      throw new Error("Máy chủ chưa cấp phiên đăng nhập.");
    }
    suppressAuthEventRef.current = true;
    setAuthToken(authToken);
    suppressAuthEventRef.current = false;
    setToken(authToken);
    try {
      const profileRes = await userApi.getProfile();
      if (getAuthToken() === authToken) {
        setUser(profileRes.data);
        return profileRes.data;
      }
      return null;
    } catch {
      const fallback = toFallbackProfile(authUser);
      if (getAuthToken() === authToken) {
        setUser(fallback);
        return fallback;
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithCredentials = useCallback(
    async (studentCode: string, password: string): Promise<UserProfile | null> => {
      const res = await authApi.login({ studentCode, password });
      return applyAuthSession(res.data);
    },
    [applyAuthSession],
  );

  const register = useCallback(
    async (data: RegisterInput) => {
      const res = await authApi.register(data);
      await applyAuthSession(res.data);
    },
    [applyAuthSession],
  );

  const logout = useCallback(() => {
    suppressAuthEventRef.current = true;
    clearAuthToken();
    suppressAuthEventRef.current = false;
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const openLoginModal = useCallback(() => setOpen(true), []);
  const isAdmin = user?.role === "ROLE_ADMIN";

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAdmin,
        login: openLoginModal,
        openLoginModal,
        loginWithCredentials,
        register,
        logout,
        refresh,
      }}
    >
      {children}
      {open && (
        <AuthModal
          onClose={() => setOpen(false)}
          onLogin={loginWithCredentials}
          onRegister={register}
        />
      )}
    </AuthContext.Provider>
  );
}

const UNIVERSITY_OPTIONS = [
  "Đại học Bách Khoa",
  "Đại học Khoa Học Tự Nhiên",
  "Đại học Công Nghệ Thông Tin",
  "Đại học Kinh Tế - Luật",
  "Đại học Sư Phạm Kỹ Thuật",
  "Khác",
];

const CAMPUS_OPTIONS = [
  "KTX Khu A",
  "KTX Khu B",
  "Cơ sở 1 (Trung tâm)",
  "Khu trọ Làng Đại Học",
  "Khu trọ ngoài KTX",
];

function AuthModal({
  onClose,
  onLogin,
  onRegister,
}: {
  onClose: () => void;
  onLogin: (studentCode: string, password: string) => Promise<UserProfile | null>;
  onRegister: (data: RegisterInput) => Promise<void>;
}) {
  const uid = useId();
  const router = useRouter();
  const pathname = usePathname();
  const [isRegister, setIsRegister] = useState(false);
  const [studentCode, setStudentCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [universityName, setUniversityName] = useState(UNIVERSITY_OPTIONS[0]);
  const [campus, setCampus] = useState(CAMPUS_OPTIONS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (isRegister) {
        await onRegister({
          studentCode: studentCode.trim(),
          password,
          fullName: fullName.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          universityName,
          campus,
        });
        onClose();
      } else {
        const loggedInUser = await onLogin(studentCode.trim(), password);
        onClose();
        const isAlreadyAdminRoute =
          pathname === "/admin" || pathname?.startsWith("/admin/");
        if (loggedInUser?.role === "ROLE_ADMIN" && !isAlreadyAdminRoute) {
          router.push("/admin");
        }
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={isRegister ? "Đăng ký tài khoản sinh viên" : "Đăng nhập bằng MSSV"}
      onClose={onClose}
    >
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
        <BrandLogo size="sm" showText={false} />
        <p className="text-xs leading-relaxed text-slate-600">
          {isRegister
            ? "Tạo tài khoản bằng MSSV để đăng tin, trao đổi đồ cũ và tích lũy điểm tín nhiệm."
            : "Sử dụng Mã số sinh viên (MSSV) để tiếp tục giao dịch an toàn tại khuôn viên trường."}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        {error && <Notice>{error}</Notice>}

        <div className={isRegister ? "grid gap-3 sm:grid-cols-2" : ""}>
          <div>
            <label htmlFor={`${uid}-code`} className="block text-xs font-semibold text-slate-700 mb-1">
              Mã số sinh viên (MSSV) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <UserCheck className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id={`${uid}-code`}
                name="studentCode"
                required
                autoComplete="username"
                maxLength={100}
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="Ví dụ: 20210001"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {isRegister && (
            <div>
              <label htmlFor={`${uid}-name`} className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id={`${uid}-name`}
                  name="fullName"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label htmlFor={`${uid}-password`} className="block text-xs font-semibold text-slate-700 mb-1">
            Mật khẩu <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id={`${uid}-password`}
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={isRegister ? 6 : 1}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "Tối thiểu 6 ký tự" : "Nhập mật khẩu"}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-10 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-2.5 top-2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {isRegister && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-email`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Email sinh viên
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id={`${uid}-email`}
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="an.nv@edu.vn"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <div>
                <label htmlFor={`${uid}-phone`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Số điện thoại / Zalo
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id={`${uid}-phone`}
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0987654321"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-uni`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Trường đại học
                </label>
                <div className="relative">
                  <School className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <select
                    id={`${uid}-uni`}
                    name="universityName"
                    value={universityName}
                    onChange={(e) => setUniversityName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {UNIVERSITY_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item === "Khác" ? "Trường khác" : item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor={`${uid}-campus`} className="block text-xs font-semibold text-slate-700 mb-1">
                  Khuôn viên / KTX
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <select
                    id={`${uid}-campus`}
                    name="campus"
                    value={campus}
                    onChange={(e) => setCampus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {CAMPUS_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </>
        )}

        {!isRegister && (
          <div className="pt-1">
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Điền nhanh tài khoản mẫu
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setStudentCode("20210001");
                  setPassword("123456");
                  setError("");
                }}
                className="rounded-xl border border-slate-200 p-2 text-left transition hover:border-blue-300 hover:bg-blue-50/50"
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                  Sinh viên mẫu
                </span>
                <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                  20210001 / 123456
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudentCode("ADMIN01");
                  setPassword("admin123");
                  setError("");
                }}
                className="rounded-xl border border-purple-200 p-2 text-left transition hover:border-purple-300 hover:bg-purple-50/50"
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-purple-800">
                  <ShieldCheck className="h-3.5 w-3.5 text-purple-600" />
                  Quản trị viên
                </span>
                <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                  ADMIN01 / admin123
                </span>
              </button>
            </div>
          </div>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? "Đang xử lý…" : isRegister ? "Hoàn tất đăng ký" : "Đăng nhập"}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setIsRegister((prev) => !prev);
            setError("");
          }}
          className="w-full py-1 text-center text-sm font-medium text-blue-600 hover:underline"
        >
          {isRegister
            ? "Đã có tài khoản? Đăng nhập ngay"
            : "Chưa có tài khoản? Đăng ký MSSV"}
        </button>
      </form>
    </Modal>
  );
}

export function RequireAuth({
  children,
  title = "Đăng nhập để tiếp tục",
  description = "Dùng Mã số sinh viên (MSSV) để truy cập đầy đủ tính năng trao đổi, nhắn tin và quản lý.",
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
}) {
  const { user, loading, login } = useAuth();
  if (loading) {
    return (
      <p className="py-12 text-center text-slate-500" role="status">
        Đang kiểm tra phiên đăng nhập…
      </p>
    );
  }
  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-sm">
        <div className="mx-auto mb-3 flex justify-center">
          <BrandLogo size="md" showText={false} />
        </div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mx-auto my-3 max-w-md text-sm text-slate-500">{description}</p>
        <button type="button" onClick={login} className="btn-primary">
          Đăng nhập / Đăng ký MSSV
        </button>
      </div>
    );
  }
  return children;
}
