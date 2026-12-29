# Nền Tảng SaaS Quản Trị Ma Trận Năng Lực, Phát Triển Nghề Nghiệp & Điều Phối Nhân Sự Tích Hợp AI (Chuẩn SFIA 9)

Nền tảng B2B SaaS đa doanh nghiệp (**Multi-tenant**) chuẩn hóa đánh giá kỹ năng IT theo khung **SFIA 9**, mở rộng linh hoạt sang khung năng lực HR tùy biến (**Framework Engine**), kết hợp **Hybrid AI (SQL tính toán – AI phân tích)** để khép kín vòng lặp: **Đánh giá có bằng chứng → Phân tích Career Gap → Sinh lộ trình học cá nhân lưu DB → Điều phối nhân sự dự án**.

👉 **Đọc báo cáo kiến trúc & giải thích kỹ thuật chi tiết tại:** [`docs/BAO_CAO_CHI_TIET_DU_AN.md`](./docs/BAO_CAO_CHI_TIET_DU_AN.md)

---

## 1. Kiến trúc & Công nghệ cốt lõi

- **Backend**: Node.js + Express.js + **TypeScript (`tsx`)** theo mô hình **MVC + Service Layer RESTful API** (`Route → Middleware → Controller → Service → Model (Sequelize) → SQL Server`).
- **Database**: Microsoft SQL Server (MSSQL) + Sequelize ORM (`tedious`) + Truy vấn nâng cao **Relational Division**.
- **Bảo mật & Multi-tenant**: Shared Database, Shared Schema cô lập tuyệt đối theo `organization_id` qua `TenantMiddleware` + `tenantScope` helper, JWT, `bcryptjs`, phân quyền RBAC (`ORG_ADMIN`, `MANAGER`, `EMPLOYEE`), Zod validation & Global Error Handler.
- **Hybrid AI Copilot**: Hỗ trợ Google Gemini / OpenAI JSON mode kèm **Deterministic Hybrid Fallback** (hoạt động mượt ngay cả khi chưa cấu hình API key), kiểm chứng nghiêm ngặt đầu ra bằng `Zod` & chống ảo giác khóa ngoại.
- **Tài liệu API & Kiểm thử**: Swagger UI (OpenAPI 3.0 + Bearer JWT) tại `/api-docs`, Unit Tests tích hợp sẵn với `node:test`.
- **Frontend Demo**: Vite + TypeScript + Axios minh họa trọn vẹn **5 màn hình nghiệp vụ cốt lõi**.

---

## 2. Cấu trúc thư mục

```text
He_Thong_SaaS_Nang_Luc_Quan_Tri/
├── backend/                # RESTful API (Node.js TypeScript + Express MVC + Service Layer)
│   ├── src/
│   │   ├── config/         # Cấu hình env (Zod), Sequelize MSSQL, Swagger OpenAPI 3.0
│   │   ├── models/         # [M] 15 Sequelize Models & Associations
│   │   ├── services/       # [S] 9 Services: Auth, Dept, Employee, Framework, JobRole, Assessment, Course, Staffing, AI
│   │   ├── controllers/    # [C] Thin HTTP Controllers gọi tầng Service
│   │   ├── routes/         # Định tuyến RESTful API (/api/v1/*)
│   │   ├── middlewares/    # Auth JWT, Tenant, RBAC, Zod Validate, Global Error Handler
│   │   ├── validations/    # Zod Input Schemas & AI Output Schemas
│   │   ├── utils/          # AppError, JWT, Response formatter, tenantScope helper
│   │   ├── __tests__/      # Unit Tests (Multi-tenant, SFIA rules, Relational Division, AI Zod)
│   │   ├── app.ts          # Khởi tạo Express app, Swagger UI, Routes & Error Handler
│   │   └── server.ts       # Entry point kết nối DB & mở cổng HTTP
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── database/               # SQL Server scripts
│   ├── init_schema.sql     # Khởi tạo 15 bảng cốt lõi (PK, FK, CHECK, INDEX ưu tiên organization_id)
│   └── seed_sfia9.sql      # Dữ liệu mẫu: 2 Tenant, 26 kỹ năng SFIA 9, 4 chức danh, khóa học & đánh giá mẫu
├── frontend/               # Ứng dụng Demo 5 màn hình (Vite + TypeScript + Axios)
├── docs/
│   └── BAO_CAO_CHI_TIET_DU_AN.md # Tài liệu báo cáo kiến trúc, API & giải thích code trọng tâm
├── PROMPT_LOG.md           # Nhật ký 12 Prompt kỹ thuật phát triển dự án
└── README.md
```

---

## 3. Hướng dẫn chạy nhanh (Quick Start)

### Bước 1: Khởi tạo Cơ sở dữ liệu SQL Server
1. Tạo database mới trên SQL Server (ví dụ: `sfia_saas_db`).
2. Chạy lần lượt 2 file script trong thư mục `database/`:
   - `database/init_schema.sql`
   - `database/seed_sfia9.sql`

### Bước 2: Cấu hình, kiểm thử & chạy Backend
```bash
cd backend
# Cập nhật DB_HOST, DB_USER, DB_PASSWORD (và tùy chọn AI_API_KEY) trong file .env
npm install
npm test          # Chạy Unit Tests
npm run dev       # Chạy server tại http://localhost:4000
```
- Health check: `http://localhost:4000/health`
- Swagger UI: `http://localhost:4000/api-docs`

### Bước 3: Chạy 5 màn hình Frontend Demo
```bash
cd frontend
npm install
npm run dev       # Mở http://localhost:5173
```
- Tài khoản mẫu có sẵn nút điền nhanh trên Màn hình 1 (mật khẩu chung: `Password@123`):
  - Tenant 1 (`technova`): `admin@technova.vn` (`ORG_ADMIN`), `manager@technova.vn` (`MANAGER`), `an.nguyen@technova.vn` (`EMPLOYEE`).
  - Tenant 2 (`vietcloud`): `admin@vietcloud.vn` (`ORG_ADMIN`).
