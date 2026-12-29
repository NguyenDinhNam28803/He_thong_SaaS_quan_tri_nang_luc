# BÁO CÁO CHI TIẾT DỰ ÁN & TÀI LIỆU KỸ THUẬT TỔNG THỂ

**Tên dự án:** Nền Tảng SaaS Quản Trị Ma Trận Năng Lực, Phát Triển Nghề Nghiệp & Điều Phối Nhân Sự Tích Hợp AI (Chuẩn SFIA 9)  
**Kiến trúc:** B2B Multi-tenant SaaS · Node.js + Express + TypeScript (MVC + Service Layer) · Microsoft SQL Server & Sequelize ORM · Vite + TypeScript + Axios · Hybrid AI (Zod Validated)

---

## Mục lục
1. [Bức tranh tổng thể & Giá trị cốt lõi](#1-bức-tranh-tổng-thể--giá-trị-cốt-lõi)
2. [Kiến trúc hệ thống & Luồng xử lý Backend](#2-kiến-trúc-hệ-thống--luồng-xử-lý-backend)
3. [Thiết kế Cơ sở dữ liệu SQL Server (15 bảng)](#3-thiết-kế-cơ-sở-dữ-liệu-sql-server-15-bảng)
4. [Danh mục RESTful API hoàn chỉnh (Tuần 1 → Tuần 4)](#4-danh-mục-restful-api-hoàn-chỉnh-tuần-1--tuần-4)
5. [Giải thích sâu 3 đoạn code trọng tâm (Dùng cho Bảo vệ Đồ án / Video Demo)](#5-giải-thích-sâu-3-đoạn-code-trọng-tâm-dùng-cho-bảo-vệ-đồ-án--video-demo)
6. [Hướng dẫn kịch bản Demo 5 màn hình (3–5 phút)](#6-hướng-dẫn-kịch-bản-demo-5-màn-hình-35-phút)
7. [Lộ trình mở rộng sang Pilot & SaaS Thương mại](#7-lộ-trình-mở-rộng-sang-pilot--saas-thương-mại)

---

## 1. Bức tranh tổng thể & Giá trị cốt lõi

Doanh nghiệp IT SME và Outsourcing thường gặp **4 điểm nghẽn**:
1. **Đánh giá cảm tính**: Mỗi Tech Lead chấm một kiểu, nhân viên không biết mình thiếu kỹ năng nào để lên Senior.
2. **Đào tạo lệch nhu cầu**: HR mua khóa học đại trà, không gắn với lỗ hổng kỹ năng thực tế.
3. **Staffing thủ công**: PM mất nhiều ngày hỏi từng nhóm để tìm người vừa đủ đa kỹ năng vừa còn trống `% availability`.
4. **Dữ liệu rời rạc**: HR giữ bảng đánh giá, Tech Lead giữ ma trận kỹ năng, PM giữ lịch tải dự án.

**Giải pháp của hệ thống** là khép kín vòng lặp trên một nền tảng SaaS Multi-tenant duy nhất:

```text
[1. Chuẩn hóa Khung SFIA 9 & JobRole]
        ↓
[2. Nhân viên tự chấm kèm Bằng chứng (evidence_url) → Manager duyệt VERIFIED]
        ↓
[3. SQL tính chính xác Career Gap → AI Copilot sinh Lộ trình học (LearningPlan) lưu DB]
        ↓
[4. PM dán Project Brief → AI bóc tách SFIA → SQL Relational Division lọc ứng viên → AI ghép đội hình]
```

---

## 2. Kiến trúc hệ thống & Luồng xử lý Backend

Backend đặt tại `backend/src/` được tổ chức theo mô hình **MVC + Service Layer** trên nền **TypeScript strict mode**:

```text
HTTP Request
  │
  ▼
[Routes] (src/routes/*.routes.ts)
  │  Định nghĩa RESTful endpoints (/api/v1/*)
  ▼
[Middleware Pipeline] (src/middlewares/*.middleware.ts)
  │  1. authMiddleware     → Giải mã Bearer JWT, gắn req.user
  │  2. tenantMiddleware   → Khóa req.tenantId = req.user.organizationId
  │  3. rbacMiddleware     → Kiểm tra vai trò ORG_ADMIN / MANAGER / EMPLOYEE
  │  4. validateMiddleware → Kiểm tra & làm sạch body/query/params bằng Zod
  ▼
[Controllers] (src/controllers/*.controller.ts)
  │  Lớp mỏng: trích tham số HTTP → gọi Service → trả JSON chuẩn qua sendSuccess()
  ▼
[Services] (src/services/*.service.ts)
  │  Xử lý toàn bộ nghiệp vụ, kiểm tra dải bậc SFIA 9, ACID Transaction,
  │  Relational Division SQL, tích hợp LLM / Hybrid AI & Zod Output Guard
  ▼
[Sequelize Models] (src/models/*.model.ts)
  │  15 Models định kiểu chặt (InferAttributes / InferCreationAttributes)
  ▼
[Microsoft SQL Server]
```

### Bảng phân vai các tầng trong `backend/src/`

| Thư mục | Số file | Trách nhiệm cốt lõi |
| :--- | :---: | :--- |
| `config/` | 3 | Validate `.env` bằng Zod (`env.ts`), kết nối MSSQL (`database.ts`), tài liệu OpenAPI 3.0 (`swagger.ts`). |
| `models/` | 16 | 15 Sequelize Models + `index.ts` khai báo toàn bộ quan hệ 1-N, N-N và tự tham chiếu Career Path. |
| `services/` | 9 | `auth`, `department`, `employee` (kèm `calculateCareerGap`), `framework`, `jobRole`, `assessment`, `course`, `staffing` (Relational Division), `ai` (3 luồng Hybrid AI). |
| `controllers/` | 9 | Lớp điều phối HTTP mỏng tương ứng 1-1 với các Service. |
| `routes/` | 11 | 10 file route tài nguyên + `index.ts` gom toàn bộ dưới tiền tố `/api/v1`. |
| `middlewares/` | 5 | `auth`, `tenant`, `rbac`, `validate`, `error` (Global Error Handler). |
| `validations/` | 9 | Toàn bộ Zod input schemas & 4 Zod AI output schemas nghiêm ngặt. |
| `utils/` | 4 | `AppError`, `jwt`, `response`, và `tenantScope` (cô lập `organization_id`). |
| `__tests__/` | 1 | Bộ Unit Tests kiểm chứng Multi-tenant, SFIA rules, Relational Division & AI Zod. |

---

## 3. Thiết kế Cơ sở dữ liệu SQL Server (15 bảng)

Toàn bộ lược đồ nằm tại `database/init_schema.sql` và dữ liệu mẫu tại `database/seed_sfia9.sql`:

1. **Cụm Multi-tenant & Tổ chức (4 bảng)**:
   - `Organizations`: Định danh doanh nghiệp (`slug` duy nhất, `plan_tier`: `FREE` / `PRO` / `ENTERPRISE`).
   - `Users`: Tài khoản đăng nhập gắn chặt `organization_id`, `UNIQUE(organization_id, email)`, phân quyền `ORG_ADMIN` / `MANAGER` / `EMPLOYEE`.
   - `Departments`: Phòng ban trực thuộc doanh nghiệp.
   - `Employees`: Hồ sơ nhân sự gắn `department_id`, `job_role_id`, `user_id` và cột `availability_percent` (`CHECK 0..100`) phục vụ điều phối dự án.
2. **Cụm Khung năng lực SFIA 9 & HR Framework Engine (3 bảng)**:
   - `CompetencyFrameworks`: Cho phép `organization_id = NULL, is_system = 1` đối với khung chuẩn toàn hệ thống (**SFIA 9**), và `organization_id = <tenant>` đối với khung HR tùy biến riêng của từng công ty.
   - `Skills`: Ràng buộc `min_level BETWEEN 1 AND 7`, `max_level BETWEEN 1 AND 7`, `min_level <= max_level` (phản ánh đúng thực tế SFIA 9: ví dụ `ARCH` chỉ có bậc 4–7, `PROG` có bậc 2–6).
   - `SkillLevelDefinitions`: Mô tả `guiding_phrase` và `criteria_description` cho từng bậc của kỹ năng.
3. **Cụm Chức danh & Đánh giá có bằng chứng (4 bảng)**:
   - `JobRoles`: Chức danh công việc, có khóa ngoại tự tham chiếu `next_role_id` tạo chuỗi thăng tiến (**Career Path**: Junior → Middle → Senior → Solution Architect).
   - `RoleSkillRequirements`: Bảng N-N quy định bậc SFIA mục tiêu (`target_level`) cho từng chức danh.
   - `AssessmentCycles`: Chu kỳ đánh giá (`DRAFT`, `ACTIVE`, `CLOSED`).
   - `EmployeeSkillAssessments`: Lưu `self_level`, `verified_level`, `evidence_url`, `evidence_note`, `status` (`SELF_RATED`, `VERIFIED`, `REJECTED`).
4. **Cụm Đào tạo & Kết quả AI Copilot (4 bảng)**:
   - `TrainingCourses` & `CourseSkills` (`from_level` → `to_level`): Danh mục khóa học nội bộ ánh xạ trực tiếp vào kỹ năng và bậc nâng cấp.
   - `LearningPlans` & `LearningPlanItems`: Lưu trữ lộ trình học tập cá nhân hóa do AI sinh ra kèm hạn hoàn thành và trạng thái theo dõi (`PENDING` / `IN_PROGRESS` / `COMPLETED`).

---

## 4. Danh mục RESTful API hoàn chỉnh (Tuần 1 → Tuần 4)

| Nhóm | Method & Endpoint | Phân quyền | Mô tả chức năng |
| :--- | :--- | :--- | :--- |
| **Auth & Tenant** | `POST /api/v1/auth/register-org` | Public | Tạo mới Tenant + `ORG_ADMIN` trong 1 ACID Transaction |
| | `POST /api/v1/auth/login` | Public | Đăng nhập theo `organizationSlug` + `email`, nhận JWT |
| | `GET /api/v1/auth/me` | Authenticated | Lấy thông tin người dùng & Tenant hiện tại |
| **Organization** | `GET, POST /api/v1/departments` | Auth / Manager+ | Danh sách & tạo mới phòng ban trong Tenant |
| | `GET, PATCH, DELETE /api/v1/departments/:id` | Auth / Manager+ | Chi tiết, cập nhật, xóa phòng ban |
| | `GET, POST /api/v1/employees` | Auth / Manager+ | Danh sách (lọc đa điều kiện) & tạo hồ sơ nhân sự |
| | `GET, PATCH, DELETE /api/v1/employees/:id` | Auth / Manager+ | Chi tiết, cập nhật `% availability` & xóa nhân sự |
| | `GET /api/v1/employees/:id/career-gap` | Authenticated | Tính tự động Career Gap SQL & gợi ý khóa học nội bộ |
| **Frameworks & Roles** | `GET, POST /api/v1/frameworks` | Auth / Manager+ | Xem khung SFIA 9 + khung HR tùy biến; tạo khung mới |
| | `GET, POST /api/v1/skills` | Auth / Manager+ | Xem danh mục kỹ năng kèm tiêu chí bậc; thêm kỹ năng custom |
| | `GET, POST /api/v1/job-roles` | Auth / Manager+ | Danh sách chức danh kèm Career Path; tạo chức danh |
| | `PUT /api/v1/job-roles/:id/requirements` | Manager+ | Cập nhật ma trận yêu cầu bậc SFIA cho chức danh (Transaction) |
| **Assessments & Courses** | `GET, POST /api/v1/assessments/cycles` | Auth / Manager+ | Quản lý chu kỳ đánh giá năng lực |
| | `GET /api/v1/assessments` | Authenticated | Xem danh sách đánh giá trong Tenant |
| | `POST /api/v1/assessments/self-rate` | Authenticated | Nhân viên tự đánh giá bậc SFIA kèm `evidenceUrl` |
| | `PATCH /api/v1/assessments/:id/verify` | Manager+ | Quản lý duyệt `VERIFIED` hoặc `REJECTED` |
| | `CRUD /api/v1/courses` | Auth / Manager+ | Quản lý khóa học nội bộ & ánh xạ `CourseSkills` |
| **Staffing & AI Copilot** | `POST /api/v1/staffing/search` | Authenticated | Truy vấn **Relational Division** tìm ứng viên đạt đồng thời N kỹ năng |
| | `POST /api/v1/ai/analyze-gap` | Authenticated | AI phân tích chuyên sâu lỗ hổng kỹ năng (Zod validated) |
| | `POST /api/v1/ai/generate-roadmap` | Authenticated | AI sinh lộ trình học tập và lưu vào `LearningPlans` + `Items` |
| | `GET /api/v1/ai/learning-plans` | Authenticated | Danh sách lộ trình học tập đã lưu của nhân sự |
| | `PATCH /api/v1/ai/learning-plans/items/:itemId/status` | Authenticated | Cập nhật tiến độ từng đầu việc học tập |
| | `POST /api/v1/ai/recommend-team` | Manager+ | AI bóc tách Project Brief → SQL lọc → AI đề xuất 2–3 đội hình |

---

## 5. Giải thích sâu 3 đoạn code trọng tâm (Dùng cho Bảo vệ Đồ án / Video Demo)

### 5.1. Cô lập dữ liệu Multi-tenant 2 chốt chặn (`tenant.middleware.ts` + `tenantScope.ts`)
- **Chốt chặn 1 (`tenantMiddleware`)**: Trích xuất `organizationId` trực tiếp từ chữ ký JWT đã xác thực (`req.user.organizationId`) và gắn vào `req.tenantId`. Client không có bất kỳ cách nào truyền `organization_id` giả mạo qua body hoặc query để truy cập dữ liệu công ty khác.
- **Chốt chặn 2 (`withTenant`, `withTenantPayload`, `sanitizeTenantUpdate`)**:
  - Mọi truy vấn đọc/xóa luôn đặt `organization_id: tenantId` ở cuối object `where` (ghi đè mọi key trùng nếu có).
  - Mọi lệnh cập nhật (`sanitizeTenantUpdate`) chủ động `delete safeData.organization_id` để ngăn việc chuyển bản ghi từ Tenant này sang Tenant khác.

### 5.2. Phép chia quan hệ (Relational Division) trong `staffing.service.ts`
Khi PM cần tìm ứng viên đạt **đồng thời** ví dụ 3 kỹ năng: `PROG >= 4`, `SWDN >= 4`, `SCTY >= 4` và còn trống `>= 40%` thời gian:
1. Dùng CTE `LatestAssessments` với hàm cửa sổ `ROW_NUMBER() OVER (PARTITION BY esa.employee_id, esa.skill_id ORDER BY esa.updated_at DESC)` để chỉ xét bản đánh giá mới nhất của từng kỹ năng trong Tenant.
2. Trong CTE `QualifiedEmployees`, lọc các dòng thỏa một trong N cặp điều kiện `(skill_id = :skill_i AND verified_level >= :level_i)`, sau đó gom nhóm `GROUP BY e.id, e.availability_percent` và áp dụng mệnh đề chia quan hệ:
   ```sql
   HAVING COUNT(DISTINCT la.skill_id) = :requiredCount
   ```
   Chỉ những nhân sự có số lượng kỹ năng riêng biệt đạt ngưỡng **bằng đúng tổng số kỹ năng yêu cầu** mới lọt qua bộ lọc, kết hợp `COUNT(*) OVER()` và `OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY` để phân trang chuẩn SQL Server trong 1 lần truy vấn.

### 5.3. Kiến trúc Hybrid AI & Chống ảo giác (Hallucination Guard) trong `ai.service.ts`
Thay vì giao toàn bộ phép tính cho LLM (dễ bịa số liệu hoặc bịa ID khóa học không tồn tại), hệ thống chia việc rõ ràng:
1. **SQL tính toán trước**: `calculateCareerGap` và `findFlexibleCandidatesForAiTeam` tính chính xác từng con số thiếu hụt, `% readiness`, `% availability` và danh sách `courseId` / `employeeId` có thật trong Tenant.
2. **LLM phân tích & sinh cấu trúc JSON** (kèm cơ chế **Deterministic Hybrid Fallback** giúp hệ thống luôn chạy 100% kể cả khi môi trường chấm bài không có Internet hoặc chưa điền `AI_API_KEY`).
3. **2 lớp kiểm định trước khi chạm DB**:
   - Kiểm tra cấu trúc và kiểu dữ liệu bằng **Zod Schema** (`aiGapAnalysisOutputSchema`, `aiRoadmapOutputSchema`, `aiTeamRecommendationOutputSchema`).
   - Đối chiếu tập khóa ngoại (`validSkillIds.has(...)`, `validCourseIds.has(...)`, `validEmployeeIds.has(...)`) để loại bỏ tuyệt đối mọi ID ảo giác trước khi ghi `LearningPlans` + `LearningPlanItems` trong `sequelize.transaction`.

---

## 6. Hướng dẫn kịch bản Demo 5 màn hình (3–5 phút)

1. **Phút 0:00 – 0:45 (Màn hình 1 — Multi-tenant & Auth)**:
   - Nhấn nút điền nhanh **TechNova (Manager)** → Đăng nhập → chỉ vào Sidebar thấy `TechNova Solutions` (có 2 nhân sự, 8 bản ghi đánh giá).
   - Chuyển nhanh sang **VietCloud (Tenant 2)** → Đăng nhập → thấy dữ liệu hoàn toàn tách biệt (chỉ có nhân sự của VietCloud). Quay lại **TechNova (Manager)**.
2. **Phút 0:45 – 1:30 (Màn hình 2 — Đánh giá SFIA 9 dựa trên Bằng chứng)**:
   - Thử nhập bậc vượt dải của kỹ năng (ví dụ `ARCH` bậc 2 trong khi SFIA 9 quy định 4–7) → hệ thống chặn lỗi rõ ràng.
   - Duyệt bản ghi `SELF_RATED` kỹ năng `SCTY` của Nguyễn Văn An hoặc gửi một bản tự đánh giá mới kèm link GitHub PR rồi bấm **Duyệt**.
3. **Phút 1:30 – 2:15 (Màn hình 3 — Lọc đa kỹ năng Relational Division)**:
   - Tích chọn đồng thời `PROG` (L4), `SWDN` (L4), `DBDS` (L4) với `% Availability >= 40%` → bấm tìm kiếm → SQL Server trả về đúng `Trần Thị Bình` (Senior đạt đủ cả 3 kỹ năng và còn trống 50%).
4. **Phút 2:15 – 3:15 (Màn hình 4 — Career Gap & Lộ trình học AI lưu DB)**:
   - Chọn nhân sự `Nguyễn Văn An` (Middle đang hướng lên Senior) → bấm **1. Tính Career Gap (SQL)** để xem các kỹ năng thiếu và khóa học gợi ý → bấm **2. AI Phân tích Lỗ hổng** → bấm **3. AI Sinh Lộ trình & Lưu DB** → đổi trạng thái 1 đầu việc từ `PENDING` sang `IN_PROGRESS`.
5. **Phút 3:15 – 4:15 (Màn hình 5 — AI Staffing từ Project Brief)**:
   - Chọn mẫu **Dự án Fintech Backend SaaS & Bảo mật OWASP** → bấm **AI Bóc tách Kỹ năng SFIA & Đề xuất Đội hình** → trình bày 3 bước hiển thị trên màn hình: Mã SFIA bóc tách được (`PROG`, `SWDN`, `DBDS`, `SCTY`) → Ứng viên SQL lọc được → 2 phương án đội hình (Ưu tiên chuyên môn vs Ưu tiên `% Availability`) kèm đánh đổi.

---

## 7. Lộ trình mở rộng sang Pilot & SaaS Thương mại

- **Giai đoạn 2 — Pilot nội bộ**: Bổ sung biểu đồ nhiệt **Skill Matrix Heatmap** toàn công ty, luồng AI đọc file CV/JD tự điền nháp hồ sơ kỹ năng (giải bài toán Cold-start), bảng `ProjectAllocations` tự động khấu trừ `% availability` theo thời gian dự án, xuất/nhập Excel cho HR và bảng `AuditLogs`.
- **Giai đoạn 3 — Thương mại hóa**: Kích hoạt bảo mật 2 lớp với **SQL Server Row-Level Security (RLS)** (`SESSION_CONTEXT(N'organization_id')`), Rate Limiting theo từng gói cước Tenant (`FREE` / `PRO` / `ENTERPRISE`), tích hợp SSO (Google Workspace / Microsoft Entra ID), thanh toán Seat-based Billing và hoàn tất giấy phép đối tác thương mại với **SFIA Foundation**.
