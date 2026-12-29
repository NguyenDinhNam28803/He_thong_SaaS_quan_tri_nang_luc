import { z } from 'zod';

const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const createDepartmentSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(150),
    description: z.string().trim().max(500).nullable().optional(),
    managerUserId: z.coerce.number().int().positive().nullable().optional(),
  }),
});

export const updateDepartmentSchema = z.object({
  params: idParam,
  body: z.object({
    name: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    managerUserId: z.coerce.number().int().positive().nullable().optional(),
  }),
});

export const departmentIdParamSchema = z.object({
  params: idParam,
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>['body'];
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>['body'];
