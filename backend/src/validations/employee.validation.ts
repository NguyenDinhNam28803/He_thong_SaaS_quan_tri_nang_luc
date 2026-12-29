import { z } from 'zod';

const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const listEmployeesSchema = z.object({
  query: z.object({
    departmentId: z.coerce.number().int().positive().optional(),
    jobRoleId: z.coerce.number().int().positive().optional(),
    minAvailability: z.coerce.number().int().min(0).max(100).optional(),
    search: z.string().trim().optional(),
  }),
});

export const createEmployeeSchema = z.object({
  body: z.object({
    employeeCode: z.string().trim().min(2).max(50),
    fullName: z.string().trim().min(2).max(150),
    userId: z.coerce.number().int().positive().nullable().optional(),
    departmentId: z.coerce.number().int().positive().nullable().optional(),
    jobRoleId: z.coerce.number().int().positive().nullable().optional(),
    availabilityPercent: z.coerce.number().int().min(0).max(100).optional().default(100),
    joinedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày YYYY-MM-DD').nullable().optional(),
  }),
});

export const updateEmployeeSchema = z.object({
  params: idParam,
  body: z.object({
    employeeCode: z.string().trim().min(2).max(50).optional(),
    fullName: z.string().trim().min(2).max(150).optional(),
    userId: z.coerce.number().int().positive().nullable().optional(),
    departmentId: z.coerce.number().int().positive().nullable().optional(),
    jobRoleId: z.coerce.number().int().positive().nullable().optional(),
    availabilityPercent: z.coerce.number().int().min(0).max(100).optional(),
    joinedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày YYYY-MM-DD').nullable().optional(),
  }),
});

export const employeeIdParamSchema = z.object({
  params: idParam,
});

export const careerGapQuerySchema = z.object({
  params: idParam,
  query: z.object({
    targetRoleId: z.coerce.number().int().positive().optional(),
    cycleId: z.coerce.number().int().positive().optional(),
  }),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>['body'];
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>['body'];
