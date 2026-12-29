import { z } from 'zod';

export const createCycleSchema = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(150),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày YYYY-MM-DD'),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày YYYY-MM-DD'),
      status: z.enum(['DRAFT', 'ACTIVE', 'CLOSED']).optional().default('ACTIVE'),
    })
    .refine((data) => data.startDate <= data.endDate, {
      message: 'startDate phải nhỏ hơn hoặc bằng endDate',
      path: ['startDate'],
    }),
});

export const listAssessmentsSchema = z.object({
  query: z.object({
    employeeId: z.coerce.number().int().positive().optional(),
    cycleId: z.coerce.number().int().positive().optional(),
    skillId: z.coerce.number().int().positive().optional(),
    status: z.enum(['SELF_RATED', 'VERIFIED', 'REJECTED']).optional(),
  }),
});

export const selfRateSchema = z.object({
  body: z.object({
    employeeId: z.coerce.number().int().positive().optional(),
    skillId: z.coerce.number().int().positive(),
    cycleId: z.coerce.number().int().positive().optional(),
    selfLevel: z.coerce.number().int().min(1).max(7),
    evidenceUrl: z.string().trim().url('evidenceUrl phải là URL hợp lệ').max(1000).nullable().optional(),
    evidenceNote: z.string().trim().max(1000).nullable().optional(),
  }),
});

export const verifyAssessmentSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum(['VERIFIED', 'REJECTED']).default('VERIFIED'),
    verifiedLevel: z.coerce.number().int().min(1).max(7).nullable().optional(),
    evidenceNote: z.string().trim().max(1000).nullable().optional(),
  }),
});

export type CreateCycleInput = z.infer<typeof createCycleSchema>['body'];
export type SelfRateInput = z.infer<typeof selfRateSchema>['body'];
export type VerifyAssessmentInput = z.infer<typeof verifyAssessmentSchema>['body'];
