# ADR-0001 — Next.js full-stack + PostgreSQL + Python AI

**Ngày:** 07/11/2026

**Trạng thái:** Quyết định ban đầu của MVP. Tích hợp AI và cách chạy Compose đã thay đổi.

## Quyết định ban đầu

Giữ Next.js full-stack và PostgreSQL. Dùng Drizzle cho dữ liệu, `openid-client` cho Google OAuth, OTP và session do ứng dụng quản lý. Ảnh lưu trên hệ thống tệp. Phương án ban đầu gọi Laya thông qua FastAPI và chạy Next.js trên máy host khi demo.

## Triển khai hiện tại

Next.js gọi Laya Multilingual trực tiếp và gọi Alibaba/Qwen để lấy mô tả ảnh mới. FastAPI được giữ dưới profile Compose `legacy-ai`. Compose hỗ trợ chạy web và PostgreSQL cùng với volumes cho DB và ảnh. Các trang forum đọc dữ liệu phía server; route tra cứu thành viên hỗ trợ gợi ý @mention.

Xem [kiến trúc hiện tại](../architecture.md) và [cách triển khai](../operations.md).
