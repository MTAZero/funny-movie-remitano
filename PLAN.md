# Kế hoạch triển khai — Funny Movies

Checklist từng bước có ô đánh dấu: **[CHECKLIST.md](./CHECKLIST.md)**.

Tài liệu này mô tả lộ trình theo giai đoạn: làm **theo thứ tự** (có chỗ có thể song song BE/FE khi API đã ổn).

**Quyết định infra:** **MongoDB + Redis** (khi cần queue/socket) chạy qua **Docker Compose** để reviewer và dev local không phải cài DB/Redis trên máy — chỉ cần Docker + Node.

---

## Docker Compose — luồng chạy thuận tiện nhất

1. **Sớm** (ngay Giai đoạn 0–1): thêm `docker-compose.yml` (hoặc `compose.yaml`) ở **root repo** với ít nhất:
   - **`mongo`**: image **`mongo`** (LTS/major ổn định), port map **`27017:27017`**, **named volume** cho `/data/db`. Tuỳ chọn auth dev: biến `MONGO_INITDB_ROOT_USERNAME` / `MONGO_INITDB_ROOT_PASSWORD` hoặc URI không auth tối giản chỉ cho local (document rõ rủi ro).
   - (Khi làm Giai đoạn 4) thêm **`redis`**: port `6379`, volume tùy chọn.
2. File **`.env.example`** (và hướng dẫn README) với:
   - `MONGODB_URI=mongodb://localhost:27017/funny_movies` (hoặc `mongodb://USER:PASS@localhost:27017/...` nếu bật auth).
   - Sau này: `REDIS_URL=redis://localhost:6379`.
3. **Một lệnh khởi động DB:** `docker compose up -d` (chỉ infra). API vẫn chạy trên host: `cd api && npm run start:dev` — attach debugger và reload nhanh hơn so với nhét Nest trong container lúc dev (tuỳ chọn sau: thêm service `api` vào compose cho CI/reviewer “one command”).
4. **Tắt / xoá volume** khi cần DB sạch: ghi rõ trong README/Troubleshooting (`docker compose down -v`).

Gợi ý **profile** (Compose) nếu muốn tách: `docker compose --profile dev up -d` chỉ mongo, `--profile full` thêm redis khi đã code queue.

---

## Giai đoạn 0 — Chuẩn bị

1. Xác nhận **Node ≥ 20.19** (`nvm use` / `.nvmrc`; toolchain Mongo/Mongoose hiện tại).
2. Cài **Docker Desktop** (hoặc Docker Engine + Compose plugin) — bắt buộc cho luồng DB/Redis ở trên.
3. Chạy **`docker compose up -d`** (mongo; + redis khi đã có trong file) → kiểm tra **`27017`** (và `6379`) mở trên `localhost`.
4. Copy **`.env.example` → `api/.env`** (không commit) và chỉnh **`MONGODB_URI`** trùng với service `mongo` trong Compose.
5. Quyết định **format URL YouTube** cần hỗ trợ (watch, short, youtu.be) và cách lấy **video id**.

---

## Giai đoạn 1 — Database & domain phía API

1. Chọn ODM/driver nhất quán — gợi ý **Mongoose** (`@nestjs/mongoose`) + schema/class cho **User** và **Video**; hoặc **Prisma** với provider MongoDB (workflow schema khác SQL — dùng `db push` / migrate theo doc Prisma).
2. **`MONGODB_URI`** (hoặc `DATABASE_URL` nếu Prisma) đọc từ env, trỏ tới Mongo trong Compose.
3. **`User`**: email (unique), password hash, timestamps (`createdAt` / `updatedAt`).
4. **`Video`**: `youtubeVideoId`, `title`, `description`, ref tới user share (`sharedBy` / `userId`), `createdAt` — sort list theo `createdAt` giảm dần.
5. Đồng bộ schema với DB khi Mongo đã `up` (Mongoose auto index tùy cấu hình; Prisma: lệnh trong README) — **bật compose trước**.
6. Ghi chú seed tối thiểu (nếu reviewer cần dữ liệu mẫu): script npm hoặc `mongosh`/`docker compose exec mongo mongosh ...`.

---

## Giai đoạn 2 — Auth (NestJS)

1. Cài **passport-jwt** (hoặc session) + bcrypt hash mật khẩu.
2. Endpoint **đăng ký** + **đăng nhập** (trả JWT hoặc cookie).
3. **Guard** bảo vệ route cần login; DTO + validation (`class-validator`).
4. Test **unit** (service auth) + **integration** (register → login → route protected) — integration dùng Mongo thật: bật Compose hoặc URI trỏ Mongo test (có thể tách service `mongo` thứ hai / port khác trong compose nếu cần).

---

## Giai đoạn 3 — Video REST API

1. **POST** share video: body chứa URL hoặc id YouTube → validate → lưu DB → trả entity.
2. **GET** danh sách video (sort mới nhất), kèm thông tin người share (email hoặc display) — populate/join theo ref user nếu dùng Mongoose.
3. (Tuỳ chọn) **GET** một video theo id.
4. Không implement **vote** — đúng đề bài.
5. Test: unit (parsing URL, map dto) + integration (flow share → list).

---

## Giai đoạn 4 — Real-time + background job

1. Bật service **`redis`** trong Compose (nếu chưa có); `Bull`/`BullMQ` dùng `REDIS_URL=redis://localhost:6379`.
2. Queue xử lý sau khi share (vd. fetch metadata YouTube, hoặc chỉ delay/routing).
3. Sau khi job hoàn thành (hoặc sau share thành công — tuỳ thiết kế), **emit Socket.io**: payload gồm **video title** + **tên/email người share**.
4. **Socket gateway** Nest: authenticate connection (JWT query/header).
5. Test integration: Redis thật qua Compose local, hoặc mock khi CI không có Docker.

---

## Giai đoạn 5 — Frontend (React + Vite + TS)

1. Router: `/` (list + header), `/login`, `/register`, `/share` (protected).
2. Trang **guest**: form login/register (wireframe 1).
3. Trang **đã login**: header welcome + nút Share + Logout (wireframe 2–3).
4. **Danh sách video**: embed YouTube iframe (dùng id), title, shared by, description (wireframe — không vote).
5. **Form share**: nhập URL, gọi API, xử lý lỗi/loading.
6. **Toast/banner** khi nhận socket event (title + sharer).
7. Lưu token (httpOnly cookie tốt hơn localStorage nếu backend hỗ trợ; không thì document trade-off).

---

## Giai đoạn 6 — Test bổ sung

1. **API**: cover service quan trọng + ít nhất vài integration test end-to-end HTTP (supertest).
2. **Web**: **Vitest** + **React Testing Library** — component chính hoặc hook gọi API (mock fetch).
3. Đảm bảo `npm test` / script rõ trong README từng package.

---

## Giai đoạn 7 — Docker hoàn chỉnh & README

1. **Hoàn thiện `docker-compose.yml`:** đảm bảo **mongo + redis** ổn định; **tuỳ chọn** thêm service **`api`** (build từ `Dockerfile`) để reviewer chạy `docker compose up --build` một lần (kèm doc env).
2. **`Dockerfile`** cho API (multi-stage nếu cần); env qua `.env.example`.
3. **`README.md` root** theo đề: Introduction, Prerequisites (**Docker + Node**), Installation, **Database Setup** (Compose up → schema/sync/seed), Running (API + web), **Docker Deployment** (compose profiles / lệnh đầy đủ), Usage, Troubleshooting (port bận, volume reset, Mongo connection refused khi quên compose).
4. Cập nhật **CODING_CONVENTIONS** khi đóng băng ODM (Mongoose indexes, v.v.).

---

## Giai đoạn 8 — Deploy & nộp bài

1. Deploy (Vercel/Render/Fly/Railway/MongoDB Atlas, v.v.) — tách **API** và **FE**, CORS và biến môi trường đúng; **MongoDB Atlas** (hoặc managed) + **Redis** cloud thay cho compose.
2. Ghi **link production** vào README hoặc file nộp bài theo hướng dẫn Remitano.
3. Self-review checklist: auth, share, list, notification, tests, Docker, doc.

---

## Gợi ý thứ tự commit (frequent, nhỏ)

- `chore(docker): add compose for mongodb (+ redis)`
- `feat(api): mongoose schemas and user/video modules`
- `feat(api): auth register/login + guards`
- `feat(api): videos share + list + tests`
- `feat(api): bull + socket notifications`
- `feat(web): routes, auth UI, video list & share`
- `test: …` / `chore(docker): api Dockerfile and compose service` / `docs: …`

---

## Rủi ro cần lưu ý

- **YouTube**: policy embed; chỉ lưu id + metadata tối thiểu.
- **Port conflict**: Mongo **`27017`** / Redis **`6379`** đã dùng trên máy — đổi map port trong compose và cập nhật `MONGODB_URI` / `REDIS_URL` trong `.env`.
- **Mongo auth:** URI dev vs prod khác nhau — không lộ credential trong repo.
- **CORS + cookies**: cấu hình đồng bộ giữa FE URL và API.

Sửa file này khi đổi quyết định kỹ thuật (ODM, hosting) để checklist luôn khớp thực tế.
