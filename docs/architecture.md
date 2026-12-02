# Kiến trúc SiVi

Next.js 16 xử lý giao diện React 19, xác thực, API và nghiệp vụ. PostgreSQL 17 lưu dữ liệu qua Drizzle. Giao diện dùng TypeScript, Tailwind CSS và Ant Design.

| Vị trí | Vai trò |
|---|---|
| `app/`, `components/` | Trang và UI. Feed, chi tiết bài, hồ sơ và trang quản trị đọc dữ liệu phía server. |
| `app/api/`, `app/media/` | Route handlers cho auth, ghi dữ liệu, tra cứu thành viên, health và phục vụ ảnh. |
| `server/` | Phân quyền, Zod validation, đọc/ghi dữ liệu, kiểm duyệt và ảnh. |
| `server/db/` | PostgreSQL client, schema Drizzle và migrations. |
| `ai-service/` | Skeleton FastAPI tùy chọn, chạy riêng với profile Compose `legacy-ai`. |

## Xác thực và quyền

- `openid-client` thực hiện Google OpenID Connect với state, nonce và PKCE. Tài khoản Google thường có vai trò `guest` và xác thực email trường để thành `student`.
- Admin có thể đăng nhập Google qua allowlist `ADMIN_EMAILS`. Super admin có luồng đăng nhập email và mật khẩu riêng tại `/admin/login`.
- OTP 6 số được lưu dưới dạng HMAC-SHA256, có hạn 5 phút, khóa sau 5 lần sai và cooldown gửi 60 giây theo user và email.
- Session lưu hash token trong PostgreSQL, hạn 30 ngày. Cookie có `HttpOnly` và `SameSite=Lax`; HTTPS dùng thêm `Secure` và tiền tố `__Host-`.
- Các route ghi forum kiểm tra Origin và quyền sinh viên đã xác thực. Sửa/xóa kiểm tra thêm quyền sở hữu. Admin xử lý báo cáo qua route quản trị kiểm tra quyền phía server.

## Bài đăng, ảnh và kiểm duyệt

1. Form tạo/sửa gửi `FormData` với `payload`, `images` và `keepImageIds` khi sửa. Mỗi bài tối đa 5 ảnh, mặc định 5 MiB/ảnh. `sharp` xác thực JPEG/PNG/WebP, resize tối đa 1600 px và lưu WebP.
2. Next.js gửi ảnh mới đến Alibaba/Qwen để lấy mô tả và ghép vào văn bản gửi thẳng Laya Multilingual qua `POST /v1/systemone`. Bình luận tạo/sửa cũng đi qua Laya.
3. Policy `moderation-v1` chạy đồng bộ trong Next.js. Từ chối trả 422, dịch vụ AI lỗi trả 503. Nội dung được duyệt và nhật ký kiểm duyệt ghi trong cùng transaction.
4. Khi kiểm duyệt thất bại, server dọn file vừa tạo. Nếu lỗi ghi DB, server kiểm tra tham chiếu trước khi dọn. Khi bỏ ảnh hoặc xóa bài, server dọn file sau khi ghi DB. Web phục vụ ảnh qua `/media/posts/[key]`.

## Dữ liệu và quản trị

- Schema có 14 bảng nghiệp vụ cùng `sessions` và `auth_events`. Bài đăng và bình luận có trạng thái `active` hoặc `hidden`.
- Vote áp dụng cho bài review. Bình luận hỗ trợ trả lời bằng `parent_id`. Sinh viên có thể tra cứu để gắn @mention qua `GET /api/members?q=...` và xem lượt nhắc tại `/mentions`.
- Admin xem báo cáo theo cụm của cùng đối tượng, xử lý các báo cáo đang chờ trong một transaction. Gỡ chuyển đối tượng sang `hidden`. Admin có màn hình xem nội dung được AI gắn cờ `needs_review`.

Xem [schema](data-model.md), [sơ đồ](diagrams.md), [vận hành](operations.md) và [policy AI](THIET-KE-SIVI.md#8-ai-content-moderation).
