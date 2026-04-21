# Funny Movies

## 1. Giới thiệu

Ứng dụng web chia sẻ video YouTube: **đăng ký / đăng nhập**, **đăng video** (URL hoặc id), **danh sách video** đã chia sẻ (embed iframe), và **thông báo real-time** khi có video mới — backend dùng **NestJS** (REST + **Socket.io**), hàng đợi **BullMQ** trên **Redis**, lưu trữ **MongoDB**.

**Tính năng chính:** auth JWT, share video (parse URL YouTube), làm giàu metadata qua oEmbed + job nền, danh sách sort mới nhất, banner/socket khi có `video.shared`.

## 2. Cấu trúc repo

| Thư mục | Mô tả |
|--------|--------|
| `api/` | Backend **NestJS** (REST, auth, video, Socket.io, BullMQ) |
| `web/` | Frontend **React + Vite + TypeScript** |

Tài liệu thêm: [CHECKLIST.md](./CHECKLIST.md), [PLAN.md](./PLAN.md), [CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md).

## 3. Yêu cầu môi trường (prerequisites)

| Công cụ | Phiên bản / ghi chú |
|--------|---------------------|
| **Node.js** | ≥ **20.19** (xem [`.nvmrc`](./.nvmrc)) |
| **npm** | Đi kèm Node |
| **Docker** | Docker Desktop hoặc Docker Engine + **Compose V2** — để chạy MongoDB, Redis và (tuỳ chọn) build API/web |

## 4. Cài đặt & cấu hình

```bash
git clone <repository-url>
cd "funny movie"   # hoặc tên thư mục bạn đặt
```

Cài dependency từng package:

```bash
cd api && npm install
cd ../web && npm install
```

**Biến môi trường (không commit file `.env` thật):**

| Package | File mẫu | File local |
|--------|----------|------------|
| **api** | [`api/.env.example`](./api/.env.example) | `api/.env` — `cp api/.env.example api/.env` |
| **web** | [`web/.env.example`](./web/.env.example) | `web/.env.local` — `cp web/.env.example web/.env.local` |

- **API:** `MONGODB_URI`, `REDIS_URL`, `JWT_SECRET`, tuỳ chọn `PORT`, `CORS_ORIGIN`.
- **Web:** `VITE_API_URL` — mặc định app dùng `http://localhost:3000` nếu không set; để **proxy Vite** (tránh CORS lúc dev) có thể đặt `VITE_API_URL=` rỗng trong `.env.local` (xem [`web/vite.config.ts`](./web/vite.config.ts)).

**Docker Compose (full stack):** copy [`compose.full.env.example`](./compose.full.env.example) → `.env` ở **root repo** nếu cần đổi `JWT_SECRET` cho container API (profile `full`).

## 5. Cơ sở dữ liệu (database setup)

MongoDB và Redis chạy qua [`docker-compose.yml`](./docker-compose.yml) (project **`funny-movie`**). **Mongo trong compose mặc định không bật auth** — chỉ phù hợp **dev local**; không expose cổng DB ra mạng không tin cậy.

```bash
docker compose up -d
docker compose ps   # mongo / redis: healthy sau vài giây
```

- **URI mặc định (API trên máy host):** `mongodb://localhost:27017/funny_movies`, `redis://localhost:6379` — khớp với `api/.env.example`.
- **Schema:** Mongoose sync/index khi API chạy; không có migration SQL kiểu truyền thống.
- **Seed:** không bắt buộc; có thể tạo user qua UI (đăng ký).

## 6. Chạy ứng dụng (development)

**Bật Mongo + Redis** (bước trên), rồi:

```bash
# Terminal 1 — API
cd api && npm run start:dev
# Mặc định http://localhost:3000

# Terminal 2 — Web
cd web && npm run dev
# Thường http://localhost:5173
```

**Test & lint** (cần Node ≥ 20.19):

| Package | Lint | Unit tests | Ghi chú |
|--------|------|------------|---------|
| **api** | `cd api && npm run lint` | `cd api && npm run test` | E2E: `cd api && npm run test:e2e` — cần Mongo/Redis phù hợp env test. |
| **web** | `cd web && npm run lint` | `cd web && npm run test` | Watch: `cd web && npm run test:watch`. Coverage: `cd web && npm run test:cov` → `web/coverage/index.html`. |

## 7. Docker

### 7.1 Chỉ infra (Mongo + Redis)

```bash
docker compose up -d
```

Dùng khi chạy `api` và `web` bằng `npm` trên máy (debug nhanh).

### 7.2 Full stack — profile `full` (API + web tĩnh)

Build và chạy **API** (image multi-stage [`api/Dockerfile`](./api/Dockerfile)) và **web** (nginx, [`web/Dockerfile`](./web/Dockerfile) + [`web/nginx.conf`](./web/nginx.conf)): nginx phục vụ SPA và proxy `/auth`, `/videos`, `/socket.io` → API (FE build với `VITE_API_URL` rỗng = same-origin).

```bash
cp compose.full.env.example .env   # tùy chọn: chỉnh JWT_SECRET
docker compose --profile full up -d --build
```

| Dịch vụ | URL / cổng host |
|--------|------------------|
| **Web (nginx)** | http://localhost:8080 |
| **API (Nest)** | http://localhost:3000 (`GET /` trả chuỗi hello) |

Dừng và gỡ container (giữ volume DB nếu không dùng `-v`):

```bash
docker compose --profile full down
```

## 8. Luồng reviewer nên thử (usage)

1. Bật **Mongo + Redis** (`docker compose up -d`).
2. Chạy **API** + **web** (hoặc dùng Docker **profile `full`**).
3. Mở web → **Đăng ký** tài khoản → **Đăng nhập**.
4. Vào **Share a movie**, dán URL YouTube hợp lệ → chờ xử lý (title có thể cập nhật sau job oEmbed).
5. Trang chủ hiển thị video; mở **tab/ trình duyệt thứ hai** (user khác hoặc ẩn danh tùy scenario) — khi có share mới, client đã login nhận **banner** + danh sách **cập nhật** (socket `video.shared`).

**Gợi ý biến khi dev:**

- **CORS:** API đọc `CORS_ORIGIN` (mặc định `http://localhost:5173` nếu không set). Thêm origin production khi deploy (phân tách dấu phẩy).

## 9. API & real-time (tóm tắt)

**Auth:** `POST /auth/register` (201), `POST /auth/login` (200) — body `{ "email", "password" }`, trả `{ access_token, user }`. `GET /auth/me` — header `Authorization: Bearer <token>`.

**Video:** `POST /videos` (Bearer) — `{ "url": "<YouTube URL hoặc id>" }`; phản hồi nhanh với `title` tạm **`Processing…`**, job nền cập nhật metadata và emit socket. `GET /videos` — danh sách mới nhất; `GET /videos/:id` — một video.

**Socket.io:** namespace **`/events`**. Bắt tay với JWT: `auth: { token: "<access_token>" }` (hoặc `?token=` / header `Authorization`). Sự kiện **`video.shared`**, payload: `{ "videoId", "title", "sharedByEmail" }`.

## 10. Xử lý sự cố (troubleshooting)

| Hiện tượng | Gợi ý |
|------------|--------|
| Node.js dưới 20.19 khi `npm test` (api) | `nvm use` theo [`.nvmrc`](./.nvmrc). |
| **Connection refused** Mongo/Redis | `docker compose up -d`; đợi healthy (`docker compose ps`). |
| **Port bận** `27017`, `6379`, `3000`, `8080` | Đổi map port trong `docker-compose.yml` và cập nhật `MONGODB_URI` / `REDIS_URL` / URL truy cập. |
| **CORS** từ FE | Đặt `CORS_ORIGIN` trùng origin web (vd. `http://localhost:5173` hoặc `http://localhost:8080`). |
| **JWT / 401** | Kiểm tra `JWT_SECRET` giữa các môi trường; token trong `localStorage` sau login. |
| **Reset DB/Redis local** | `docker compose down -v` (xoá volume — mất dữ liệu). |
| **Web Docker không gọi được API** | Kiểm tra container `api` đã `healthy`/running; nginx proxy trong [`web/nginx.conf`](./web/nginx.conf). |

## Giấy phép

Chưa xác định.
