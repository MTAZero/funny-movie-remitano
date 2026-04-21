# Coding conventions — Funny Movies

Monorepo: **`api/`** (NestJS) + **`web/`** (React, Vite, TypeScript). Ngôn ngữ code và commit message: **tiếng Anh**.

## Runtime & tooling

- **Node.js:** `>= 20.11` (Nest CLI 11 và toolchain hiện tại yêu cầu). Dùng file [`.nvmrc`](./.nvmrc) nếu dùng nvm/fnm.
- **Package manager:** **npm** (mỗi app có `package.json` riêng).
- **Formatter / linter:** tuân theo cấu hình có sẵn trong từng package (`api/`: Prettier + ESLint; `web/`: ESLint theo template Vite).

## Chung (TypeScript)

- Bật **strict** typing; tránh `any`; ưu tiên `unknown` + narrowing khi cần.
- **Đặt tên:** `camelCase` cho biến, hàm, method; `PascalCase` cho class, interface, type, React components; `UPPER_SNAKE` cho hằng thật sự cố định.
- File: **`kebab-case.ts`** cho modules Nest; React components có thể **`PascalCase.tsx`** (theo template Vite).
- Một file một trách nhiệm chính; tránh file “god object”.
- Import: nhóm theo thứ tự — **builtin → npm → alias (@/) → relative**; không import vòng.

## Data (`api/` — MongoDB)

- DB: **MongoDB** (local qua Docker Compose; production: Atlas hoặc managed tương đương).
- Stack gợi ý: **NestJS + Mongoose** (`@nestjs/mongoose`) hoặc driver/ODM khác nhất quán trong repo — tránh trộn hai cách truy cập DB cho cùng collection.
- **Connection string** từ env (vd. `MONGODB_URI=mongodb://localhost:27017/funny_movies`); không hardcode trong code.
- **Schema/index:** định nghĩa unique trên `email` (User) ở tầng schema; `_id` ObjectId — serialize ra API dạng **string** khi cần ổn định cho FE.
- Migration: với Mongo thường **sync schema** (Mongoose) hoặc `prisma db push` nếu dùng Prisma — ghi rõ trong README, không giả định workflow giống SQL migration hoàn toàn.

## Backend (`api/` — NestJS)

- Tuân **module / controller / service**: business logic nằm trong **service**; controller mỏng (HTTP + DTO validation).
- Mỗi **feature** một **Nest module** (`*.module.ts`) khi đủ phức tạp; tránh nhét tất cả vào `AppModule` dài hạn.
- **DTO + class-validator** (hoặc Zod pipe) cho input HTTP; không tin dữ liệu raw từ client.
- **Exceptions:** dùng built-in HTTP exceptions hoặc filter thống nhất; không trả stack trace ra client ở production.
- **Tests:** `*.spec.ts` cạnh file (unit); e2e/integration trong `api/test/` với Jest config sẵn có.

## Frontend (`web/` — React + Vite)

- **Function components** + hooks; không class components cho UI mới.
- Tách **presentational** vs **data/hooks** khi component phình to; có thể dùng folder `components/`, `hooks/`, `pages/` (sẽ mở rộng theo feature).
- **Styling:** một phong cách thống nhất (CSS modules / Tailwind / v.v.) — quyết định khi triển khai UI; tránh inline style rải rác trừ prototype.
- **API / env:** base URL và secret qua **import.meta.env** (prefix `VITE_`); không hardcode URL production trong code.
- **Tests:** ưu tiên **Vitest** + **React Testing Library** (sẽ bổ sung khi cấu hình test suite).

## Real-time & jobs (sẽ triển khai)

- **WebSockets (Socket.io):** gateway tách biệt module; auth handshake rõ ràng (JWT hoặc session) trước khi join room.
- **Background jobs:** dùng Bull/Queue hoặc tương đương cho tác vụ nặng; emit socket sau khi job xử lý xong khi phù hợp.

## Git

- Nhánh chính: **`main`**; feature: `feature/…`, sửa lỗi: `fix/…`.
- Commit: dòng đầu ngắn, **imperative** (*Add*, *Fix*, *Refactor*); body giải thích *why* khi cần.
- Commit **nhỏ, thường xuyên** theo logical unit (không mix refactor lan man với feature).

## Bảo mật

- Không commit **`.env`** (chỉ `.env.example` mẫu).
- Mật khẩu hash (bcrypt/argon2); JWT secret từ biến môi trường.

---

Khi thêm thư viện (ORM, UI kit, i18n), cập nhật mục tương ứng và lệnh `format` / `lint` / `test` trong README từng package.
