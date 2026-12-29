import { z } from 'zod';

export const staffingSearchSchema = z.object({
  body: z.object({
    requiredSkills: z
      .array(
        z.object({
          skillId: z.coerce.number().int().positive(),
          minLevel: z.coerce.number().int().min(1).max(7),
        })
      )
      .min(1, 'Cần chọn ít nhất 1 kỹ năng để tìm kiếm nhân sự'),
    minAvailability: z.coerce.number().int().min(0).max(100).optional().default(20),
    departmentId: z.coerce.number().int().positive().optional(),
    jobRoleId: z.coerce.number().int().positive().optional(),
    includeSelfRated: z.boolean().optional().default(false),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  }),
});

export type StaffingSearchInput = z.infer<typeof staffingSearchSchema>['body'];
