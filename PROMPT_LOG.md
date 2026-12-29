# Nhật Ký Prompt Phát Triển Dự Án (PROMPT_LOG.md)

Tài liệu ghi nhận các prompt trọng tâm trong quá trình thiết kế, khởi tạo và phát triển nền tảng **SaaS Quản Trị Ma Trận Năng Lực, Phát Triển Nghề Nghiệp & Điều Phối Nhân Sự Tích Hợp AI (Chuẩn SFIA 9)**.

---

## Prompt #01 — Khởi tạo tổng thể kiến trúc & thiết lập dự án bước đầu
- **Ngày**: 2026-12-28
- **Mục tiêu**: Đọc tài liệu kế hoạch tổng thể sản phẩm & kiến trúc kỹ thuật (PDF 5 trang), khởi tạo cấu trúc dự án chuẩn Modular Layered Architecture, viết script SQL Server (`init_schema.sql`, `seed_sfia9.sql`), dựng khung Backend Express + TypeScript + Sequelize MSSQL + bảo mật Multi-tenant + Swagger UI và khung Frontend Vite + Axios.
- **Kết quả đạt được**:
  - Khởi tạo cấu trúc workspace gồm `backend/`, `database/`, `frontend/`, `README.md`, `PROMPT_LOG.md`, `.gitignore`.
  - Hoàn thiện `database/init_schema.sql` (15 bảng quan hệ chặt chẽ, ràng buộc PK/FK/CHECK và INDEX ưu tiên `organization_id`) và `database/seed_sfia9.sql` (2 doanh nghiệp mẫu, 26 kỹ năng SFIA 9 kèm dải bậc chuẩn, 4 chức danh có Career Path và các khóa học nội bộ mẫu).
  - Hoàn thiện khung Backend Core với Zod `.env`, Sequelize MSSQL, `AppError`, `GlobalErrorMiddleware`, `Auth/Tenant/RBAC/Validate Middleware`, `BaseTenantRepository`, Swagger UI OpenAPI 3.0 và module `auth` (register-org trong 1 Transaction, login, me).
  - Hoàn thiện khung Frontend Vite + TypeScript + Axios sẵn sàng kết nối API.
