# Hướng Dẫn Deploy CampusExchange Lên Vercel

Dự án là monorepo gồm:
- `frontend/` — Next.js 16 (App Router) → **Deploy lên Vercel**
- `backend/` — Spring Boot 3.3.4 (Java 21, STOMP WebSocket `/ws`, Upload `/uploads/**`) → **Deploy lên Render / Railway / Fly.io** (vì Vercel không chạy Java Spring Boot, PostgreSQL hoặc WebSocket stateful)
- **PostgreSQL 16** → **Neon / Supabase / Render Postgres / Railway Postgres**

---

## Bước 1: Tạo PostgreSQL trên Cloud
Bạn có thể dùng **Neon** (free tier), **Supabase**, hoặc **Render PostgreSQL**.
Lấy chuỗi kết nối dạng:
- `postgresql://<user>:<password>@<host>:<port>/<dbname>?sslmode=require` (hoặc từng biến `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).

---

## Bước 2: Deploy Backend (`backend/`)
Đã chuẩn bị sẵn [`backend/Dockerfile`](backend/Dockerfile) và [`backend/docker-entrypoint.sh`](backend/docker-entrypoint.sh) hỗ trợ tự động đọc `PORT` và chuyển đổi `DATABASE_URL` (`postgres://` / `postgresql://`) sang JDBC cho Spring Boot.

Ví dụ trên **Render** (hoặc **Railway**):
1. Tạo **New Web Service** từ repo GitHub này.
2. Cấu hình:
   - **Root Directory**: `backend`
   - **Runtime / Environment**: `Docker` (tự dùng `backend/Dockerfile`)
   - **Health Check Path**: `/api/v1/health`
3. Thêm **Environment Variables** cho Backend:
   - `DATABASE_URL` = chuỗi `postgresql://...` từ Bước 1 (hoặc dùng `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`)
   - `JWT_SECRET` = chuỗi Base64 256-bit+ ngẫu nhiên (tạo bằng `openssl rand -base64 32`)
   - `CORS_ALLOWED_ORIGINS` = `https://<ten-project>.vercel.app,https://*.vercel.app`
   - `WS_ALLOWED_ORIGINS` = `https://<ten-project>.vercel.app,https://*.vercel.app`
   - `UPLOAD_DIR` = `/app/uploads` (tùy chọn gắn Persistent Disk vào `/app/uploads` nếu không muốn mất ảnh người dùng tải lên khi container restart; riêng ảnh mẫu `demo-*.jpg` và `evidence-*.jpg` đã đóng gói sẵn trong JAR).
4. Sau khi deploy xong, kiểm tra `https://<backend-domain>/api/v1/health` trả về `{"success":true,...,"data":{"status":"UP",...}}`.

---

## Bước 3: Deploy Frontend (`frontend/`) lên Vercel
1. Vào [Vercel Dashboard](https://vercel.com/new) → **Add New Project** → chọn repo GitHub.
2. Tại **Configure Project**:
   - **Root Directory**: chọn **`frontend`** *(bắt buộc cho monorepo)*
   - **Framework Preset**: `Next.js` (tự nhận qua `frontend/vercel.json`)
3. Thêm **Environment Variables** trên Vercel:
   - `NEXT_PUBLIC_API_URL` = `https://<backend-domain>/api/v1`
   - `NEXT_PUBLIC_WS_URL` = `https://<backend-domain>/ws` *(tùy chọn; nếu bỏ trống hệ thống tự suy ra từ `NEXT_PUBLIC_API_URL`)*
   - `NEXT_PUBLIC_WS_TRANSPORT` = `sockjs`
   - *(Không nên chỉ dùng `API_PROXY_TARGET` mà bỏ trống `NEXT_PUBLIC_API_URL` trên Vercel, vì Vercel rewrites không proxy được kết nối WebSocket nâng cấp).*
4. Nhấn **Deploy**.
5. Sau khi có domain chính thức từ Vercel (ví dụ `https://campus-exchange.vercel.app`), cập nhật lại `CORS_ALLOWED_ORIGINS` và `WS_ALLOWED_ORIGINS` ở Backend cho khớp domain đó (có thể giữ kèm `,https://*.vercel.app` cho Preview Deployments) rồi redeploy/restart Backend nếu vừa đổi env.

---

## Bước 4: Kiểm tra nhanh sau khi Deploy
- Mở `https://<ten-project>.vercel.app`: danh sách sản phẩm + ảnh mẫu hiển thị bình thường.
- Đăng nhập thử với tài khoản mẫu:
  - Sinh viên: `20210001` / `123456`
  - Admin: `ADMIN01` / `admin123`
- Thử Chat realtime (`/chat`) và Chuông thông báo (kiểm tra DevTools Network không bị lỗi CORS hoặc Mixed Content).
- Thử đăng tin / tải ảnh lên.
