import { z } from 'zod';

export const createFrameworkSchema = z.object({
  body: z.object({
    code: z.string().trim().toUpperCase().min(2).max(50),
    name: z.string().trim().min(2).max(200),
    version: z.string().trim().max(30).optional().default('1.0'),
    frameworkType: z.enum(['SFIA', 'HR_CUSTOM', 'TECHNICAL_CUSTOM']).optional().default('HR_CUSTOM'),
    description: z.string().trim().max(1000).nullable().optional(),
  }),
});

export const listSkillsSchema = z.object({
  query: z.object({
    frameworkId: z.coerce.number().int().positive().optional(),
    category: z.string().trim().optional(),
    search: z.string().trim().optional(),
  }),
});

export const createSkillSchema = z.object({
  body: z
    .object({
      frameworkId: z.coerce.number().int().positive(),
      code: z.string().trim().toUpperCase().min(2).max(20),
      name: z.string().trim().min(2).max(200),
      category: z.string().trim().min(2).max(150),
      subcategory: z.string().trim().max(150).nullable().optional(),
      description: z.string().trim().max(2000).nullable().optional(),
      minLevel: z.coerce.number().int().min(1).max(7),
      maxLevel: z.coerce.number().int().min(1).max(7),
      levelDefinitions: z
        .array(
          z.object({
            level: z.coerce.number().int().min(1).max(7),
            guidingPhrase: z.string().trim().min(2).max(255),
            criteriaDescription: z.string().trim().min(2).max(2000),
          })
        )
        .optional(),
    })
    .refine((data) => data.minLevel <= data.maxLevel, {
      message: 'minLevel phải nhỏ hơn hoặc bằng maxLevel',
      path: ['minLevel'],
    }),
});

export type CreateFrameworkInput = z.infer<typeof createFrameworkSchema>['body'];
export type CreateSkillInput = z.infer<typeof createSkillSchema>['body'];
