import { env } from './env';

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SFIA 9 & AI Competency SaaS API (Node.js TypeScript MVC + Service)',
    version: '1.0.0',
    description:
      'RESTful API nền tảng B2B SaaS Quản trị Ma trận Năng lực (chuẩn SFIA 9), Phát triển Nghề nghiệp & Điều phối Nhân sự Tích hợp Hybrid AI.',
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}`,
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      RegisterOrgRequest: {
        type: 'object',
        required: ['organizationName', 'slug', 'adminEmail', 'password'],
        properties: {
          organizationName: { type: 'string', example: 'Alpha Tech JSC' },
          slug: { type: 'string', example: 'alpha-tech' },
          planTier: { type: 'string', enum: ['FREE', 'PRO', 'ENTERPRISE'], default: 'FREE' },
          adminEmail: { type: 'string', format: 'email', example: 'admin@alphatech.vn' },
          password: { type: 'string', minLength: 8, example: 'Password@123' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['organizationSlug', 'email', 'password'],
        properties: {
          organizationSlug: { type: 'string', example: 'technova' },
          email: { type: 'string', format: 'email', example: 'admin@technova.vn' },
          password: { type: 'string', example: 'Password@123' },
        },
      },
      SelfRateRequest: {
        type: 'object',
        required: ['skillId', 'selfLevel'],
        properties: {
          employeeId: { type: 'integer', example: 1 },
          skillId: { type: 'integer', example: 1 },
          cycleId: { type: 'integer', example: 1 },
          selfLevel: { type: 'integer', minimum: 1, maximum: 7, example: 4 },
          evidenceUrl: { type: 'string', example: 'https://github.com/technova/core-api/pull/201' },
          evidenceNote: { type: 'string', example: 'Thiết kế & triển khai API phân quyền Multi-tenant' },
        },
      },
      VerifyAssessmentRequest: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['VERIFIED', 'REJECTED'], default: 'VERIFIED' },
          verifiedLevel: { type: 'integer', minimum: 1, maximum: 7, example: 4 },
          evidenceNote: { type: 'string', example: 'Đạt tiêu chí SFIA 9 Level 4 sau review PR' },
        },
      },
      StaffingSearchRequest: {
        type: 'object',
        required: ['requiredSkills'],
        properties: {
          requiredSkills: {
            type: 'array',
            items: {
              type: 'object',
              required: ['skillId', 'minLevel'],
              properties: {
                skillId: { type: 'integer', example: 1 },
                minLevel: { type: 'integer', minimum: 1, maximum: 7, example: 4 },
              },
            },
          },
          minAvailability: { type: 'integer', minimum: 0, maximum: 100, default: 30 },
          includeSelfRated: { type: 'boolean', default: false },
          page: { type: 'integer', default: 1 },
          limit: { type: 'integer', default: 10 },
        },
      },
      AiAnalyzeGapRequest: {
        type: 'object',
        required: ['employeeId'],
        properties: {
          employeeId: { type: 'integer', example: 1 },
          targetRoleId: { type: 'integer', example: 2 },
        },
      },
      AiGenerateRoadmapRequest: {
        type: 'object',
        required: ['employeeId'],
        properties: {
          employeeId: { type: 'integer', example: 1 },
          targetRoleId: { type: 'integer', example: 2 },
          durationWeeks: { type: 'integer', default: 8 },
        },
      },
      AiRecommendTeamRequest: {
        type: 'object',
        required: ['projectBrief'],
        properties: {
          projectBrief: {
            type: 'string',
            example:
              'Xây dựng nền tảng Fintech Backend SaaS Multi-tenant với Node.js TypeScript, SQL Server hiệu năng cao và tiêu chuẩn bảo mật OWASP chặt chẽ.',
          },
          teamSize: { type: 'integer', default: 2 },
          minAvailability: { type: 'integer', default: 40 },
          includeSelfRated: { type: 'boolean', default: true },
        },
      },
    },
  },
  tags: [
    { name: 'System', description: 'Kiểm tra trạng thái hệ thống' },
    { name: 'Auth & Tenant', description: 'Đăng ký doanh nghiệp, đăng nhập JWT và thông tin phiên' },
    { name: 'Departments & Employees', description: 'Quản lý phòng ban, hồ sơ nhân sự, % availability & Career Gap' },
    { name: 'Frameworks & Skills', description: 'Khung SFIA 9 hệ thống & Khung HR tùy biến (Framework Engine)' },
    { name: 'Job Roles', description: 'Chức danh mục tiêu, Career Path & yêu cầu bậc kỹ năng' },
    { name: 'Assessments', description: 'Chu kỳ đánh giá, tự đánh giá kèm bằng chứng & quản lý xác nhận' },
    { name: 'Courses', description: 'Danh mục khóa học nội bộ & ánh xạ nâng bậc kỹ năng' },
    { name: 'Staffing (Relational Division)', description: 'Tìm kiếm & lọc nhân sự đạt đồng thời đa kỹ năng SFIA + % availability' },
    { name: 'AI Copilot (Hybrid AI)', description: 'Phân tích lỗ hổng, sinh lộ trình học lưu DB & ghép đội hình từ Project Brief (Zod validated)' },
  ],
  paths: {
    '/health': {
      get: { tags: ['System'], summary: 'Kiểm tra trạng thái hoạt động của API', responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/auth/register-org': {
      post: {
        tags: ['Auth & Tenant'],
        summary: 'Đăng ký doanh nghiệp mới (Tenant) cùng tài khoản ORG_ADMIN trong 1 ACID Transaction',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterOrgRequest' } } } },
        responses: { 201: { description: 'Tạo Tenant & ORG_ADMIN thành công' } },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth & Tenant'],
        summary: 'Đăng nhập vào doanh nghiệp (Tenant) và nhận JWT Bearer Token',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } } },
        responses: { 200: { description: 'Đăng nhập thành công' } },
      },
    },
    '/api/v1/auth/me': {
      get: { tags: ['Auth & Tenant'], summary: 'Lấy thông tin người dùng & Tenant hiện tại', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/departments': {
      get: { tags: ['Departments & Employees'], summary: 'Danh sách phòng ban trong Tenant', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Departments & Employees'], summary: 'Tạo phòng ban mới (ORG_ADMIN / MANAGER)', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/departments/{id}': {
      get: { tags: ['Departments & Employees'], summary: 'Chi tiết phòng ban', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
      patch: { tags: ['Departments & Employees'], summary: 'Cập nhật phòng ban', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Departments & Employees'], summary: 'Xóa phòng ban (ORG_ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/employees': {
      get: { tags: ['Departments & Employees'], summary: 'Danh sách nhân sự (lọc theo departmentId, jobRoleId, minAvailability, search)', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Departments & Employees'], summary: 'Tạo hồ sơ nhân sự mới', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/employees/{id}': {
      get: { tags: ['Departments & Employees'], summary: 'Chi tiết hồ sơ nhân sự', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
      patch: { tags: ['Departments & Employees'], summary: 'Cập nhật hồ sơ nhân sự & % availability', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Departments & Employees'], summary: 'Xóa hồ sơ nhân sự (ORG_ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/employees/{id}/career-gap': {
      get: {
        tags: ['Departments & Employees'],
        summary: 'Tự động tính toán Career Gap & gợi ý khóa học nội bộ',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'targetRoleId', in: 'query', schema: { type: 'integer' } },
          { name: 'cycleId', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Kết quả Career Gap chuẩn hóa' } },
      },
    },
    '/api/v1/frameworks': {
      get: { tags: ['Frameworks & Skills'], summary: 'Danh sách khung SFIA 9 & khung HR tùy biến', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Frameworks & Skills'], summary: 'Tạo khung năng lực tùy biến cho doanh nghiệp', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/skills': {
      get: { tags: ['Frameworks & Skills'], summary: 'Danh mục kỹ năng SFIA 9 & tiêu chí từng bậc', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Frameworks & Skills'], summary: 'Thêm kỹ năng tùy biến vào khung của doanh nghiệp', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/job-roles': {
      get: { tags: ['Job Roles'], summary: 'Danh sách chức danh, Career Path & yêu cầu kỹ năng', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Job Roles'], summary: 'Tạo chức danh mới', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/job-roles/{id}/requirements': {
      put: { tags: ['Job Roles'], summary: 'Cập nhật ma trận yêu cầu kỹ năng & bậc SFIA mục tiêu cho chức danh', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/assessments/cycles': {
      get: { tags: ['Assessments'], summary: 'Danh sách chu kỳ đánh giá', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Assessments'], summary: 'Tạo chu kỳ đánh giá mới', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/assessments': {
      get: { tags: ['Assessments'], summary: 'Danh sách đánh giá năng lực trong Tenant', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/api/v1/assessments/self-rate': {
      post: {
        tags: ['Assessments'],
        summary: 'Nhân viên tự đánh giá bậc SFIA kèm bằng chứng (evidence_url)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/SelfRateRequest' } } } },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/api/v1/assessments/{id}/verify': {
      patch: {
        tags: ['Assessments'],
        summary: 'Quản lý duyệt bậc kỹ năng (VERIFIED / REJECTED)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/VerifyAssessmentRequest' } } } },
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/v1/courses': {
      get: { tags: ['Courses'], summary: 'Danh mục khóa học nội bộ & kỹ năng nâng cấp', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Courses'], summary: 'Tạo khóa học mới kèm ánh xạ CourseSkills', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/api/v1/staffing/search': {
      post: {
        tags: ['Staffing (Relational Division)'],
        summary: 'Truy vấn Relational Division: tìm nhân sự đạt đồng thời tất cả kỹ năng SFIA yêu cầu & đủ % availability',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/StaffingSearchRequest' } } } },
        responses: { 200: { description: 'Danh sách ứng viên đạt chuẩn kèm matchScore & phân trang' } },
      },
    },
    '/api/v1/ai/analyze-gap': {
      post: {
        tags: ['AI Copilot (Hybrid AI)'],
        summary: 'Phân tích chuyên sâu Career Gap bằng AI (validate đầu ra bằng Zod)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AiAnalyzeGapRequest' } } } },
        responses: { 200: { description: 'Báo cáo phân tích Career Gap từ AI' } },
      },
    },
    '/api/v1/ai/generate-roadmap': {
      post: {
        tags: ['AI Copilot (Hybrid AI)'],
        summary: 'AI sinh Lộ trình học tập (LearningPlan + LearningPlanItems) và lưu ngược vào SQL Server',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AiGenerateRoadmapRequest' } } } },
        responses: { 201: { description: 'Lộ trình học tập đã lưu vào DB' } },
      },
    },
    '/api/v1/ai/learning-plans': {
      get: {
        tags: ['AI Copilot (Hybrid AI)'],
        summary: 'Danh sách các lộ trình học tập đã sinh trong Tenant',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'employeeId', in: 'query', schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/v1/ai/learning-plans/items/{itemId}/status': {
      patch: {
        tags: ['AI Copilot (Hybrid AI)'],
        summary: 'Cập nhật tiến độ đầu việc trong lộ trình học (PENDING / IN_PROGRESS / COMPLETED)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'itemId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/v1/ai/recommend-team': {
      post: {
        tags: ['AI Copilot (Hybrid AI)'],
        summary: 'AI bóc tách Project Brief → SQL lọc ứng viên → AI đề xuất 2–3 phương án đội hình dự án',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AiRecommendTeamRequest' } } } },
        responses: { 200: { description: 'Đề xuất đội hình dự án đã kiểm chứng qua Zod' } },
      },
    },
  },
};
