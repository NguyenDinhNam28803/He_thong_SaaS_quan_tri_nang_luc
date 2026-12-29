import { z } from 'zod';

// ============================================================================
// 1. REQUEST INPUT SCHEMAS (VALIDATE CLIENT REQUESTS)
// ============================================================================

export const analyzeGapRequestSchema = z.object({
  body: z.object({
    employeeId: z.coerce.number().int().positive(),
    targetRoleId: z.coerce.number().int().positive().optional(),
  }),
});

export const generateRoadmapRequestSchema = z.object({
  body: z.object({
    employeeId: z.coerce.number().int().positive(),
    targetRoleId: z.coerce.number().int().positive().optional(),
    planTitle: z.string().trim().min(3).max(250).optional(),
    durationWeeks: z.coerce.number().int().min(2).max(52).optional().default(8),
  }),
});

export const recommendTeamRequestSchema = z.object({
  body: z.object({
    projectBrief: z
      .string()
      .trim()
      .min(15, 'Mô tả dự án (Project Brief) cần tối thiểu 15 ký tự')
      .max(5000),
    teamSize: z.coerce.number().int().min(1).max(10).optional().default(2),
    minAvailability: z.coerce.number().int().min(10).max(100).optional().default(30),
    includeSelfRated: z.boolean().optional().default(true),
  }),
});

export const listLearningPlansQuerySchema = z.object({
  query: z.object({
    employeeId: z.coerce.number().int().positive().optional(),
  }),
});

export const updateLearningPlanItemStatusSchema = z.object({
  params: z.object({
    itemId: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  }),
});

// ============================================================================
// 2. STRICT AI OUTPUT SCHEMAS (VALIDATE LLM / HYBRID ENGINE JSON OUTPUTS)
// ============================================================================

export const aiGapAnalysisOutputSchema = z.object({
  overallSummary: z.string().min(10),
  readinessVerdict: z.enum(['READY', 'NEARLY_READY', 'NEEDS_UPSKILLING']),
  strengths: z.array(z.string().min(3)),
  criticalGaps: z.array(
    z.object({
      skillCode: z.string().min(2),
      skillName: z.string().min(2),
      currentLevel: z.number().int().min(0).max(7),
      targetLevel: z.number().int().min(1).max(7),
      impactAnalysis: z.string().min(5),
      evidenceAdvice: z.string().min(5),
    })
  ),
  recommendedFocus: z.array(z.string().min(3)).min(1),
});

export const aiRoadmapOutputSchema = z.object({
  planTitle: z.string().min(3).max(250),
  analysisSummary: z.string().min(10),
  items: z
    .array(
      z.object({
        skillId: z.number().int().positive().nullable(),
        courseId: z.number().int().positive().nullable(),
        actionTitle: z.string().min(3).max(300),
        actionDescription: z.string().min(5).max(1500),
        targetLevel: z.number().int().min(1).max(7).nullable(),
        dueInDays: z.number().int().min(1).max(365),
      })
    )
    .min(1),
});

export const aiExtractedBriefSkillsSchema = z.object({
  requirements: z
    .array(
      z.object({
        skillCode: z.string().trim().toUpperCase().min(2).max(20),
        minLevel: z.number().int().min(1).max(7),
        reason: z.string().min(3),
      })
    )
    .min(1),
});

export const aiTeamRecommendationOutputSchema = z.object({
  briefSummary: z.string().min(5),
  options: z
    .array(
      z.object({
        optionName: z.string().min(3),
        strategy: z.string().min(5),
        confidenceScore: z.number().int().min(0).max(100),
        members: z
          .array(
            z.object({
              employeeId: z.number().int().positive(),
              assignedRole: z.string().min(2),
              reason: z.string().min(5),
            })
          )
          .min(1),
        tradeOffs: z.string().min(5),
      })
    )
    .min(1)
    .max(3),
});

export type AnalyzeGapRequestInput = z.infer<typeof analyzeGapRequestSchema>['body'];
export type GenerateRoadmapRequestInput = z.infer<typeof generateRoadmapRequestSchema>['body'];
export type RecommendTeamRequestInput = z.infer<typeof recommendTeamRequestSchema>['body'];
export type AiGapAnalysisOutput = z.infer<typeof aiGapAnalysisOutputSchema>;
export type AiRoadmapOutput = z.infer<typeof aiRoadmapOutputSchema>;
export type AiExtractedBriefSkills = z.infer<typeof aiExtractedBriefSkillsSchema>;
export type AiTeamRecommendationOutput = z.infer<typeof aiTeamRecommendationOutputSchema>;
