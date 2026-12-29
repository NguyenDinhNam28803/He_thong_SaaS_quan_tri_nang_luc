import { z } from 'zod';

const courseSkillItemSchema = z
  .object({
    skillId: z.coerce.number().int().positive(),
    fromLevel: z.coerce.number().int().min(1).max(7),
    toLevel: z.coerce.number().int().min(1).max(7),
  })
  .refine((item) => item.fromLevel <= item.toLevel, {
    message: 'fromLevel phải nhỏ hơn hoặc bằng toLevel',
    path: ['fromLevel'],
  });

const idParam = z.object({
  id: z.coerce.number().int().positive(),
});

export const createCourseSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(250),
    provider: z.string().trim().max(150).nullable().optional(),
    courseUrl: z.string().trim().url('courseUrl phải là URL hợp lệ').max(1000).nullable().optional(),
    durationHours: z.coerce.number().positive().nullable().optional(),
    description: z.string().trim().max(1500).nullable().optional(),
    skills: z.array(courseSkillItemSchema).optional(),
  }),
});

export const updateCourseSchema = z.object({
  params: idParam,
  body: z.object({
    title: z.string().trim().min(2).max(250).optional(),
    provider: z.string().trim().max(150).nullable().optional(),
    courseUrl: z.string().trim().url('courseUrl phải là URL hợp lệ').max(1000).nullable().optional(),
    durationHours: z.coerce.number().positive().nullable().optional(),
    description: z.string().trim().max(1500).nullable().optional(),
    skills: z.array(courseSkillItemSchema).optional(),
  }),
});

export const courseIdParamSchema = z.object({
  params: idParam,
});

export type CreateCourseInput = z.infer<typeof createCourseSchema>['body'];
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>['body'];
