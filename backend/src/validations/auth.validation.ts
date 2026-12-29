import { z } from 'zod';

export const registerOrgSchema = z.object({
  body: z.object({
    organizationName: z.string().trim().min(2, 'Tên doanh nghiệp tối thiểu 2 ký tự').max(200),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/, 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang')
      .min(2)
      .max(100),
    planTier: z.enum(['FREE', 'PRO', 'ENTERPRISE']).optional().default('FREE'),
    adminEmail: z.string().trim().email('Email không hợp lệ').toLowerCase(),
    password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(128),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    organizationSlug: z.string().trim().toLowerCase().min(2, 'Thiếu mã doanh nghiệp (slug)'),
    email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
    password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  }),
});

export type RegisterOrgInput = z.infer<typeof registerOrgSchema>['body'];
export type LoginInput = z.infer<typeof loginSchema>['body'];
