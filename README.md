# Nền Tảng SaaS Quản Trị Ma Trận Năng Lực, Phát Triển Nghề Nghiệp & Điều Phối Nhân Sự Tích Hợp AI (Chuẩn SFIA 9)

Nền tảng B2B SaaS đa doanh nghiệp (Multi-tenant) chuẩn hóa đánh giá kỹ năng IT theo khung **SFIA 9**, mở rộng linh hoạt sang khung năng lực HR tùy biến (Framework Engine), kết hợp **Hybrid AI (SQL tính toán – AI phân tích)** để khép kín vòng lặp: **Đánh giá bằng chứng → Phân tích Career Gap → Sinh lộ trình học cá nhân → Điều phối nhân sự dự án**.

## 1. Kiến trúc & Công nghệ cốt lõi

- **Backend**: Node.js, Express.js, TypeScript (`tsx`), Modular Layered Architecture + Manual DI (`Route → Middleware → Controller → Service → Repository → Sequelize Model → SQL Server`).
- **Database**: Microsoft SQL Server (MSSQL) + Sequelize ORM (`tedious`).
- **Bảo mật & Multi-tenant**: Shared Database, Shared Schema với cô lập tuyệt đối theo `organization_id` thông qua `TenantMiddleware` + `BaseTenantRepository`, JWT Authentication, `bcryptjs`, phân quyền RBAC (`ORG_ADMIN`, `MANAGER`, `EMPLOYEE`), Zod validation và Global Error Handler.
- **Tài liệu API**: Swagger UI (OpenAPI 3.0) hỗ trợ Bearer JWT tại `/api-docs`.
- **Frontend Demo**: Vite + TypeScript + Axios minh họa 5 màn hình nghiệp vụ cốt lõi.

## 2. Cấu trúc thư mục

```text
He_Thong_SaaS_Nang_Luc_Quan_Tri/
├── backend/                # REST API (Express + TypeScript + Sequelize MSSQL)
│   ├── src/
│   │   ├── config/         # Cấu hình env (Zod), Sequelize MSSQL, Swagger OpenAPI 3.0
│   │   ├── core/           # AppError, Middlewares, BaseTenantRepository, Utils
│   │   ├── models/         # Sequelize Models & Associations
│   │   ├── modules/        # Modular Layered (auth, departments, employees, frameworks, ...)
│   │   ├── app.ts          # Khởi tạo Express app & gắn Routes/Swagger/Error Handler
│   │   └── server.ts       # Entry point kết nối DB & lắng nghe port
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── database/               # SQL Server scripts
│   ├── init_schema.sql     # Khởi tạo 15 bảng cốt lõi (PK, FK, CHECK, INDEX ưu tiên organization_id)
│   └── seed_sfia9.sql      # Dữ liệu mẫu: 2 Tenant, 26 kỹ năng SFIA 9, 4 chức danh, khóa học mẫu
├── frontend/               # Ứng dụng Demo tối giản (Vite + TypeScript + Axios)
├── PROMPT_LOG.md           # Nhật ký prompt phát triển dự án
└── README.md
```

## 3. Hướng dẫn chạy nhanh (Quick Start)

### Bước 1: Khởi tạo Cơ sở dữ liệu SQL Server
1. Tạo database mới trên SQL Server (ví dụ: `sfia_saas_db`).
2. Chạy lần lượt 2 file script trong thư mục `database/`:
   - `database/init_schema.sql`
   - `database/seed_sfia9.sql`

### Bước 2: Cấu hình & chạy Backend
```bash
cd backend
cp .env.example .env
# Cập nhật thông tin kết nối SQL Server & JWT_SECRET trong file .env
npm install
npm run dev
```
- Health check: `http://localhost:4000/health`
- Swagger UI: `http://localhost:4000/api-docs`

### Bước 3: Chạy Frontend Demo
```bash
cd frontend
npm install
npm run dev
```

## 4. Lộ trình MVP (4 Tuần)
- **Tuần 1**: Khóa Schema SQL Server + Seed SFIA 9 + Dựng khung Express/TS, Bảo mật, `BaseTenantRepository`, Swagger UI, Module `auth`.
- **Tuần 2**: Module nghiệp vụ cốt lõi (`departments`, `employees`, `frameworks`, `job-roles`, `assessments`, `courses`).
- **Tuần 3**: Truy vấn SQL nâng cao (Relational Division) & 3 luồng AI Copilot (Gap Analysis, LearningPlan, AI Staffing).
- **Tuần 4**: 5 màn hình Demo Vite + Axios, rà soát Swagger UI, hoàn thiện `PROMPT_LOG.md` & Video Demo.
