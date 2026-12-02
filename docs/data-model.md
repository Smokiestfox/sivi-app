# Data model SiVi v2 — đối chiếu EERD & class diagram

**Trạng thái:** đối chiếu với [schema Drizzle](../server/db/schema.ts) và [migrations](../server/db/migrations).
**Mục tiêu:** giữ 14 thực thể cốt lõi và bỏ các bảng không cần cho MVP.
**Stack áp dụng:** Next.js full-stack + PostgreSQL; không phụ thuộc Django.

## 1. Kết luận

Data model gồm 14 bảng nghiệp vụ và hai bảng hỗ trợ:

1. Dùng khóa chính bigint thay cho int.
2. Chuyển OTP từ Người dùng sang Yêu cầu xác thực.
3. Tách Trường và Tên miền trường thành 2 bảng.
4. Giữ Bài đăng là bảng cha; Bài tìm roommate/Bài review là bảng con one-to-one.
5. Thêm Nhật ký kiểm duyệt và Ảnh bài đăng thành bảng riêng.
6. Giữ `sessions` để quản lý session; bỏ `post_tags` và `notifications`.

Tags và điểm AI được ghi trong `moderation_logs`; Admin xem trạng thái `needs_review` ở màn quản trị. Danh sách “Bài của tôi” chỉ truy vấn bài `active`, nên bài bị gỡ không xuất hiện trong danh sách.

## 2. 14 bảng cốt lõi

| STT | Thực thể thiết kế | Bảng v2 | Ghi chú |
|---:|---|---|---|
| 1 | Trường | universities | Mã trường, tên, tên viết tắt |
| 2 | Tên miền trường | university_domains | Nhiều domain/trường |
| 3 | Người dùng | users | Bỏ OTP fields |
| 4 | Yêu cầu xác thực | verification_requests | Thêm OTP hash, hạn, attempts |
| 5 | Quản trị viên | admin_profiles | Kế thừa users |
| 6 | Sinh viên | student_profiles | Kế thừa users |
| 7 | Bài đăng | posts | Bảng cha |
| 8 | Bài tìm roommate | roommate_posts | One-to-one với posts |
| 9 | Bài review | review_posts | One-to-one với posts |
| 10 | Ảnh bài đăng | post_images | Nhiều ảnh/bài |
| 11 | Bình luận | comments | FK post, user |
| 12 | Bình chọn | votes | Chỉ review |
| 13 | Báo cáo | reports | Đa hình post/comment |
| 14 | Nhật ký kiểm duyệt | moderation_logs | Append-only |

**Bảng hỗ trợ:**

| Bảng | Cột và ràng buộc |
|---|---|
| `sessions` | `token_hash varchar(64)` làm PK, `user_id bigint` FK tới `users` (cascade), `expires_at`, `created_at`. Index trên `user_id` và `expires_at`. |
| `auth_events` | `id bigserial` làm PK, `flow varchar(24)`, `outcome varchar(30)`, `created_at`. Index trên `created_at`. |

## 3. Cột và ràng buộc chính

### universities

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| name | varchar(200) | NOT NULL |
| short_name | varchar(50) | NOT NULL |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

### university_domains

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| university_id | bigint | FK universities |
| domain | varchar(255) | UNIQUE; code tra cứu giá trị chuẩn hóa |
| domain_type | enum | student, staff, alumni, other |
| created_at | timestamptz | NOT NULL |

Có `updated_at timestamptz NOT NULL` và UNIQUE (university_id, domain).

### users

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| google_id | varchar(255) | UNIQUE, NOT NULL |
| email | varchar(254) | UNIQUE, NOT NULL |
| university_email | varchar(254) | UNIQUE, NULL |
| name | varchar(200) | NOT NULL |
| avatar_url | text | NULL |
| role | enum | guest, student, admin |
| is_verified | boolean | NOT NULL default false |
| university_id | bigint | FK universities, NULL |
| student_id | varchar(50) | NULL |
| contact | varchar(255) | NULL |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

CHECK: is_verified = true thì university_id và university_email NOT NULL; false thì cả hai NULL.

Giữ student_id và contact ở users để khớp class diagram; major/cohort đưa vào student_profiles.

### student_profiles

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| user_id | bigint | PK, FK users |
| major | varchar(200) | NULL |
| cohort | varchar(50) | NULL |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

### admin_profiles

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| user_id | bigint | PK, FK users |
| admin_level | enum | moderator, super_admin |
| appointed_at | date | NULL |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

### verification_requests

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| user_id | bigint | FK users |
| email | varchar(254) | NOT NULL |
| university_id | bigint | FK universities |
| otp_hash | text | NOT NULL |
| otp_expires_at | timestamptz | NOT NULL |
| attempts | smallint | 0..5 |
| status | enum | pending, verified, expired, locked, failed |
| sent_at | timestamptz | NOT NULL |
| verified_at | timestamptz | NULL |
| created_at | timestamptz | NOT NULL |

Index: (user_id, status), (email, status), (otp_expires_at).  
Service OTP dùng advisory transaction locks theo user và email; khi tạo yêu cầu mới, service vô hiệu các yêu cầu pending liên quan theo quy tắc trong [otp.ts](../server/auth/otp.ts).

Đây là chỗ giải quyết mâu thuẫn: class diagram đặt OTP trong Người dùng, ánh xạ DB đặt trong Yêu cầu xác thực. Chọn Yêu cầu xác thực và cập nhật class diagram.

### posts

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| author_id | bigint | FK users |
| post_type | enum | roommate, review |
| title | varchar(120) | NOT NULL |
| content | text | 1..5000 |
| address | varchar(300) | NULL |
| google_maps_url | text | NULL |
| status | enum | active, hidden |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

content tương ứng Mô tả; address tương ứng Địa chỉ; status chỉ có active/hidden vì AI chạy đồng bộ.

### roommate_posts

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| post_id | bigint | PK, FK posts |
| rent | numeric(12,2) | NOT NULL, >= 0 |
| people_needed | smallint | 1..20 |
| gender_preference | enum | male, female, any |
| area_m2 | numeric(6,2) | NULL |
| roommate_requirements | text | NULL |
| room_type | enum | private, shared, studio |
| district | varchar(100) | NULL |
| amenities | jsonb | array |
| contact_info | varchar(255) | NULL |

area_m2 là Diện tích; room_type/district/amenities/contact_info là extension từ UI.

### review_posts

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| post_id | bigint | PK, FK posts |
| place_name | varchar(200) | NOT NULL |
| place_type | enum | cafe, restaurant, street_food, photo, other |
| reference_price | numeric(12,2) | NULL |
| rating | numeric(2,1) | 0.5–5, bước 0.5 |
| experience | text | NULL |
| price_range | enum | low, medium, high |
| wifi_rating | numeric(2,1) | 0.5–5, bước 0.5 hoặc NULL |
| atmosphere_rating | numeric(2,1) | 0.5–5, bước 0.5 hoặc NULL |
| service_rating | numeric(2,1) | 0.5–5, bước 0.5 hoặc NULL |

place_address dùng address ở posts; sub-rating là extension từ UI.

### post_images

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| post_id | bigint | FK posts |
| sort_order | smallint | NOT NULL, mặc định 0 |
| storage_key | text | NOT NULL |
| url | text | NOT NULL |
| alt_text | varchar(255) | NULL |
| mime_type | varchar(50) | NOT NULL |
| size_bytes | integer | NOT NULL |
| width | integer | NULL |
| height | integer | NULL |
| uploaded_at | timestamptz | NOT NULL |

UNIQUE (post_id, sort_order).

### comments

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| post_id | bigint | FK posts |
| author_id | bigint | FK users |
| content | text | 1..2000 |
| parent_id | bigint | FK comments, NULL; ON DELETE SET NULL |
| status | enum | active, hidden |
| created_at | timestamptz | NOT NULL |
| updated_at | timestamptz | NOT NULL |

### votes

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| user_id | bigint | FK users |
| post_id | bigint | FK posts |
| value | smallint | -1 hoặc 1 |
| created_at | timestamptz | NOT NULL |

PK: (user_id, post_id).

[Vote service](../server/votes/service.ts) kiểm tra bài đang hiển thị và có `post_type = review`. Gửi cùng giá trị lần nữa sẽ bỏ vote.

### reports

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| post_id | bigint | FK posts, NULL |
| comment_id | bigint | FK comments, NULL |
| reporter_id | bigint | FK users |
| reason | enum | spam, abuse, misinformation, other |
| description | text | <= 1000 |
| status | enum | pending, resolved_keep, resolved_remove |
| resolved_by | bigint | FK users, NULL |
| resolution_note | text | NULL |
| created_at | timestamptz | NOT NULL |
| resolved_at | timestamptz | NULL |

CHECK: đúng một trong post_id/comment_id.  
CHECK: pending thì resolved_by/resolved_at NULL; khác pending thì NOT NULL.  
UNIQUE (`post_id`, `reporter_id`) và (`comment_id`, `reporter_id`). Mỗi người có tối đa một báo cáo cho mỗi đối tượng.

### moderation_logs

| Cột | Kiểu | Ràng buộc |
|---|---|---|
| id | bigserial | PK |
| post_id | bigint | ID bài, NULL |
| comment_id | bigint | ID bình luận, NULL |
| content_type | varchar(20) | post, comment |
| result | enum | approved, rejected |
| needs_review | boolean | Cờ Admin xem lại; không phải trạng thái bài |
| labels | jsonb | tag/scores |
| violation_group | varchar(50) | NULL |
| confidence | numeric(5,4) | NULL |
| reason | text | NULL |
| policy_version | varchar(50) | NOT NULL |
| model_version | varchar(100) | NOT NULL |
| scanned_at | timestamptz | NOT NULL |

CHECK: đúng một trong `post_id`/`comment_id`. Service ghi thêm log khi nội dung được duyệt. Hai cột ID là tham chiếu lịch sử, có thể còn sau khi nội dung bị xóa.

## 4. Class diagram cần sửa

### 4.1. Người dùng / Yêu cầu xác thực

Cũ: Người dùng có Mã OTP (băm), Hạn OTP, Số lần thử OTP.

Mới: chuyển sang Yêu cầu xác thực gồm email, university_id, otp_hash, otp_expires_at, attempts, status, sent_at, verified_at.

Người dùng chỉ còn email trường, trạng thái xác thực, university_id.

### 4.2. Sinh viên / Quản trị viên

Giữ kế thừa Người dùng.

- Sinh viên: major, cohort.
- Quản trị viên: admin_level, appointed_at.
- student_id và contact vẫn ở Người dùng.

### 4.3. Bài đăng / hai loại bài

Giữ kế thừa Bài đăng.

Mỗi bảng con dùng `post_id` làm PK và FK tới `posts.id`. Service ghi bảng con tương ứng với `posts.post_type`.

### 4.4. Bình chọn

Cũ: gắn với Bài đăng.

Mới: gắn với Bài review theo BR7. Nếu vẫn vẽ vào Bài đăng, ghi chú ràng buộc review-only.

### 4.5. Báo cáo

Bổ sung resolved_by, resolution_note, resolved_at.

Quan hệ: gắn đúng một trong Bài đăng/Bình luận; Quản trị viên 1–N Báo cáo xử lý.

### 4.6. Nhật ký kiểm duyệt

Bổ sung policy_version, model_version, labels/scores, content_type.

Quan hệ: gắn đúng một trong Bài đăng/Bình luận; mỗi lượt tạo hoặc sửa được duyệt có log riêng.

### 4.7. Ảnh bài đăng

Bổ sung post_id, alt_text, UNIQUE(post_id, sort_order).

### 4.8. ID type

ID số dùng `bigserial`/`bigint` trong PostgreSQL, ánh xạ `number` trong Drizzle. `sessions` dùng hash chuỗi làm PK.

## 5. Mapping EERD cũ → bảng mới

| EERD cũ | Bảng mới | Thay đổi |
|---|---|---|
| Trường | universities | Giữ |
| Tên miền trường | university_domains | Tách bảng, thêm domain_type |
| Người dùng | users | Bỏ OTP fields |
| Yêu cầu xác thực | verification_requests | Thêm OTP hash/expiry/attempts |
| Quản trị viên | admin_profiles | Giữ |
| Sinh viên | student_profiles | Giữ |
| Bài đăng | posts | Giữ, chỉ có ACTIVE/HIDDEN |
| Bài tìm roommate | roommate_posts | Giữ, thêm field UI |
| Bài review | review_posts | Giữ, thêm field UI |
| Ảnh bài đăng | post_images | Giữ |
| Bình luận | comments | Giữ |
| Bình chọn | votes | Giữ, review-only |
| Báo cáo | reports | Giữ, thêm resolution |
| Nhật ký kiểm duyệt | moderation_logs | Giữ, thêm version/labels |

## 6. ERD rút gọn

~~~mermaid
erDiagram
    universities ||--o{ university_domains : has
    universities |o--o{ users : belongs
    universities ||--o{ verification_requests : verifies
    users ||--o| student_profiles : student
    users ||--o| admin_profiles : admin
    users ||--o{ verification_requests : requests
    users ||--o{ sessions : owns
    users ||--o{ posts : writes
    posts ||--o| roommate_posts : roommate
    posts ||--o| review_posts : review
    posts ||--o{ post_images : has
    posts ||--o{ comments : has
    users ||--o{ comments : writes
    comments |o--o{ comments : parent
    posts ||--o{ votes : receives
    users ||--o{ votes : casts
    posts |o--o{ reports : reported_post
    comments |o--o{ reports : reported_comment
    users ||--o{ reports : reports
    users |o--o{ reports : resolves
    moderation_logs {
        bigint post_id "Tham chieu lich su"
        bigint comment_id "Tham chieu lich su"
    }
    auth_events {
        bigint id PK
        varchar flow
        varchar outcome
    }
~~~

## 7. Kết luận

- 14 thực thể cốt lõi giữ nguyên.
- Mục 4 liệt kê các điểm cần cập nhật khi dùng lại class diagram gốc.
- Schema có thêm `sessions` và `auth_events`. @mention lưu trong nội dung bài/bình luận.
- Mô hình tuân thủ EERD/class diagram ở mức logic, với các điều chỉnh đã ghi nhận.
