import { z } from 'zod';

const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const createJobRoleSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(150),
    levelName: z.string().trim().max(50).nullable().optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    nextRoleId: z.coerce.number().int().positive().nullable().optional(),
  }),
});

export const updateJobRoleSchema = z.object({
  params: idParam,
  body: z.object({
    title: z.string().trim().min(2).max(150).optional(),
    levelName: z.string().trim().max(50).nullable().optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    nextRoleId: z.coerce.number().int().positive().nullable().optional(),
  }),
});

export const jobRoleIdParamSchema = z.object({
  params: idParam,
});

export const setJobRoleRequirementsSchema = z.object({
  params: idParam,
  body: z.object({
    requirements: z
      .array(
        z.object({
          skillId: z.coerce.number().int().positive(),
          targetLevel: z.coerce.number().int().min(1).max(7),
          isMandatory: z.boolean().optional().default(true),
        })
      )
      .min(1, 'Cần ít nhất 1 kỹ năng yêu cầu cho chức danh'),
  }),
});

export type CreateJobRoleInput = z.infer<typeof createJobRoleSchema>['body'];
export type UpdateJobRoleInput = z.infer<typeof updateJobRoleSchema>['body'];
export type SetJobRoleRequirementsInput = z.infer<typeof setJobRoleRequirementsSchema>['body'];
