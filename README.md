# Sàn Giao Dịch & Trao Đổi Đồ Cũ Sinh Viên (Student Goods Exchange Platform)

Nền tảng hỗ trợ sinh viên tại các trường đại học, ký túc xá đăng bán hoặc **trao đổi (barter)** giáo trình, đồ gia dụng, thiết bị học tập một cách an toàn, nhanh chóng và tiết kiệm.

---

## 📌 1. Kiến Trúc Kỹ Thuật (Tech Stack)

- **Backend**: Java 21 LTS, Spring Boot 3.3.4, Spring Data JPA, Spring Security + JWT, Springdoc OpenAPI (Swagger UI).
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons.
- **Database**: PostgreSQL 16 (triển khai sẵn qua Docker Compose).
- **Lưu trữ ảnh**: Local Storage (mặc định miễn phí 100%) / Sẵn sàng tích hợp Cloudinary.
- **Thời gian thực**: WebSocket (STOMP) cho Chat & Notification.

---

## 🗂️ 2. Cấu Trúc Dự Án (Monorepo)

```text
Second-Hand-Goods-Exchange-Platform-for-Students/
├── backend/                       # Spring Boot 3 REST API (Java 21 + Maven)
│   ├── src/main/java/com/student/exchange/
│   │   ├── config/                # Cấu hình Security, CORS, Swagger, Upload tĩnh, DataInitializer
│   │   ├── controller/            # REST Controllers (Auth, Product, Upload, Health)
│   │   ├── dto/                   # Request / Response DTOs
│   │   ├── entity/                # JPA Entities (User, Product, Category, Role)
│   │   ├── repository/            # Spring Data JPA Repositories
│   │   ├── security/              # JWT Utils, Filter, CustomUserDetailsService
│   │   └── service/               # Nghiệp vụ (Auth, Product, LocalStorage)
│   ├── src/main/resources/
│   │   └── application.yml        # Cấu hình DB, JWT, cổng 8080
│   └── pom.xml
│
├── frontend/                      # Next.js Web App (TypeScript + Tailwind CSS)
│   ├── src/app/                   # App Router (Trang chủ, Chi tiết, Đăng tin, Đăng nhập)
│   ├── src/components/            # UI Components dùng chung
│   ├── package.json
│   └── tailwind.config.ts
│
├── docker-compose.yml             # Khởi chạy PostgreSQL 16 local
└── README.md                      # Tài liệu hướng dẫn & Phân công công việc
```

---

## 👥 3. Bảng Phân Công Công Việc (Team of 4 Matrix)

Dự án được phân chia tối ưu cho **4 thành viên** theo mô hình phối hợp chặt chẽ (2 Backend + 2 Frontend), đảm bảo khối lượng công việc cân bằng:

| Thành viên | Trách nhiệm chính | Nhiệm vụ cụ thể | Vị trí code chính |
| :--- | :--- | :--- | :--- |
| **Thành viên 1**<br>*(Backend Core)* | **Xác thực MSSV, Admin & Chat Realtime** | - Quản lý bảo mật: Đăng ký/Đăng nhập bằng **MSSV**, Spring Security + JWT.<br>- Quản lý hồ sơ sinh viên, Campus/KTX.<br>- Cấu hình Spring WebSocket (STOMP) cho Chat 1-1 và Thông báo đẩy.<br>- Các API quản trị viên (Admin): Duyệt tin, khóa tài khoản vi phạm. | `backend/.../security/`<br>`backend/.../controller/AuthController.java`<br>`backend/.../controller/ChatController.java` |
| **Thành viên 2**<br>*(Backend Core)* | **Quản lý Hàng hóa & Luồng Giao dịch** | - Xây dựng CRUD danh mục và bài đăng đồ cũ.<br>- Xây dựng bộ lọc tìm kiếm (theo Campus, giá, danh mục, đổi/bán).<br>- Tối ưu upload file ảnh bài đăng (Local storage / Cloudinary).<br>- Luồng Đổi đồ (Barter Request), hẹn gặp KTX (`AVAILABLE` $\rightarrow$ `RESERVED` $\rightarrow$ `COMPLETED`).<br>- Hệ thống đánh giá sao và điểm tín nhiệm (Trust Score). | `backend/.../service/ProductService.java`<br>`backend/.../controller/ProductController.java`<br>`backend/.../service/DealService.java`<br>`backend/.../service/LocalStorageService.java` |
| **Thành viên 3**<br>*(Frontend Lead)* | **Giao diện Chung, Auth & Marketplace** | - Thiết lập kiến trúc Next.js (App Router, Tailwind CSS, Responsive di động).<br>- Giao diện Navbar, Sidebar, Footer, Modal Đăng nhập/Đăng ký bằng **MSSV**.<br>- Trang chủ, Bộ lọc đồ cũ theo KTX/Campus, Tìm kiếm từ khóa.<br>- Trang chi tiết sản phẩm, Form đăng tin rao bán / đổi đồ mới.<br>- Tích hợp gọi API Backend (Auth & Product). | `frontend/src/app/page.tsx`<br>`frontend/src/app/products/`<br>`frontend/src/components/auth/`<br>`frontend/src/components/layout/` |
| **Thành viên 4**<br>*(Frontend Core)* | **Giao diện Chat, Đổi đồ & Hồ sơ cá nhân** | - Giao diện Khung chat trực tiếp (kết nối WebSocket client với Backend).<br>- Hộp thoại Đề nghị đổi đồ (Barter Dialog) & Quản lý deal hẹn gặp.<br>- Trang cá nhân sinh viên: Danh sách đồ đang rao, lịch sử giao dịch.<br>- Giao diện Đánh giá sao, báo cáo gian lận (Scam report) & Trang Admin quản trị. | `frontend/src/app/chat/`<br>`frontend/src/app/profile/`<br>`frontend/src/app/admin/`<br>`frontend/src/components/chat/` |

> 💡 **Mẹo phân công**: Nếu nhóm các bạn thích làm theo hướng **Full-stack theo tính năng** (Feature Owner), các bạn có thể chia theo 4 cụm: (1) Auth & Admin, (2) Đăng tin & Tìm kiếm đồ cũ, (3) Luồng Đổi đồ & Tín nhiệm, (4) Chat Real-time & Thông báo.

## 🚀 4. Hướng Dẫn Cài Đặt & Khởi Chạy Local

### Yêu Cầu Môi Trường:
- **Java**: 21 LTS
- **Maven**: 3.9+
- **Node.js**: v20+
- **Docker & Docker Compose** (hoặc cài sẵn PostgreSQL 16)

---

### Bước 1: Khởi động Cơ sở dữ liệu PostgreSQL
Tại thư mục gốc của dự án, mở terminal chạy:
```bash
docker compose up -d
```
> Database `student_exchange_db` sẽ được tạo tự động tại cổng `5432` với user `postgres` / password `postgrespassword`.

---

### Bước 2: Khởi chạy Backend (Spring Boot)
Di chuyển vào thư mục `backend`:
```bash
cd backend
mvn spring-boot:run
```
- Server Backend chạy tại: `http://localhost:8080`
- **Tài liệu Swagger UI**: Truy cập ngay tại: **`http://localhost:8080/swagger-ui.html`**
- **Tài khoản mẫu đăng nhập bằng MSSV**:
  - **Sinh viên**: MSSV: `20210001` | Mật khẩu: `123456`
  - **Quản trị viên**: MSSV: `ADMIN01` | Mật khẩu: `admin123`

---

### Bước 3: Khởi chạy Frontend (Next.js)
Mở một terminal khác, di chuyển vào thư mục `frontend`:
```bash
cd frontend
npm install
npm run dev
```
- Truy cập giao diện người dùng tại: **`http://localhost:3000`**

---

## 📡 5. Các Endpoint API Sẵn Có

| Method | Endpoint | Quyền hạn | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Kiểm tra tình trạng backend hoạt động |
| `POST` | `/api/v1/auth/register` | Public | Đăng ký tài khoản sinh viên bằng **MSSV** (bắt buộc), Mật khẩu, Họ tên |
| `POST` | `/api/v1/auth/login` | Public | Đăng nhập bằng **MSSV** và Mật khẩu nhận JWT Token |
| `GET` | `/api/v1/auth/me` | Bearer Token | Lấy thông tin tài khoản đang đăng nhập theo MSSV |
| `GET` | `/api/v1/products` | Public | Lấy danh sách đồ cũ (có tìm kiếm, lọc theo trường, phân trang) |
| `GET` | `/api/v1/products/{id}` | Public | Xem chi tiết 1 món đồ |
| `POST` | `/api/v1/products` | Bearer Token | Đăng bài bán hoặc trao đổi đồ mới (gắn với người bán là MSSV hiện tại) |
| `POST` | `/api/v1/upload` | Bearer Token | Tải lên hình ảnh sản phẩm (lưu vào `/uploads/`) |

---

## 📖 6. Kế Hoạch Triển Khai Chi Tiết
Xem chi tiết kế hoạch 6 giai đoạn phát triển tại: [project_plan.md](C:/Users/Hoc/.gemini/antigravity-ide/brain/bab17808-4dd2-47cd-8674-2f09ad0805bc/project_plan.md)
