# Nhật Ký Prompt Phát Triển Dự Án (PROMPT_LOG.md)

Tài liệu ghi nhận **12 prompt kỹ thuật trọng tâm** trong quá trình thiết kế, khởi tạo và hoàn thiện MVP nền tảng **SaaS Quản Trị Ma Trận Năng Lực, Phát Triển Nghề Nghiệp & Điều Phối Nhân Sự Tích Hợp AI (Chuẩn SFIA 9)** (đáp ứng tiêu chí nghiệm thu ≥ 10 prompt).

---

## Prompt #01 — Phân tích kế hoạch sản phẩm & thiết kế lược đồ CSDL Multi-tenant SQL Server
- **Mục tiêu**: Chuyển hóa yêu cầu nghiệp vụ B2B SaaS Multi-tenant (Shared Database, Shared Schema) thành lược đồ SQL Server chặt chẽ (`database/init_schema.sql`).
- **Kết quả**: Thiết kế 15 bảng chia thành 4 cụm (Tổ chức, Khung năng lực SFIA 9 & HR, Chức danh & Đánh giá, Đào tạo & AI) với đầy đủ PK, FK, `CHECK` dải bậc 1–7 (`min_level <= max_level`), chống tự vòng lặp `next_role_id <> id` và đánh `INDEX` ưu tiên cột `organization_id`.

## Prompt #02 — Biên soạn dữ liệu mẫu chuẩn SFIA 9 & kịch bản kiểm thử 2 Tenant
- **Mục tiêu**: Tạo script `database/seed_sfia9.sql` chạy sạch từ đầu để có dữ liệu thực tế cho kiểm thử cô lập chéo và demo.
- **Kết quả**: Seed 2 doanh nghiệp (`TechNova Solutions` & `VietCloud Outsourcing`), tài khoản 3 vai trò (`ORG_ADMIN`, `MANAGER`, `EMPLOYEE`), 26 kỹ năng chuẩn SFIA 9 đúng mã & dải bậc, 1 khung HR tùy biến, 4 chức danh theo chuỗi Career Path, khóa học nội bộ và bản ghi đánh giá mẫu.

## Prompt #03 — Dựng khung Express + TypeScript, Zod `.env` & Global Error Handling
- **Mục tiêu**: Khởi tạo server Express TypeScript (`tsx` + `tsc` strict mode) với cơ chế fail-fast khi sai cấu hình `.env` và chuẩn hóa mọi phản hồi lỗi.
- **Kết quả**: Hoàn thiện `src/config/env.ts` (Zod), `src/config/database.ts` (Sequelize MSSQL `tedious`), `src/utils/AppError.ts` và `src/middlewares/error.middleware.ts`.

## Prompt #04 — Xây dựng hàng rào bảo mật Multi-tenant, JWT, RBAC & Tenant Scope
- **Mục tiêu**: Đảm bảo không một request nào có thể đọc hoặc ghi đè dữ liệu của doanh nghiệp khác.
- **Kết quả**: Xây dựng chuỗi `authMiddleware` → `tenantMiddleware` (khóa `req.tenantId` trực tiếp từ JWT, bỏ qua `organization_id` từ body/query), `rbacMiddleware`, cùng bộ helper `withTenant`, `withTenantPayload`, `sanitizeTenantUpdate` trong `src/utils/tenantScope.ts`.

## Prompt #05 — Triển khai Module Auth & Đăng ký Tenant trong 1 ACID Transaction
- **Mục tiêu**: Đảm bảo khi doanh nghiệp mới đăng ký SaaS, bản ghi `Organizations` và tài khoản `ORG_ADMIN` đầu tiên phải thành công hoặc rollback đồng thời.
- **Kết quả**: Hoàn thiện `POST /api/v1/auth/register-org` sử dụng `sequelize.transaction`, băm mật khẩu bằng `bcryptjs`, ký JWT và ẩn hoàn toàn `password_hash` khi trả DTO JSON.

## Prompt #06 — Tái cấu trúc Backend sang mô hình MVC + Service Layer (TypeScript)
- **Mục tiêu**: Giữ Controller thật mỏng (chỉ xử lý HTTP `req`/`res`) và gom toàn bộ logic nghiệp vụ vào tầng `services/` để tái sử dụng giữa REST API và AI Copilot.
- **Kết quả**: Tách bạch rõ ràng `routes/` → `middlewares/` → `controllers/` → `services/` → `models/` cho toàn bộ các miền nghiệp vụ.

## Prompt #07 — Xây dựng Framework Engine (SFIA 9 hệ thống + Khung HR tùy biến) & JobRoles
- **Mục tiêu**: Hỗ trợ đồng thời khung SFIA 9 dùng chung (`organization_id IS NULL`) và khung HR riêng của từng Tenant, đồng thời kiểm soát bậc kỹ năng chức danh.
- **Kết quả**: Hoàn thiện API `/api/v1/frameworks`, `/api/v1/skills`, `/api/v1/job-roles` và `PUT /api/v1/job-roles/:id/requirements` có kiểm tra `targetLevel` nằm trong `[skill.min_level, skill.max_level]`.

## Prompt #08 — Luồng Đánh giá dựa trên Bằng chứng (Evidence-based Assessment) & Career Gap SQL
- **Mục tiêu**: Khép kín quy trình nhân viên tự đánh giá kèm link minh chứng → quản lý xác nhận → hệ thống tính tự động khoảng cách nghề nghiệp.
- **Kết quả**: Hoàn thiện `POST /api/v1/assessments/self-rate`, `PATCH /api/v1/assessments/:id/verify` và `GET /api/v1/employees/:id/career-gap` tự động đối chiếu bậc `VERIFIED` với chức danh mục tiêu và gợi ý khóa học nội bộ.

## Prompt #09 — Truy vấn SQL nâng cao: Phép chia quan hệ (Relational Division) cho Staffing
- **Mục tiêu**: Giải bài toán tìm nhân sự đạt **đồng thời tất cả N kỹ năng SFIA** ở ngưỡng bậc yêu cầu và còn đủ `% availability`.
- **Kết quả**: Xây dựng CTE `LatestAssessments` kết hợp `GROUP BY e.id, e.availability_percent HAVING COUNT(DISTINCT la.skill_id) = :requiredCount` có phân trang `OFFSET ... FETCH NEXT` và tính điểm `matchScore` tại `src/services/staffing.service.ts`.

## Prompt #10 — Tích hợp 3 luồng Hybrid AI Copilot kèm Zod Output Validation & Hallucination Guard
- **Mục tiêu**: Áp dụng nguyên tắc *SQL tính toán – AI phân tích* cho `analyze-gap`, `generate-roadmap` (lưu DB) và `recommend-team` (bóc tách Project Brief).
- **Kết quả**: Hoàn thiện `src/services/ai.service.ts` hỗ trợ gọi Gemini/OpenAI JSON mode kèm cơ chế Hybrid Deterministic Fallback khi chạy offline, kiểm tra khóa ngoại chống ảo giác ID và bắt buộc đi qua 4 Zod Output Schemas trước khi lưu `LearningPlans` + `LearningPlanItems`.

## Prompt #11 — Viết Unit Tests kiểm chứng Multi-tenant, SFIA Constraints & AI Zod Schemas
- **Mục tiêu**: Đảm bảo các quy tắc cốt lõi không bị hồi quy khi mở rộng tính năng.
- **Kết quả**: Xây dựng bộ kiểm thử tự động `src/__tests__/core-and-ai.test.ts` chạy bằng `node:test` + `tsx` kiểm chứng cô lập Tenant, ràng buộc bậc SFIA, chuẩn hóa tiêu chí Relational Division và cả 3 luồng đầu ra AI.

## Prompt #12 — Xây dựng 5 màn hình Demo Frontend (Vite + TypeScript + Axios) & Tài liệu Swagger OpenAPI 3.0
- **Mục tiêu**: Minh họa trực quan toàn bộ vòng lặp khép kín từ Đăng nhập/Đổi Tenant → Tự chấm & Duyệt đánh giá → Lọc Relational Division → Lộ trình học AI → Ghép đội hình AI.
- **Kết quả**: Hoàn thiện ứng dụng `frontend/` gồm 5 màn hình tương tác trực tiếp với REST API qua Axios Bearer Interceptor và cập nhật đầy đủ Swagger UI tại `/api-docs`.
