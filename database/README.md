# CampusExchange — Database (PostgreSQL 16)

Thư mục `database/` chứa bộ script SQL sạch dùng cho nộp bài (`Source code + Database`) và triển khai local/cloud. Dữ liệu được xuất từ schema JPA/Hibernate và `DataInitializer.java` (không dính dữ liệu test E2E, không chứa lệnh riêng của `psql` như `\restrict`/`\unrestrict`, không có `OWNER TO`, `GRANT`, hay `COPY FROM stdin`).

## 1. Thành phần trong thư mục

| File | Nội dung |
| --- | --- |
| [`init_full.sql`](init_full.sql) | **Khuyên dùng**: gộp cấu trúc bảng + dữ liệu mẫu trong một transaction (`BEGIN; ... COMMIT;`). |
| [`schema.sql`](schema.sql) | Chỉ cấu trúc database: 11 bảng, 9 identity sequence, khóa chính/ngoại, unique/check constraint và index. |
| [`seed.sql`](seed.sql) | Chỉ dữ liệu mẫu (`INSERT INTO ...`) theo đúng thứ tự khóa ngoại và lệnh reset sequence (`setval`). |

## 2. Cấu hình kết nối mặc định

Theo `docker-compose.yml` và `backend/src/main/resources/application.yml`:

- **DBMS**: PostgreSQL 16 (tương thích PostgreSQL 14–18)
- **Host / Port**: `localhost:5433` (Docker Compose) hoặc cổng PostgreSQL trên máy bạn (`5432`)
- **Database**: `student_exchange_db`
- **User / Password**: `postgres` / `postgrespassword`
- **Timezone**: `Asia/Ho_Chi_Minh`

## 3. Hướng dẫn tạo & import database

### Cách 1: pgAdmin 4 / DBeaver (khuyên dùng khi chấm bài)
1. Tạo database trống tên `student_exchange_db` (Encoding: `UTF8`).
2. Mở **Query Tool** (pgAdmin) / **SQL Editor** (DBeaver) đang kết nối vào `student_exchange_db`.
3. Mở file `database/init_full.sql` và bấm **Run / Execute**.
   - Hoặc chạy lần lượt `database/schema.sql` rồi `database/seed.sql`.

### Cách 2: Dòng lệnh (`psql`)
```bash
psql -U postgres -h localhost -p 5433 -c "CREATE DATABASE student_exchange_db;"
psql -U postgres -h localhost -p 5433 -d student_exchange_db -v ON_ERROR_STOP=1 -f database/init_full.sql
```
Hoặc chạy tách từng file:
```bash
psql -U postgres -h localhost -p 5433 -d student_exchange_db -v ON_ERROR_STOP=1 -f database/schema.sql
psql -U postgres -h localhost -p 5433 -d student_exchange_db -v ON_ERROR_STOP=1 -f database/seed.sql
```

### Cách 3: Docker Compose + Spring Boot
```bash
docker compose up -d
```
Sau đó chạy backend Spring Boot. Backend đã bật `hibernate.ddl-auto: update` và có `DataInitializer` (idempotent), nên:
- Nếu DB trống → backend tự tạo bảng và nạp dữ liệu mẫu.
- Nếu DB đã import `init_full.sql` → backend chạy bình thường, **không** báo lỗi schema và **không** nhân đôi dữ liệu.

### Cách 4: Cloud PostgreSQL (Neon / Supabase / Render / Railway)
- Mở SQL Editor của project PostgreSQL trống, dán toàn bộ `init_full.sql` và bấm **Run** (hoặc chạy `psql "<DATABASE_URL>" -v ON_ERROR_STOP=1 -f database/init_full.sql`).

## 4. Tổng quan 11 bảng & dữ liệu mẫu

| Bảng | Số dòng mẫu | Vai trò / Khóa ngoại chính |
| --- | ---: | --- |
| `categories` | 5 | Danh mục sản phẩm (`name`, `slug` unique). |
| `users` | 7 | Tài khoản sinh viên & quản trị (`student_code`, `email` unique; `role`: `ROLE_STUDENT`/`ROLE_ADMIN`/`ROLE_MODERATOR`; `status`: `ACTIVE`/`LOCKED`). |
| `products` | 17 | Tin đăng mua/bán/đổi đồ (FK: `category_id` → `categories`, `seller_id` → `users`; `status`: `AVAILABLE`/`RESERVED`/`COMPLETED`/`HIDDEN`). |
| `product_images` | 18 | Ảnh sản phẩm (FK: `product_id` → `products`). |
| `transactions` | 7 | Giao dịch mua hoặc trao đổi (FK: `requester_id`, `owner_id` → `users`, `product_id`, `offered_product_id` → `products`; `type`: `PURCHASE`/`BARTER`; `status`: `PENDING`/`RESERVED`/`COMPLETED`/`REJECTED`/`CANCELLED`). |
| `reviews` | 3 | Đánh giá sau giao dịch (FK: `transaction_id`, `reviewer_id`, `recipient_id`; unique `(transaction_id, reviewer_id)`). |
| `reports` | 4 | Báo cáo vi phạm (FK: `reporter_id`, `reported_user_id`, `resolved_by_id`, `transaction_id`; `reason`: `SCAM`/`NO_SHOW`/`ABUSE`/`OTHER`; `status`: `OPEN`/`CONFIRMED`/`DISMISSED`). |
| `report_evidence_urls` | 6 | Ảnh bằng chứng báo cáo (FK: `report_id` → `reports`; PK `(report_id, sort_order)`). |
| `chat_conversations` | 4 | Hội thoại giữa người mua và người bán (FK: `buyer_id`, `seller_id` → `users`, `product_id` → `products`). |
| `chat_messages` | 9 | Nội dung tin nhắn (FK: `conversation_id` → `chat_conversations`, `sender_id` → `users`). |
| `notifications` | 7 | Thông báo hệ thống (FK: `recipient_id`, `sender_id` → `users`). |

## 5. Tài khoản mẫu (mật khẩu mã hóa BCrypt)

| Vai trò | Mã số (`studentCode`) | Mật khẩu | Trạng thái |
| --- | --- | --- | --- |
| Admin | `ADMIN01` | `admin123` | `ACTIVE` |
| Sinh viên | `20210001` (và `20210002`, `20220105`, `20220218`, `20230042`) | `123456` | `ACTIVE` |
| Sinh viên | `20210099` | `123456` | `LOCKED` |

> Các ảnh mẫu `/uploads/demo-*.jpg` và `/uploads/evidence-*.jpg` được đóng gói sẵn trong backend (`backend/src/main/resources/static/uploads/`).
