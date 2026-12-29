import { env } from './env';

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SFIA 9 & AI Competency SaaS API',
    version: '1.0.0',
    description:
      'REST API nền tảng B2B SaaS Quản trị Ma trận Năng lực (chuẩn SFIA 9), Phát triển Nghề nghiệp & Điều phối Nhân sự Tích hợp AI.',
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
    },
  },
  tags: [
    { name: 'System', description: 'Kiểm tra trạng thái hệ thống' },
    { name: 'Auth & Tenant', description: 'Đăng ký doanh nghiệp, đăng nhập JWT và thông tin phiên' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Kiểm tra trạng thái hoạt động của API',
        responses: {
          200: { description: 'Hệ thống đang hoạt động bình thường' },
        },
      },
    },
    '/api/v1/auth/register-org': {
      post: {
        tags: ['Auth & Tenant'],
        summary: 'Đăng ký doanh nghiệp mới (Tenant) cùng tài khoản ORG_ADMIN trong 1 ACID Transaction',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RegisterOrgRequest' },
            },
          },
        },
        responses: {
          201: { description: 'Tạo Tenant & ORG_ADMIN thành công' },
          409: { description: 'Slug doanh nghiệp đã tồn tại' },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth & Tenant'],
        summary: 'Đăng nhập vào doanh nghiệp (Tenant) và nhận JWT Bearer Token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: { description: 'Đăng nhập thành công' },
          401: { description: 'Sai thông tin đăng nhập' },
        },
      },
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth & Tenant'],
        summary: 'Lấy thông tin người dùng & Tenant hiện tại',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Thông tin phiên hiện tại (đã ẩn trường nhạy cảm)' },
          401: { description: 'Chưa xác thực hoặc token không hợp lệ' },
        },
      },
    },
  },
};
