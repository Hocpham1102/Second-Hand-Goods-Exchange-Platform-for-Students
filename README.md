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

## 🤝 6. Luồng Đổi Đồ, Giao Dịch & Tín Nhiệm (Deal & Trust)

Phân hệ dùng nguyên stack Java 21 / Spring Boot 3.3.4 / Spring Data JPA / Spring Security JWT / PostgreSQL 16 và Next.js App Router / TypeScript / Tailwind CSS / Lucide. Không thêm dịch vụ thanh toán hoặc lưu dữ liệu giao dịch trong trình duyệt. JPA tạo các bảng `transactions`, `reviews`, `reports` theo cấu hình `ddl-auto: update` hiện tại.

### Sử dụng trên giao diện

1. Đăng nhập MSSV hoặc đăng ký tài khoản mới. Phiên JWT được dùng chung giữa các trang. Trang chủ và chi tiết món đồ lấy dữ liệu thật từ API.
2. Đăng một món đồ tại `/post`; xem món đồ của mình tại `/inventory`. Món đồ phải ở trạng thái `AVAILABLE` để được chọn trong hộp thoại đổi đồ. Có thể để trống giá khi chỉ nhận trao đổi.
3. Mở `/products/{id}` của người khác, chọn **Đề nghị đổi đồ** và món đồ trong kho, hoặc **Đề nghị mua** nếu có giá bán. Nhập địa điểm KTX/trường, thời gian tương lai và lời nhắn.
4. Theo dõi `/deals`: lọc đề nghị nhận được / đã gửi, hình thức và trạng thái; mở `/deals/{id}` để xem lịch hẹn, lý do đóng và đánh giá. Chủ món đồ chấp nhận hoặc từ chối; người gửi có thể rút đề nghị đang chờ.
5. Sau khi chấp nhận, giao nhận trực tiếp. **Cả hai bên** phải xác nhận đã giao nhận (và thanh toán nếu mua bán) thì giao dịch mới hoàn tất. Mỗi bên đánh giá đối tác 1–5 sao, kèm nhận xét, đúng một lần.
6. Xem `/users/{id}` để đọc tín nhiệm và đánh giá công khai. Báo cáo vấn đề từ giao dịch hoặc hồ sơ người dùng; theo dõi báo cáo đã gửi tại `/reports`. Quản trị viên dùng `/admin/reports` để xác minh hoặc bác bỏ, kèm kết luận.

Có thể thử với hai trình duyệt / cửa sổ riêng: tài khoản mẫu `20210001 / 123456` và một tài khoản mới đăng ký. Tài khoản quản trị mẫu vẫn là `ADMIN01 / admin123`. Không gửi đánh giá cho chính mình hoặc dùng món đồ của tài khoản khác.

### Quy tắc trạng thái & dữ liệu

- Giao dịch: `PENDING → RESERVED → COMPLETED`; nhánh đóng `REJECTED` hoặc `CANCELLED`. Gửi đề nghị chưa giữ chỗ. Chỉ chủ món đồ được chấp nhận / từ chối.
- Món đồ: `AVAILABLE → RESERVED → COMPLETED`. Khi đổi đồ, cả món được yêu cầu và món đem đổi được giữ chỗ / hoàn tất cùng nhau. Giá mua được ghi nhận tại thời điểm gửi đề nghị.
- Khi chấp nhận, các đề nghị đang chờ có sử dụng một trong các món đồ liên quan tự động bị từ chối. Không tự mở lại các đề nghị này khi giao dịch bị hủy; người dùng gửi đề nghị mới nếu muốn.
- Hủy giao dịch đang giữ chỗ sẽ trả cả hai món về `AVAILABLE`, nhưng chỉ được hủy hoặc đổi lịch khi **chưa bên nào xác nhận giao nhận**. Sau một xác nhận, dùng báo cáo nếu có tranh chấp. Xác nhận lặp lại không làm thay đổi kết quả.
- Người gửi được sửa lịch của đề nghị đang chờ. Khi đã giữ chỗ, hai bên có thể cập nhật lịch trước khi có xác nhận; cần thống nhất với đối tác trước khi sửa. Ngày giờ là ISO 8601 không có offset, theo giờ cục bộ của máy chủ; môi trường local hiện dùng Asia/Bangkok (UTC+7).
- Các thao tác ghi chạy trong transaction và khóa PostgreSQL theo thứ tự ID món đồ để ngăn giữ chỗ trùng khi xử lý đồng thời. Đánh giá có ràng buộc duy nhất `(transaction_id, reviewer_id)`.
- Điểm tín nhiệm là trung bình **tất cả đánh giá đã nhận từ giao dịch hoàn tất**, làm tròn hai chữ số. Hồ sơ chưa có đánh giá trả `trustScore: null`, hiển thị “—”; điểm lưu trong `users.trust_score` được cập nhật khi nhận đánh giá.
- Báo cáo có lý do `SCAM`, `NO_SHOW`, `ABUSE`, `OTHER`; trạng thái `OPEN`, `CONFIRMED`, `DISMISSED`. Báo cáo liên quan giao dịch chỉ được gửi bởi người tham gia, nhắm vào đối tác. Nội dung/bằng chứng chỉ người gửi và quản trị viên xem được. Hồ sơ công khai chỉ hiển thị **số vi phạm đã xác minh**. Báo cáo không tự trừ điểm sao hoặc tự khóa tài khoản.
- Mỗi người gửi chỉ có một báo cáo `OPEN` cho cùng tài khoản và cùng giao dịch (hoặc cùng tài khoản nếu không gắn giao dịch). Giao dịch chỉ hai người tham gia được xem / thao tác. API quản trị kiểm tra `ROLE_ADMIN` ở backend.

### API phân hệ (prefix `/api/v1`)

| Method | Endpoint | Chức năng |
| :--- | :--- | :--- |
| GET | `/deals?direction=all&status=PENDING&type=BARTER&page=0&size=12` | Giao dịch của tôi; `direction`: `all`, `incoming`, `outgoing`; bộ lọc trạng thái/loại tùy chọn |
| GET | `/deals/inventory` | Toàn bộ món đồ thuộc tài khoản hiện tại |
| POST | `/deals` | Gửi đề nghị: `productId`, `type`, `offeredProductId` (chỉ đổi đồ), `meetingPlace`, `meetingTime`, `message` |
| GET | `/deals/{id}` | Chi tiết giao dịch và đánh giá của hai bên |
| POST | `/deals/{id}/accept` | Chấp nhận và giữ chỗ |
| POST | `/deals/{id}/reject` | Từ chối, body `{ "reason": "..." }` |
| POST | `/deals/{id}/cancel` | Hủy, body `{ "reason": "..." }` |
| PATCH | `/deals/{id}/meeting` | Cập nhật `meetingPlace`, `meetingTime` |
| POST | `/deals/{id}/confirm` | Xác nhận giao nhận cho người đang đăng nhập |
| POST | `/deals/{id}/reviews` | Body `{ "rating": 5, "comment": "Đúng hẹn, đúng mô tả" }` |
| GET | `/users/{id}/trust` | Tổng quan tín nhiệm công khai |
| GET | `/users/{id}/reviews?page=0&size=12` | Đánh giá công khai, phân trang |
| POST | `/reports` | `reportedUserId`, `transactionId` (tùy chọn), `reason`, `description` (10–2000 ký tự), `evidenceUrl` (HTTP/HTTPS, tùy chọn) |
| GET | `/reports` | Báo cáo do tôi gửi, phân trang |
| GET | `/reports/admin?status=OPEN` | Hàng đợi báo cáo cho quản trị viên |
| POST | `/reports/{id}/resolve` | Quản trị viên kết luận: `status` (`CONFIRMED`/`DISMISSED`), `resolutionNote` |
| GET | `/categories` | Danh mục cho biểu mẫu đăng món đồ |

POST tạo đề nghị/đánh giá/báo cáo trả HTTP `201`. Dữ liệu không hợp lệ trả `400`, chưa đăng nhập `401`, sai quyền `403`, không tìm thấy `404`, trạng thái đã thay đổi/yêu cầu trùng `409`. Response giữ cấu trúc `ApiResponse { success, message, data }`. Phân trang của phân hệ giới hạn `size` từ 1 đến 50. Xem chi tiết schema trong Swagger UI.

Ví dụ gửi đề nghị đổi đồ (thay ID bằng dữ liệu thực của hai tài khoản):

```json
{
  "productId": 1,
  "offeredProductId": 2,
  "type": "BARTER",
  "meetingPlace": "Sảnh KTX Khu A",
  "meetingTime": "2026-12-01T14:00:00",
  "message": "Mình muốn đổi giáo trình, hẹn kiểm tra sách trực tiếp nhé."
}
```

Frontend gọi `/api/v1` và `/uploads` qua Next.js rewrites tới backend, mặc định `http://127.0.0.1:8080`. Có thể đặt `API_PROXY_TARGET` khi chạy/build frontend để đổi địa chỉ backend, hoặc `NEXT_PUBLIC_API_URL` để dùng API trực tiếp (khi đó cần cấu hình CORS tương ứng). Khi đổi biến cấu hình, khởi động lại Next.js; production cần build lại. Không đặt JWT secret trong biến frontend.

### Kiểm thử

Kiểm tra frontend trong thư mục `frontend`:

```bash
npm run lint
npm run build
```

Bộ `DealIntegrationTest` chạy HTTP với Spring Boot và **PostgreSQL thật**, gồm phân quyền, trạng thái hai bên, hủy/đổi lịch, đề nghị trùng, trung bình tín nhiệm, bảo mật báo cáo và chấp nhận đồng thời. Dùng riêng database **`student_exchange_test`**, schema được tạo/xóa mỗi lần chạy; không dùng database phát triển. Test chỉ bật khi `DEAL_INTEGRATION_TESTS=true`.

PowerShell, sau khi PostgreSQL đã chạy:

```powershell
$env:PGPASSWORD = "postgrespassword"
createdb -h localhost -U postgres student_exchange_test # Chỉ cần tạo một lần
$env:DEAL_INTEGRATION_TESTS = "true"
cd backend
mvn test
```

Nếu dùng Docker theo README, thay lệnh `createdb` bằng:

```bash
docker compose exec postgres createdb -U postgres student_exchange_test
```

Có thể đặt `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER`, `TEST_DB_PASSWORD`. Tên database test cố định để tránh nhầm với `student_exchange_db`. Luồng kiểm thử không gửi tin nhắn, không thanh toán, không thay đổi dữ liệu giao dịch phát triển.

## 📖 7. Kế Hoạch Triển Khai Chi Tiết
Xem chi tiết kế hoạch 6 giai đoạn phát triển tại: [project_plan.md](C:/Users/Hoc/.gemini/antigravity-ide/brain/bab17808-4dd2-47cd-8674-2f09ad0805bc/project_plan.md)
