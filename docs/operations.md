# Vận hành & triển khai SiVi

## 1. Chạy local

Dùng Node.js theo [`.nvmrc`](../.nvmrc). Tạo `.env` từ [`.env.example`](../.env.example) và điền cấu hình cho các luồng cần chạy.

~~~powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --wait postgres
npm ci
npm run db:migrate
npm run db:seed
npm run dev
~~~

Mở `http://localhost:3000`. `db:seed` là bước tùy chọn và chỉ dùng ngoài production.

## 2. Biến môi trường

| Biến | Dùng cho |
|---|---|
| `APP_URL` | Origin web cho OAuth, cookie và kiểm tra Origin. Local dùng `http://localhost:3000`; tên miền dùng HTTPS. |
| `DATABASE_URL` | Kết nối PostgreSQL của web và migration. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth. Redirect URI là origin web cộng `/api/auth/google/callback`. |
| `ADMIN_EMAILS` | Danh sách email Google của admin, phân cách bằng dấu phẩy. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Đăng nhập super admin qua `/admin/login`. Mật khẩu tối thiểu 16 ký tự. |
| `SMTP_URL`, `EMAIL_FROM`, `OTP_SECRET` | Gửi và kiểm tra OTP. |
| `LAYA_URL`, `LAYA_API_KEY` | Kiểm duyệt văn bản. Mẫu local dùng Laya tại `http://127.0.0.1:9002`. |
| `ALIBABA_BASE_URL`, `ALIBABA_API_KEY` | Mô tả ảnh mới bằng `qwen3.7-flash`; base URL mặc định có trong `.env.example`. |
| `STORAGE_DIR`, `MAX_UPLOAD_BYTES` | Mặc định `./storage` và `5242880` byte/ảnh. Ảnh lưu dưới thư mục con `posts/`. |

Tạo `OTP_SECRET` bằng lệnh sau và giữ các bí mật trong `.env`.

~~~powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

## 3. Chạy web bằng Compose

~~~powershell
docker compose up -d --build --wait app
~~~

- Web mở ở `http://localhost:1416` theo mặc định. Image `sivi-app:local` chạy migration trước khi khởi động. Compose đợi PostgreSQL healthy và kiểm tra app qua `/api/health/db`.
- DB và ảnh dùng volumes `sivi_postgres` và `sivi_uploads`. Thư mục ảnh trong container là `/app/storage`.
- `SIVI_PUBLIC_URL` đặt `APP_URL` trong container. Khi dùng reverse proxy HTTPS, đặt theo origin công khai và đăng ký Google callback trên cùng origin. Callback mặc định của Compose là `http://localhost:1416/api/auth/google/callback`.
- `SIVI_DOCKER_DATABASE_URL` ghi đè địa chỉ PostgreSQL nội bộ. `SIVI_DOCKER_LAYA_URL` ghi đè địa chỉ mặc định `http://host.docker.internal:9002`.
- Profile `legacy-ai` cung cấp FastAPI cổng 8100 với `GET /health` và `POST /v1/moderate` trả 503. Luồng kiểm duyệt của web gọi Laya trực tiếp.

## 4. Health, kiểm duyệt và log

~~~powershell
curl.exe -fsS http://localhost:3000/api/health
curl.exe -fsS http://localhost:3000/api/health/db
~~~

Đổi cổng thành 1416 khi dùng Compose. Hai endpoint kiểm tra web và DB. Dùng [live test Laya](testing.md#3-live-test-laya-và-kiểm-tra-ảnh) để kiểm tra kết nối kiểm duyệt.

- Laya có ngân sách 10 giây cho các đoạn văn bản của một lượt kiểm duyệt. Request mô tả mỗi ảnh có timeout 20 giây. Khi gặp 503, kiểm tra cấu hình và kết nối Laya; với bài có ảnh mới, kiểm tra thêm Alibaba.
- Ảnh phải là JPEG/PNG/WebP tĩnh, tối đa 40 megapixel. Web phục vụ ảnh WebP từ `/media/posts/[key]`.
- Form đăng nhập admin bằng mật khẩu giới hạn 10 lần sai trong cửa sổ 15 phút, theo tiến trình web.
- `auth_events` ghi flow và kết quả xác thực, cùng một số lỗi forum. Nội dung được duyệt có bản ghi trong `moderation_logs`; lỗi AI và lượt bị từ chối được ghi vào log ứng dụng.
