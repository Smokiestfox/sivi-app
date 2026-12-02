# Kiểm thử SiVi

## 1. Vitest

~~~powershell
npm test
~~~

| Phạm vi | Tệp |
|---|---|
| Google OAuth, session, OTP, đăng nhập admin bằng mật khẩu | `tests/auth*.test.ts` |
| Quyền sở hữu, bài đăng, bình luận, vote, đánh giá nửa sao | `tests/ownership.test.ts`, `tests/posts.test.ts`, `tests/comments.test.ts`, `tests/votes.test.ts`, `tests/ratings.test.ts` |
| Lưu và đọc ảnh | `tests/uploads.test.ts` |
| Báo cáo, quyền admin và xử lý cụm báo cáo | `tests/reports.test.ts`, `tests/admin.test.ts`, `tests/admin.integration.test.ts` |
| Health | `tests/health.test.ts` |

## 2. Tích hợp PostgreSQL

Đặt `DATABASE_URL` và `SIVI_TEST_DATABASE_URL` cùng trỏ đến database PostgreSQL dành riêng cho test rồi chạy:

~~~powershell
npm run db:migrate
npm test
~~~

[Fixture tích hợp](../tests/fixtures/forum.ts) tạo schema riêng, áp dụng migration, seed và dọn dữ liệu cho suite. Các suite tích hợp chỉ chạy khi có `SIVI_TEST_DATABASE_URL`.

## 3. Live test Laya và kiểm tra ảnh

Live test gửi 10 bài mẫu qua Laya khi đặt `SIVI_TEST_LAYA=1`. Xem [lệnh và cấu hình](../server/moderation/README.md).

Để kiểm tra thủ công bài có ảnh, điền thêm `ALIBABA_API_KEY`, tạo hoặc sửa bài với ảnh hợp lệ và mở ảnh ở trang chi tiết. Với môi trường test thiếu cấu hình AI, thao tác phải trả 503 và giữ nguyên nội dung đã có. Policy từ chối trả 422. Kiểm tra file ảnh mới được dọn khi kiểm duyệt thất bại.

## 4. FastAPI legacy

Chạy từ thư mục `ai-service/` bằng Python 3.11 trở lên. Suite kiểm tra health và phản hồi 503 của skeleton.

~~~powershell
python -m pip install -e ".[dev]"
python -m ruff check app
python -m pytest
~~~

## 5. CI

[GitHub Actions](../.github/workflows/ci.yml) chạy khi push và mở PR.

- Job web dùng Node.js 24 và PostgreSQL 17. Job chạy cài deps, lint, typecheck, migration, Vitest với PostgreSQL, build và smoke test `/api/health/db` trên bản production.
- Job AI dùng Python 3.12, cài deps từ `.[dev]`, chạy Ruff và pytest cho FastAPI legacy.
