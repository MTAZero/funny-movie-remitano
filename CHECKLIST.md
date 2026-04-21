# Checklist triển khai — Funny Movies

Dùng file này để **đánh dấu từng bước** (`[ ]` → `[x]` khi xong). Làm **theo thứ tự** trừ khi ghi chú “song song”.

---

## Đề bài có bắt deploy vào đâu không?

**Không.** Đề chỉ nêu: deploy ứng dụng và **đính kèm link** khi nộp ([hướng dẫn submission](https://remi.group/project-for-remitano-developer-submission)). Bạn tự chọn nền tảng (ví dụ **API**: Render / Railway / Fly.io; **MongoDB**: Atlas; **Redis**: Upstash / Redis Cloud; **FE**: Vercel / Netlify / Cloudflare Pages). Quan trọng là link chạy được, env đúng, README ghi rõ.

---

## Định nghĩa Docker Compose (công cụ & dịch vụ)

Mục tiêu: **một `docker-compose.yml` ở root** cho môi trường dev/review thống nhất (không bắt reviewer cài Mongo/Redis tay).

| Service (tên) | Image / build | Port host → container | Volume | Vai trò |
|---------------|----------------|------------------------|--------|---------|
| **`mongo`** | `mongo:7` (hoặc tag LTS bạn chốt) | `27017:27017` | Named volume → `/data/db` | Database chính (User, Video). |
| **`redis`** | `redis:7-alpine` (hoặc `redis:7`) | `6379:6379` | Tùy chọn persistence (`appendonly`) cho dev | Queue Bull/BullMQ + có thể hỗ trợ adapter (tuỳ cách cấu hình). |
| **`api`** *(tuỳ chọn — khi đã có `Dockerfile`)* | `build: ./api` | `3000:3000` (hoặc port bạn cấu hình) | — | Chạy Nest trong container — tiện cho “một lệnh full stack” và CI/review. |
| **`web`** *(tuỳ chọn)* | `build: ./web` hoặc image nginx phục vụ `dist/` | `5173` dev hoặc `80` static | — | Khi muốn `docker compose up` cả FE; có thể bỏ qua lúc dev (chạy `npm run dev` ngoài container). |

**Biến môi trường (tham chiếu từ Compose):**

- **`MONGODB_URI`**: từ máy host kết nối DB trong Compose dùng `mongodb://localhost:27017/DBNAME` (hoặc host `mongo` nếu API chạy trong cùng network Compose: `mongodb://mongo:27017/DBNAME`).
- **`REDIS_URL`**: `redis://localhost:6379` từ host — hoặc `redis://redis:6379` từ trong container API.

**Profile (gợi ý):**

- **`infra`** (mặc định): chỉ `mongo` + `redis` — dev chạy `api` + `web` bằng npm trên máy (debug nhanh).
- **`full`** *(sau)*: thêm `api` (+ `web` nếu có) để một lệnh giống production.

**File kèm theo cần có:**

- `docker-compose.yml` (+ tùy chọn `docker-compose.override.yml` local, **gitignore** nếu chứa secret).
- `api/.env.example` (và `web/.env.example` nếu cần `VITE_*`): **không** commit secret; README hướng dẫn copy thành `.env`.

---

## Bước 1 — Môi trường & repo

- [x] **1.1** Cài **Node ≥ 20.11** (dùng `.nvmrc`; `node -v` kiểm tra).
- [x] **1.2** Cài **Docker Desktop** (hoặc Docker Engine + Compose V2); `docker compose version` chạy được.
- [x] **1.3** Clone / mở repo; `git status` sạch trước khi bắt đầu feature branch (tuỳ team; có thể làm trên `main` nếu solo).
- [x] **1.4** Đọc `CODING_CONVENTIONS.md` và `PLAN.md` (bản tóm tắt kiến trúc).

---

## Bước 2 — Docker Compose chỉ infra (Mongo + Redis)

- [x] **2.1** Tạo `docker-compose.yml` root với service **`mongo`**: port `27017`, named volume, biến/init phù hợp (auth dev hoặc không auth — **ghi rõ trong README**).
- [x] **2.2** Thêm service **`redis`**: port `6379`.
- [x] **2.3** (Tuỳ chọn) **healthcheck** cho `mongo`/`redis` và `depends_on` + condition để API sau này chờ DB sẵn sàng.
- [x] **2.4** Chạy `docker compose up -d` → kiểm tra `docker compose ps` (containers healthy/running).
- [x] **2.5** Tạo **`api/.env.example`**: `MONGODB_URI`, `REDIS_URL`, `JWT_SECRET` (placeholder), v.v.; copy thành `api/.env` (gitignored).
- [x] **2.6** Ghi vào README đoạn: “Bật DB: `docker compose up -d`” và Troubleshooting (port trùng, `down -v`).

---

## Bước 3 — API: MongoDB + schema domain

- [ ] **3.1** Cài **@nestjs/mongoose** (hoặc Prisma Mongo — chốt một đường).
- [ ] **3.2** `MongooseModule.forRootAsync` đọc `MONGODB_URI` từ `ConfigModule`.
- [ ] **3.3** Schema **User** (email unique, password hash, timestamps).
- [ ] **3.4** Schema **Video** (`youtubeVideoId`, `title`, `description`, ref user share, `createdAt`).
- [ ] **3.5** Seed tối thiểu (script npm hoặc doc `mongosh`) nếu cần dữ liệu demo.
- [ ] **3.6** Unit test nhẹ cho helper parse YouTube URL (nếu tách module).

---

## Bước 4 — API: Auth

- [ ] **4.1** bcrypt hash password; không lưu plaintext.
- [ ] **4.2** Đăng ký / đăng nhập; trả **JWT** (hoặc cookie httpOnly nếu bạn chọn).
- [ ] **4.3** Guard + strategy (passport-jwt hoặc tương đương).
- [ ] **4.4** DTO + `class-validator` cho mọi body query cần thiết.
- [ ] **4.5** Unit test AuthService; integration test: register → login → gọi route protected.

---

## Bước 5 — API: Video (REST)

- [ ] **5.1** `POST` share video (URL YouTube) → validate → lưu → trả DTO (id dạng string cho FE).
- [ ] **5.2** `GET` danh sách video (sort mới nhất); populate email người share.
- [ ] **5.3** (Tuỳ chọn) `GET` một video theo id.
- [ ] **5.4** **Không** làm vote — đúng đề bài.
- [ ] **5.5** Integration test: share → list có bản ghi mới.

---

## Bước 6 — API: Queue + Socket.io (real-time + “background jobs”)

- [ ] **6.1** Cài **Bull** hoặc **BullMQ** + adapter Redis; dùng `REDIS_URL`.
- [ ] **6.2** Job sau khi share (vd. fetch title/description từ oEmbed/YouTube API — hoặc tối thiểu placeholder + emit sau job).
- [ ] **6.3** **Socket.io** gateway Nest; xác thực socket (JWT query/header).
- [ ] **6.4** Emit tới user đã login: payload **video title** + **email/tên người share**.
- [ ] **6.5** Test: mock queue hoặc integration với Redis từ Compose.

---

## Bước 7 — Web (React + Vite + TS)

- [ ] **7.1** Router: `/`, `/login`, `/register`, `/share` (protected).
- [ ] **7.2** UI guest: form login/register (wireframe).
- [ ] **7.3** UI logged-in: header welcome, Share, Logout.
- [ ] **7.4** Danh sách video: iframe YouTube + title + shared by + description (**không** vote).
- [ ] **7.5** Trang share: nhập URL → POST API → feedback lỗi/loading.
- [ ] **7.6** Toast/banner khi nhận sự kiện socket.
- [ ] **7.7** Cấu hình **CORS** / base URL API (`VITE_API_URL`); dev proxy nếu cần.

---

## Bước 8 — Test & chất lượng

- [ ] **8.1** API: đủ unit + integration theo đề (Jest đã có sẵn trong Nest).
- [ ] **8.2** Web: Vitest + RTL cho vài component/hook quan trọng.
- [ ] **8.3** `npm run lint` / `npm run test` pass ở `api` và `web` (ghi script trong README).

---

## Bước 9 — Docker “đủ bộ” (tuỳ chọn nhưng cộng điểm)

- [ ] **9.1** `Dockerfile` multi-stage cho **`api`** (build → prod node image).
- [ ] **9.2** (Tuỳ chọn) build **static `web`** + nginx, hoặc chỉ doc cách host static.
- [ ] **9.3** Cập nhật `docker-compose.yml` profile **`full`**: `mongo`, `redis`, `api` (+ `web` nếu có).
- [ ] **9.4** README: lệnh build/run Docker end-to-end; env mẫu cho container.

---

## Bước 10 — README đủ mục đề bài

- [ ] **10.1** Introduction — mục đích, feature chính.
- [ ] **10.2** Prerequisites — phiên bản Node, Docker.
- [ ] **10.3** Installation & configuration — clone, `npm install`, `.env`.
- [ ] **10.4** Database setup — compose, URI, seed/migrate/sync.
- [ ] **10.5** Running — API + web + chạy test.
- [ ] **10.6** Docker — compose infra và (nếu có) full stack.
- [ ] **10.7** Usage — luồng reviewer nên thử (đăng ký → share → thông báo).
- [ ] **10.8** Troubleshooting — port, CORS, Mongo refused, Redis, JWT.

---

## Bước 11 — Deploy & nộp bài

- [ ] **11.1** Tạo Mongo Atlas (hoặc tương đương); whitelist IP / connection string.
- [ ] **11.2** Deploy API + set env (JWT, Mongo, Redis, CORS origin FE).
- [ ] **11.3** Deploy FE; `VITE_API_URL` trỏ API public HTTPS.
- [ ] **11.4** Kiểm tra end-to-end trên production: auth, share, list, notification.
- [ ] **11.5** Thêm **link production** vào README và/hoặc form nộp Remitano.
- [ ] **11.6** Self-review: commit history hợp lý, không secret trong repo.

---

## Liên kết nhanh

| Tài liệu | Mục đích |
|----------|-----------|
| [PLAN.md](./PLAN.md) | Lộ trình chi tiết theo giai đoạn |
| [CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md) | Quy ước code |
| [README.md](./README.md) | Mô tả & lệnh (cập nhật dần) |

Khi hoàn thành một bước lớn, **commit** theo phong cách nhỏ, rõ message (xem gợi ý trong `PLAN.md`).
