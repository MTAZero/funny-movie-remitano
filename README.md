# Funny Movies

Ứng dụng web chia sẻ video YouTube: đăng ký / đăng nhập, đăng video, danh sách video đã chia sẻ, và **thông báo real-time** khi có video mới (WebSockets + tác vụ nền — sẽ triển khai trong các commit tiếp theo).

## Cấu trúc repo

| Thư mục | Mô tả |
|--------|--------|
| `api/` | Backend **NestJS** (REST, auth, video, Socket.io, queue) |
| `web/` | Frontend **React + Vite + TypeScript** |

## Yêu cầu môi trường

- **Node.js** ≥ **20.11** (xem [`.nvmrc`](./.nvmrc))
- **npm** (đi kèm Node)

## Lệnh nhanh

```bash
# API
cd api && npm install && npm run start:dev

# Web
cd web && npm install && npm run dev
```

- API mặc định (Nest): `http://localhost:3000` (có thể đổi trong `api`).
- Vite dev server: URL in ra terminal (thường `http://localhost:5173`).

## Quy ước code

Xem [CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md).

## Triển khai từng bước

Xem [CHECKLIST.md](./CHECKLIST.md) (ô đánh dấu + bảng Docker Compose).

## Trạng thái

Đang khởi tạo: skeleton Nest + React/Vite; README đầy đủ (Docker, DB, test, troubleshooting) sẽ được bổ sung theo đề bài Remitano.

## Giấy phép

Chưa xác định.
