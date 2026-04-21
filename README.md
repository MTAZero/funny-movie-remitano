# Funny Movies

Ứng dụng web chia sẻ video YouTube: đăng ký / đăng nhập, đăng video, danh sách video đã chia sẻ, và **thông báo real-time** khi có video mới (**Socket.io** + hàng đợi **BullMQ** trên **Redis**).

## Cấu trúc repo

| Thư mục | Mô tả |
|--------|--------|
| `api/` | Backend **NestJS** (REST, auth, video, Socket.io, queue) |
| `web/` | Frontend **React + Vite + TypeScript** |

## Yêu cầu môi trường

- **Node.js** ≥ **20.19** (xem [`.nvmrc`](./.nvmrc); cần cho **Mongoose 9** / **mongodb-memory-server** khi chạy test)
- **npm** (đi kèm Node)
- **Docker Desktop** (hoặc Docker Engine + Compose V2) — để chạy MongoDB và Redis qua [`docker-compose.yml`](./docker-compose.yml)

## Cơ sở dữ liệu (Docker Compose)

Infra dùng project name **`funny-movie`** (`mongo` + `redis`). **MongoDB trong file compose hiện không bật auth** — chỉ phù hợp dev local; đừng expose port 27017 ra mạng không tin cậy.

```bash
# Từ thư mục gốc repo
docker compose up -d
docker compose ps   # mongo / redis nên healthy sau vài giây
```

Cấu hình API:

- Trong **git** chỉ có **`api/.env.example`** (mẫu, không chứa secret thật).
- File **`api/.env`** dùng khi chạy máy bạn — **không commit** (đã nằm trong `.gitignore`). Sau khi clone: `cp api/.env.example api/.env` rồi chỉnh nếu cần.

```bash
cd api && cp .env.example .env
# Chỉnh MONGODB_URI / REDIS_URL nếu bạn đổi port hoặc bật auth Mongo sau này
```

API nạp `.env` bằng `@nestjs/config` và kết nối MongoDB qua `MONGODB_URI` — **bật** `docker compose` trước khi `npm run start:dev` để tránh lỗi kết nối.

## Lệnh nhanh

```bash
# API (bật docker compose trước khi API cần DB/Redis)
cd api && npm install && npm run start:dev

# Web
cd web && npm install && npm run dev
```

## Docker — API + web (profile `full`)

Mongo + Redis + **Nest API** + **web tĩnh (nginx)**; nginx proxy `/auth`, `/videos`, `/socket.io` tới container API (FE build với `VITE_API_URL` rỗng = same-origin).

```bash
cp compose.full.env.example .env   # tùy chọn: chỉnh JWT_SECRET
docker compose --profile full up -d --build
```

- **Web:** http://localhost:8080  
- **API:** http://localhost:3000  

Chỉ **Mongo + Redis** (không build API/web): `docker compose up -d` như trước.

File tham chiếu: [`api/Dockerfile`](./api/Dockerfile), [`web/Dockerfile`](./web/Dockerfile), [`web/nginx.conf`](./web/nginx.conf), [`compose.full.env.example`](./compose.full.env.example).

## Test & lint

Cần **Node ≥ 20.19** (xem [`.nvmrc`](./.nvmrc)). Từ thư mục từng package:

| Package | Lint | Unit tests | Ghi chú |
|--------|------|------------|---------|
| **api** | `cd api && npm run lint` | `cd api && npm run test` | E2E HTTP (Jest + Supertest): `cd api && npm run test:e2e` — cần Mongo/Redis (Compose) phù hợp env test. |
| **web** | `cd web && npm run lint` | `cd web && npm run test` | Vitest + Testing Library + jsdom; watch: `cd web && npm run test:watch`. **Coverage:** `cd web && npm run test:cov` → báo cáo terminal + `web/coverage/index.html` (mở bằng trình duyệt). |

- API mặc định (Nest): `http://localhost:3000` (có thể đổi trong `api`).
- Vite dev server: URL in ra terminal (thường `http://localhost:5173`).

**Web (React):** router `/`, `/login`, `/register`, `/share` (trang share cần đăng nhập). JWT lưu `localStorage`; sau khi đăng nhập, kết nối Socket.io tới namespace `/events` và hiện banner khi nhận `video.shared`.

- **CORS:** API đọc `CORS_ORIGIN` (mặc định `http://localhost:5173` nếu không set). Thêm origin production khi deploy (phân tách bằng dấu phẩy nếu cần).
- **`VITE_API_URL`:** Trong `web/` copy [`web/.env.example`](./web/.env.example) → `.env.local`. Mặc định code dùng `http://localhost:3000` (gọi thẳng API + CORS). Để dùng **proxy Vite** (tránh CORS ở dev): đặt `VITE_API_URL=` rỗng trong `.env.local` — `vite.config.ts` proxy `/auth`, `/videos`, `/socket.io` tới port API.

**Auth (API):** `POST /auth/register` (201), `POST /auth/login` (200) — body JSON `{ "email", "password" }`, trả `{ access_token, user }`. `GET /auth/me` cần header `Authorization: Bearer <token>`.

**Video (API):** `POST /videos` (201, Bearer) — body `{ "url": "<YouTube URL hoặc id>" }`; phản hồi ngay với `title` tạm **`Processing…`**, sau đó job nền gọi **YouTube oEmbed** để cập nhật `title` / `description` (tên kênh qua `author_name`) và phát sự kiện socket (xem dưới). `GET /videos` — danh sách mới nhất trước, mỗi phần tử có `id` (string), `youtubeVideoId`, `title`, `description`, `sharedByEmail`, `createdAt`. `GET /videos/:id` — một video.

**Real-time (Socket.io):** namespace **`/events`** (cùng origin/port với API). Khi bắt tay, gửi JWT qua **`auth: { token: "<access_token>" }`** (khuyến nghị), hoặc query **`?token=`**, hoặc header **`Authorization: Bearer`**. Sau khi job làm giàu video xong, server emit **`video.shared`** tới các client đã xác thực, payload: `{ "videoId", "title", "sharedByEmail" }`.

## Quy ước code

Xem [CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md).

## Triển khai từng bước

Xem [CHECKLIST.md](./CHECKLIST.md) (ô đánh dấu + bảng Docker Compose).

## Troubleshooting

- **`Using NodeJS below 20.19.0`** khi chạy `npm test` trong `api/`: cài và chọn Node ≥ **20.19** (vd. `nvm use` theo [`.nvmrc`](./.nvmrc)); cảnh báo đến từ `mongodb-memory-server`, không phải lỗi test.
- **Connection refused** tới Mongo/Redis: chạy `docker compose up -d` từ root repo; đợi healthcheck xong (`docker compose ps`).
- **Port đã được dùng** (`27017`, `6379`): đổi map port trong `docker-compose.yml` và cập nhật `MONGODB_URI` / `REDIS_URL` trong `api/.env`.
- **Reset dữ liệu DB/Redis local**: `docker compose down -v` (xoá cả named volumes; mất hết dữ liệu trong mongo/redis_data).

## Trạng thái

API + web app chức năng chính (auth, share video, danh sách, thông báo socket); README và checklist cập nhật dần theo đề bài Remitano.

## Giấy phép

Chưa xác định.
