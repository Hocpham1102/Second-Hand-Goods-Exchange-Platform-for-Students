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

## 👥 3. Bảng Phân Công Công Việc Theo Chức Năng (Feature-Based Matrix)

Dự án được phân chia theo **4 phân hệ chức năng độc lập (Feature Owners)**. Mỗi thành viên chịu trách nhiệm trọn gói từ Backend (API, logic, database) đến Frontend (giao diện, kết nối API) cho chức năng của mình:

| Thành viên | Phân hệ chức năng | Nhiệm vụ Backend (Spring Boot) | Nhiệm vụ Frontend (Next.js) | File / Thư mục chính phụ trách |
| :--- | :--- | :--- | :--- | :--- |
| **Thành viên 1** | **Xác thực MSSV, Hồ sơ Sinh viên & Quản trị (Auth & Admin)** | - Đăng ký, Đăng nhập bằng **MSSV**, Spring Security 6 + JWT.<br>- Quản lý thông tin sinh viên, trường, KTX.<br>- Phân quyền `ROLE_STUDENT` và `ROLE_ADMIN`.<br>- API Admin: Quản lý người dùng, khóa tài khoản vi phạm. | - Modal & Trang Đăng ký / Đăng nhập bằng MSSV.<br>- Trang Hồ sơ cá nhân (Profile, cập nhật KTX/Trường, avatar).<br>- Trang Dashboard cho Admin (quản lý danh sách sinh viên). | **BE**: `security/`, `AuthController.java`, `User.java`<br>**FE**: `src/components/auth/`, `src/app/profile/`, `src/app/admin/` |
| **Thành viên 2** | **Chợ Đồ Cũ, Đăng Tin & Tìm Kiếm (Marketplace & Search)** | - CRUD Danh mục (Category) và Bài đăng đồ cũ (Product).<br>- API Upload ảnh sản phẩm (Local storage / Cloudinary).<br>- API Tìm kiếm & Phân trang: Lọc theo Campus/KTX, giá, loại tin (Đổi/Bán). | - Trang chủ hiển thị danh mục, tin mới, tin đổi đồ.<br>- Bộ lọc tìm kiếm thông minh theo Campus/KTX.<br>- Form Đăng tin bán / đổi đồ mới kèm xem trước ảnh.<br>- Trang Chi tiết sản phẩm (thông tin món đồ, người bán). | **BE**: `ProductController.java`, `ProductService.java`, `UploadController.java`<br>**FE**: `src/app/page.tsx`, `src/app/products/`, `src/app/post/` |
| **Thành viên 3** | **Luồng Đổi Đồ (Barter), Giao Dịch & Tín Nhiệm (Deal & Trust)** | - Nghiệp vụ Đề nghị đổi đồ (Barter Request: chọn món đồ đổi).<br>- Quản lý trạng thái deal: `AVAILABLE` $\rightarrow$ `RESERVED` $\rightarrow$ `COMPLETED`.<br>- Hệ thống Đánh giá sao (Review) & Tính điểm tín nhiệm (Trust Score).<br>- Chức năng Báo cáo gian lận (Scam report / Bom hàng). | - Hộp thoại "Đề nghị đổi đồ" (chọn đồ trong kho cá nhân).<br>- Trang Quản lý Deal / Lịch sử giao dịch hẹn gặp KTX.<br>- Modal Đánh giá sao & Nhận xét sau khi giao dịch xong.<br>- Form Tố cáo tài khoản gian lận. | **BE**: `Transaction.java`, `Review.java`, `DealService.java`<br>**FE**: `src/app/deals/`, `src/components/deal/`, `src/components/review/` |
| **Thành viên 4** | **Chat Trực Tiếp Realtime & Thông Báo (Chat & Notification)** | - Cấu hình Spring WebSocket (STOMP + SockJS).<br>- Quản lý tin nhắn theo cặp (Người mua - Người bán - Món đồ).<br>- Lưu lịch sử chat vào DB, đánh dấu đã đọc (`isRead`).<br>- Hệ thống Thông báo đẩy: Báo có tin nhắn mới, có người hẹn đổi đồ. | - Khung Chat trực tiếp thời gian thực (gắn với từng món đồ).<br>- Danh sách các cuộc hội thoại gần đây.<br>- Mẫu câu hỏi nhanh sinh viên (*"Còn đồ không bạn?", "Hẹn ở sảnh KTX nhé"*).<br>- Chuông thông báo (Notification popup) trên Navbar. | **BE**: `WebSocketConfig.java`, `ChatController.java`, `Message.java`<br>**FE**: `src/app/chat/`, `src/components/chat/`, `src/components/notification/` |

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
