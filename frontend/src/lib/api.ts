export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const token =
    typeof window !== "undefined" ? localStorage.getItem("campus-token") : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}${path}`,
      { ...options, headers, cache: "no-store" },
    );
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Vui lòng thử lại.", 0);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    if (
      response.status === 401 &&
      typeof window !== "undefined" &&
      localStorage.getItem("campus-token") === token
    ) {
      localStorage.removeItem("campus-token");
      window.dispatchEvent(new Event("campus-auth"));
    }
    const details =
      body?.data && typeof body.data === "object"
        ? Object.values(body.data).join(". ")
        : "";
    throw new ApiError(
      details ||
        body?.message ||
        (response.status === 401 || response.status === 403
          ? "Vui lòng đăng nhập hoặc kiểm tra quyền truy cập."
          : "Không thể xử lý yêu cầu. Vui lòng thử lại."),
      response.status,
    );
  }
  return body.data as T;
}
export const json = (value: unknown) => JSON.stringify(value);
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Đã xảy ra lỗi. Vui lòng thử lại.";
