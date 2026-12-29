import { Op } from 'sequelize';
import { ZodSchema } from 'zod';
import { sequelize } from '../config/database';
import { env } from '../config/env';
import {
  CourseSkill,
  Employee,
  JobRole,
  LearningPlan,
  LearningPlanItem,
  LearningPlanItemStatus,
  Skill,
  TrainingCourse,
} from '../models';
import { AppError } from '../utils/AppError';
import { withTenant, withTenantPayload } from '../utils/tenantScope';
import {
  AiExtractedBriefSkills,
  aiExtractedBriefSkillsSchema,
  AiGapAnalysisOutput,
  aiGapAnalysisOutputSchema,
  AiRoadmapOutput,
  aiRoadmapOutputSchema,
  AiTeamRecommendationOutput,
  aiTeamRecommendationOutputSchema,
  AnalyzeGapRequestInput,
  GenerateRoadmapRequestInput,
  RecommendTeamRequestInput,
} from '../validations/ai.validation';
import { calculateCareerGap } from './employee.service';
import { findFlexibleCandidatesForAiTeam, StaffingCandidateResult } from './staffing.service';

export type AiExecutionMode = 'LLM' | 'HYBRID_DETERMINISTIC_FALLBACK';

/**
 * Gọi LLM thật (Gemini hoặc OpenAI) để nhận JSON chuẩn hóa và kiểm tra nghiêm ngặt qua Zod.
 * Trả về null nếu chưa cấu hình AI_API_KEY hoặc LLM phản hồi lỗi, để chuyển mượt sang Hybrid Deterministic Fallback.
 */
async function callLlmStructuredJson<T>(
  systemInstruction: string,
  userPrompt: string,
  schema: ZodSchema<T>
): Promise<T | null> {
  if (!env.AI_API_KEY || env.AI_API_KEY.trim() === '') {
    return null;
  }

  try {
    let rawText = '';

    if (env.AI_PROVIDER === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        env.AI_MODEL
      )}:generateContent?key=${encodeURIComponent(env.AI_API_KEY)}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) return null;
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } else {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.AI_MODEL,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
        }),
      });

      if (!response.ok) return null;
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = data.choices?.[0]?.message?.content ?? '';
    }

    if (!rawText) return null;
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsedJson = JSON.parse(cleaned);
    return schema.parse(parsedJson);
  } catch {
    return null;
  }
}

// ============================================================================
// LUỒNG AI 1: PHÂN TÍCH LỖ HỔNG KỸ NĂNG (POST /api/v1/ai/analyze-gap)
// ============================================================================

export async function analyzeEmployeeCareerGap(tenantId: number, input: AnalyzeGapRequestInput) {
  const gapReport = await calculateCareerGap(tenantId, input.employeeId, {
    targetRoleId: input.targetRoleId,
  });

  const systemPrompt =
    'Bạn là Chuyên gia Tư vấn Khung năng lực SFIA 9. Hãy phân tích JSON Career Gap từ SQL Server và trả về đúng cấu trúc JSON tiếng Việt theo schema yêu cầu.';
  const userPrompt = JSON.stringify({
    task: 'Phân tích lỗ hổng kỹ năng SFIA 9 và đề xuất minh chứng thực chiến',
    sqlGapReport: gapReport,
    requiredJsonKeys: [
      'overallSummary',
      'readinessVerdict (READY | NEARLY_READY | NEEDS_UPSKILLING)',
      'strengths[]',
      'criticalGaps[{ skillCode, skillName, currentLevel, targetLevel, impactAnalysis, evidenceAdvice }]',
      'recommendedFocus[]',
    ],
  });

  let aiMode: AiExecutionMode = 'LLM';
  let analysis = await callLlmStructuredJson<AiGapAnalysisOutput>(
    systemPrompt,
    userPrompt,
    aiGapAnalysisOutputSchema
  );

  if (!analysis) {
    aiMode = 'HYBRID_DETERMINISTIC_FALLBACK';
    analysis = buildDeterministicGapAnalysis(gapReport);
  }

  return {
    aiMode,
    sqlGapReport: gapReport,
    aiAnalysis: analysis,
  };
}

export function buildDeterministicGapAnalysis(
  gapReport: Awaited<ReturnType<typeof calculateCareerGap>>
): AiGapAnalysisOutput {
  const { employee, targetRole, summary, gaps } = gapReport;

  const readinessVerdict: AiGapAnalysisOutput['readinessVerdict'] =
    summary.readinessPercent >= 90
      ? 'READY'
      : summary.readinessPercent >= 60
      ? 'NEARLY_READY'
      : 'NEEDS_UPSKILLING';

  const strengths = gaps
    .filter((g) => g.isMet)
    .map(
      (g) =>
        `Đạt chuẩn ${g.skillCode} (${g.skillName}) ở bậc ${g.verifiedLevel}/${g.targetLevel} đã được xác thực.`
    );

  if (strengths.length === 0) {
    strengths.push('Hồ sơ đã sẵn sàng bước vào lộ trình nâng bậc chuẩn hóa theo khung SFIA 9.');
  }

  const missingGaps = gaps.filter((g) => !g.isMet);
  const criticalGaps = missingGaps.map((g) => ({
    skillCode: g.skillCode,
    skillName: g.skillName,
    currentLevel: g.verifiedLevel,
    targetLevel: g.targetLevel,
    impactAnalysis:
      g.selfLevel >= g.targetLevel && g.verifiedLevel < g.targetLevel
        ? `Nhân sự đã tự đánh giá bậc ${g.selfLevel} nhưng chưa được Manager duyệt VERIFIED cho vị trí ${targetRole.title}.`
        : `Đang thiếu ${g.gap} bậc SFIA (${g.verifiedLevel} → ${g.targetLevel}), ảnh hưởng trực tiếp tới tiêu chí ${
            g.isMandatory ? 'bắt buộc' : 'khuyến nghị'
          } của ${targetRole.title}.`,
    evidenceAdvice:
      g.selfLevel >= g.targetLevel && g.verifiedLevel < g.targetLevel
        ? 'Bổ sung link Pull Request / tài liệu thiết kế cụ thể và đề nghị Manager review xác thực.'
        : `Thực hiện tối thiểu 1 hạng mục thực chiến ở cấp độ SFIA Level ${g.targetLevel} (PR kiến trúc, ADR hoặc báo cáo tối ưu) làm bằng chứng kỳ sau.`,
  }));

  const recommendedFocus =
    missingGaps.length > 0
      ? missingGaps.map(
          (g) =>
            `Ưu tiên bù đắp ${g.skillCode} lên bậc ${g.targetLevel}${
              g.suggestedCourses.length > 0
                ? ` kết hợp khóa học "${g.suggestedCourses[0].title}"`
                : ''
            }.`
        )
      : [`Duy trì hiệu suất hiện tại và chuẩn bị hồ sơ thăng tiến lên ${targetRole.title}.`];

  const rawOutput: AiGapAnalysisOutput = {
    overallSummary: `Nhân sự ${employee.fullName} hiện đạt ${summary.readinessPercent}% (${summary.metSkills}/${summary.totalRequiredSkills} kỹ năng) so với chuẩn chức danh ${targetRole.title}.`,
    readinessVerdict,
    strengths,
    criticalGaps,
    recommendedFocus,
  };

  // Bắt buộc đi qua lớp kiểm tra Zod
  return aiGapAnalysisOutputSchema.parse(rawOutput);
}

// ============================================================================
// LUỒNG AI 2: SINH LỘ TRÌNH HỌC TẬP & LƯU DB (POST /api/v1/ai/generate-roadmap)
// ============================================================================

export async function generateAndSaveLearningRoadmap(
  tenantId: number,
  input: GenerateRoadmapRequestInput
) {
  const gapReport = await calculateCareerGap(tenantId, input.employeeId, {
    targetRoleId: input.targetRoleId,
  });

  const internalCourses = await TrainingCourse.findAll({
    where: withTenant(tenantId),
    include: [{ model: CourseSkill, as: 'courseSkills' }],
  });

  const durationDays = (input.durationWeeks ?? 8) * 7;

  const systemPrompt =
    'Bạn là AI Copilot thiết kế Lộ trình học tập (LearningPlan) theo khung SFIA 9. Chỉ sử dụng skillId và courseId có thật trong dữ liệu SQL cung cấp. Trả về JSON khớp schema.';
  const userPrompt = JSON.stringify({
    requestedTitle: input.planTitle,
    durationDays,
    gapReport,
    availableCourses: internalCourses,
    requiredJsonKeys: [
      'planTitle',
      'analysisSummary',
      'items[{ skillId, courseId, actionTitle, actionDescription, targetLevel, dueInDays }]',
    ],
  });

  let aiMode: AiExecutionMode = 'LLM';
  let roadmap = await callLlmStructuredJson<AiRoadmapOutput>(
    systemPrompt,
    userPrompt,
    aiRoadmapOutputSchema
  );

  // Kiểm tra khóa ngoại từ kết quả LLM để chống ảo giác ID (Hallucination Guard)
  const validCourseIds = new Set(internalCourses.map((c) => c.id));
  const validSkillIds = new Set(gapReport.gaps.map((g) => g.skillId));

  if (roadmap) {
    roadmap = {
      ...roadmap,
      planTitle: input.planTitle ?? roadmap.planTitle,
      items: roadmap.items.map((item) => ({
        ...item,
        skillId: item.skillId && validSkillIds.has(item.skillId) ? item.skillId : null,
        courseId: item.courseId && validCourseIds.has(item.courseId) ? item.courseId : null,
      })),
    };
  } else {
    aiMode = 'HYBRID_DETERMINISTIC_FALLBACK';
    roadmap = buildDeterministicRoadmap(gapReport, durationDays, input.planTitle);
  }

  // Lưu ngược LearningPlan + LearningPlanItems vào SQL Server trong 1 ACID Transaction
  const savedPlan = await sequelize.transaction(async (transaction) => {
    const plan = await LearningPlan.create(
      withTenantPayload(tenantId, {
        employee_id: gapReport.employee.id,
        target_role_id: gapReport.targetRole.id,
        title: roadmap!.planTitle,
        generated_by_ai: true,
        ai_analysis_summary: roadmap!.analysisSummary,
        status: 'ACTIVE' as const,
      }),
      { transaction }
    );

    const now = Date.now();
    await LearningPlanItem.bulkCreate(
      roadmap!.items.map((item) => {
        const dueDate = new Date(now + item.dueInDays * 86400000).toISOString().slice(0, 10);
        return withTenantPayload(tenantId, {
          learning_plan_id: plan.id,
          skill_id: item.skillId,
          course_id: item.courseId,
          action_title: item.actionTitle,
          action_description: item.actionDescription,
          target_level: item.targetLevel,
          status: 'PENDING' as const,
          due_date: dueDate,
        });
      }),
      { transaction }
    );

    return plan;
  });

  const fullPlan = await LearningPlan.findOne({
    where: withTenant(tenantId, { id: savedPlan.id }),
    include: [
      { model: Employee, as: 'employee', attributes: ['id', 'employee_code', 'full_name'] },
      { model: JobRole, as: 'targetRole', attributes: ['id', 'title', 'level_name'] },
      {
        model: LearningPlanItem,
        as: 'items',
        include: [
          { model: Skill, as: 'skill', attributes: ['id', 'code', 'name'] },
          { model: TrainingCourse, as: 'course', attributes: ['id', 'title', 'course_url'] },
        ],
      },
    ],
  });

  return {
    aiMode,
    learningPlan: fullPlan,
  };
}

function buildDeterministicRoadmap(
  gapReport: Awaited<ReturnType<typeof calculateCareerGap>>,
  durationDays: number,
  customTitle?: string
): AiRoadmapOutput {
  const missingGaps = gapReport.gaps.filter((g) => !g.isMet);
  const items: AiRoadmapOutput['items'] = [];

  if (missingGaps.length === 0) {
    items.push({
      skillId: gapReport.gaps[0]?.skillId ?? null,
      courseId: null,
      actionTitle: `Chuẩn bị hồ sơ bảo vệ thăng tiến lên ${gapReport.targetRole.title}`,
      actionDescription:
        'Tổng hợp các bằng chứng dự án đã hoàn thành, viết tài liệu tổng kết kiến trúc và đăng ký hội đồng đánh giá.',
      targetLevel: gapReport.gaps[0]?.targetLevel ?? 4,
      dueInDays: Math.min(30, durationDays),
    });
  } else {
    missingGaps.forEach((gapItem, index) => {
      const matchedCourse = gapItem.suggestedCourses[0];
      const stepDueDays = Math.min(
        durationDays,
        Math.max(14, Math.round(((index + 1) / missingGaps.length) * durationDays))
      );

      if (matchedCourse) {
        items.push({
          skillId: gapItem.skillId,
          courseId: matchedCourse.id,
          actionTitle: `[Đào tạo] Hoàn thành khóa "${matchedCourse.title}" (${gapItem.skillCode} → Bậc ${gapItem.targetLevel})`,
          actionDescription: `Học và hoàn thành bài tập khóa học nội bộ để bù đắp khoảng cách ${gapItem.verifiedLevel} → ${gapItem.targetLevel} cho kỹ năng ${gapItem.skillName}.`,
          targetLevel: gapItem.targetLevel,
          dueInDays: Math.max(7, stepDueDays - 7),
        });
      }

      items.push({
        skillId: gapItem.skillId,
        courseId: null,
        actionTitle: `[Thực chiến tạo bằng chứng] Triển khai hạng mục ${gapItem.skillCode} đạt chuẩn SFIA Bậc ${gapItem.targetLevel}`,
        actionDescription: `Áp dụng ${gapItem.skillName} vào dự án thực tế (Pull Request, tài liệu thiết kế hoặc báo cáo tối ưu), đính kèm link minh chứng để Manager duyệt VERIFIED.`,
        targetLevel: gapItem.targetLevel,
        dueInDays: stepDueDays,
      });
    });
  }

  const rawOutput: AiRoadmapOutput = {
    planTitle:
      customTitle ??
      `Lộ trình nâng cấp năng lực lên ${gapReport.targetRole.title} — ${gapReport.employee.fullName}`,
    analysisSummary: `Lộ trình cá nhân hóa trong ${Math.round(
      durationDays / 7
    )} tuần tập trung đóng ${missingGaps.length} lỗ hổng kỹ năng SFIA 9 (mức độ sẵn sàng hiện tại: ${
      gapReport.summary.readinessPercent
    }%).`,
    items,
  };

  return aiRoadmapOutputSchema.parse(rawOutput);
}

export async function listLearningPlans(tenantId: number, employeeId?: number) {
  const where: Record<string, unknown> = {};
  if (employeeId) where.employee_id = employeeId;

  return LearningPlan.findAll({
    where: withTenant(tenantId, where),
    include: [
      { model: Employee, as: 'employee', attributes: ['id', 'employee_code', 'full_name'] },
      { model: JobRole, as: 'targetRole', attributes: ['id', 'title', 'level_name'] },
      {
        model: LearningPlanItem,
        as: 'items',
        include: [
          { model: Skill, as: 'skill', attributes: ['id', 'code', 'name'] },
          { model: TrainingCourse, as: 'course', attributes: ['id', 'title', 'course_url'] },
        ],
      },
    ],
    order: [['id', 'DESC']],
  });
}

export async function updateLearningPlanItemStatus(
  tenantId: number,
  itemId: number,
  status: LearningPlanItemStatus
) {
  const item = await LearningPlanItem.findOne({
    where: withTenant(tenantId, { id: itemId }),
  });

  if (!item) {
    throw new AppError('Không tìm thấy đầu việc học tập', 404, 'LEARNING_PLAN_ITEM_NOT_FOUND');
  }

  await item.update({ status });
  return item;
}

// ============================================================================
// LUỒNG AI 3: BÓC TÁCH PROJECT BRIEF & GỢI Ý ĐỘI HÌNH (POST /api/v1/ai/recommend-team)
// ============================================================================

const SFIA_KEYWORD_RULES: Array<{
  code: string;
  defaultLevel: number;
  keywords: RegExp;
  reason: string;
}> = [
  {
    code: 'PROG',
    defaultLevel: 3,
    keywords: /\b(backend|api|node\.?js|typescript|java|python|code|lập trình|phát triển|microservice|saas)\b/i,
    reason: 'Dự án yêu cầu phát triển phần mềm / dịch vụ Backend API',
  },
  {
    code: 'SWDN',
    defaultLevel: 4,
    keywords: /\b(thiết kế|design|clean architecture|modular|layered|refactor|kiến trúc module|rest)\b/i,
    reason: 'Cần năng lực thiết kế cấu trúc module phần mềm & API bền vững',
  },
  {
    code: 'DBDS',
    defaultLevel: 3,
    keywords: /\b(sql|mssql|postgres|database|csdl|schema|index|dữ liệu quan hệ|multi-tenant|transaction)\b/i,
    reason: 'Dự án có yêu cầu thiết kế & tối ưu cơ sở dữ liệu quan hệ',
  },
  {
    code: 'SCTY',
    defaultLevel: 4,
    keywords: /\b(security|bảo mật|owasp|fintech|ngân hàng|thanh toán|jwt|rbac|mã hóa|pci|an toàn)\b/i,
    reason: 'Yêu cầu kiểm soát bảo mật ứng dụng và phân quyền chặt chẽ',
  },
  {
    code: 'ARCH',
    defaultLevel: 4,
    keywords: /\b(architect|kiến trúc giải pháp|high availability|tổng thể|enterprise|quy mô lớn|distributed)\b/i,
    reason: 'Đòi hỏi định hình kiến trúc giải pháp tổng thể',
  },
  {
    code: 'MLNG',
    defaultLevel: 3,
    keywords: /\b(ai|llm|machine learning|học máy|gpt|gemini|copilot|nlp|rag)\b/i,
    reason: 'Dự án tích hợp trí tuệ nhân tạo / mô hình ngôn ngữ lớn',
  },
  {
    code: 'DENG',
    defaultLevel: 3,
    keywords: /\b(etl|pipeline|data engineering|big data|kafka|warehouse)\b/i,
    reason: 'Cần xây dựng luồng xử lý và tích hợp dữ liệu',
  },
  {
    code: 'TEST',
    defaultLevel: 3,
    keywords: /\b(qa|qc|test|kiểm thử|automation|e2e|unit test)\b/i,
    reason: 'Đảm bảo chất lượng và kiểm thử tự động cho sản phẩm',
  },
  {
    code: 'SINT',
    defaultLevel: 3,
    keywords: /\b(ci\/cd|devops|docker|tích hợp|integration|build|deploy)\b/i,
    reason: 'Tích hợp hệ thống và tự động hóa quy trình build/deploy',
  },
  {
    code: 'HCEV',
    defaultLevel: 3,
    keywords: /\b(ux|ui|giao diện|frontend|trải nghiệm người dùng|dashboard)\b/i,
    reason: 'Thiết kế trải nghiệm và giao diện người dùng',
  },
];

export function extractSfiaCodesFromBriefFallback(projectBrief: string): AiExtractedBriefSkills {
  const isSeniorHeavy = /\b(senior|lead|chủ trì|cao cấp|phức tạp|enterprise|fintech)\b/i.test(
    projectBrief
  );

  const matched = SFIA_KEYWORD_RULES.filter((rule) => rule.keywords.test(projectBrief)).map(
    (rule) => ({
      skillCode: rule.code,
      minLevel: Math.min(6, isSeniorHeavy ? Math.max(rule.defaultLevel, 4) : rule.defaultLevel),
      reason: rule.reason,
    })
  );

  if (matched.length === 0) {
    matched.push(
      {
        skillCode: 'PROG',
        minLevel: 3,
        reason: 'Kỹ năng phát triển phần mềm cốt lõi cho dự án CNTT',
      },
      {
        skillCode: 'DBDS',
        minLevel: 3,
        reason: 'Kỹ năng thiết kế và truy vấn cơ sở dữ liệu nền tảng',
      }
    );
  }

  return aiExtractedBriefSkillsSchema.parse({
    requirements: matched.slice(0, 5),
  });
}

export async function recommendProjectTeam(tenantId: number, input: RecommendTeamRequestInput) {
  const availableSkills = await Skill.findAll({
    where: {
      [Op.or]: [{ organization_id: null }, { organization_id: tenantId }],
    },
    attributes: ['id', 'code', 'name', 'min_level', 'max_level'],
  });

  const skillByCode = new Map(availableSkills.map((s) => [s.code.toUpperCase(), s]));

  // Bước 1: AI bóc tách Project Brief thành bộ điều kiện kỹ năng SFIA
  const extractSystemPrompt =
    'Bạn là Kiến trúc sư trưởng am hiểu chuẩn SFIA 9. Hãy đọc Project Brief và chọn ra 2-5 mã kỹ năng SFIA phù hợp nhất từ danh mục được cung cấp kèm bậc tối thiểu (minLevel).';
  const extractUserPrompt = JSON.stringify({
    projectBrief: input.projectBrief,
    availableSkills: availableSkills.map((s) => ({
      code: s.code,
      name: s.name,
      minLevel: s.min_level,
      maxLevel: s.max_level,
    })),
    requiredJsonKeys: ['requirements[{ skillCode, minLevel, reason }]'],
  });

  let aiMode: AiExecutionMode = 'LLM';
  let extracted = await callLlmStructuredJson<AiExtractedBriefSkills>(
    extractSystemPrompt,
    extractUserPrompt,
    aiExtractedBriefSkillsSchema
  );

  if (!extracted) {
    aiMode = 'HYBRID_DETERMINISTIC_FALLBACK';
    extracted = extractSfiaCodesFromBriefFallback(input.projectBrief);
  }

  // Kẹp đúng vào danh mục Skill có thật và dải [min_level, max_level] của SFIA 9
  const resolvedRequirements = extracted.requirements
    .map((reqItem) => {
      const skill = skillByCode.get(reqItem.skillCode.toUpperCase());
      if (!skill) return null;
      const clampedLevel = Math.min(skill.max_level, Math.max(skill.min_level, reqItem.minLevel));
      return {
        skillId: skill.id,
        skillCode: skill.code,
        skillName: skill.name,
        minLevel: clampedLevel,
        reason: reqItem.reason,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (resolvedRequirements.length === 0 && availableSkills.length > 0) {
    const first = availableSkills[0];
    resolvedRequirements.push({
      skillId: first.id,
      skillCode: first.code,
      skillName: first.name,
      minLevel: first.min_level,
      reason: 'Kỹ năng nền tảng mặc định theo danh mục doanh nghiệp',
    });
  }

  // Bước 2: SQL Server lọc ứng viên đạt ngưỡng kỹ năng và còn đủ % availability
  const candidates = await findFlexibleCandidatesForAiTeam({
    tenantId,
    requiredSkills: resolvedRequirements.map((r) => ({ skillId: r.skillId, minLevel: r.minLevel })),
    minAvailability: input.minAvailability ?? 30,
    includeSelfRated: input.includeSelfRated ?? true,
  });

  if (candidates.length === 0) {
    return {
      aiMode,
      extractedRequirements: resolvedRequirements,
      sqlMatchedCandidates: [],
      recommendation: {
        briefSummary:
          'Không tìm thấy nhân sự nào trong doanh nghiệp thỏa mãn đồng thời ngưỡng kỹ năng và % availability yêu cầu.',
        options: [],
      },
    };
  }

  // Bước 3: AI giải trình 2-3 phương án ghép đội hình tối ưu từ tập ứng viên SQL đã lọc
  const validEmployeeIds = new Set(candidates.map((c) => c.employeeId));
  const teamSize = Math.min(input.teamSize ?? 2, candidates.length);

  let recommendation = await callLlmStructuredJson<AiTeamRecommendationOutput>(
    'Bạn là AI Staffing Director. Chỉ được chọn employeeId nằm trong danh sách ứng viên SQL cung cấp để đề xuất 2-3 phương án ghép đội hình dự án.',
    JSON.stringify({
      projectBrief: input.projectBrief,
      requestedTeamSize: teamSize,
      extractedRequirements: resolvedRequirements,
      sqlCandidates: candidates,
      requiredJsonKeys: [
        'briefSummary',
        'options[{ optionName, strategy, confidenceScore, members[{ employeeId, assignedRole, reason }], tradeOffs }]',
      ],
    }),
    aiTeamRecommendationOutputSchema
  );

  // Chống ảo giác employeeId
  if (recommendation) {
    const sanitizedOptions = recommendation.options
      .map((opt) => ({
        ...opt,
        members: opt.members.filter((m) => validEmployeeIds.has(m.employeeId)),
      }))
      .filter((opt) => opt.members.length > 0);

    if (sanitizedOptions.length > 0) {
      recommendation = { ...recommendation, options: sanitizedOptions };
    } else {
      recommendation = null;
    }
  }

  if (!recommendation) {
    aiMode = 'HYBRID_DETERMINISTIC_FALLBACK';
    recommendation = buildDeterministicTeamOptions(
      candidates,
      resolvedRequirements.length,
      teamSize
    );
  }

  return {
    aiMode,
    extractedRequirements: resolvedRequirements,
    sqlMatchedCandidates: candidates,
    recommendation,
  };
}

export function buildDeterministicTeamOptions(
  candidates: StaffingCandidateResult[],
  totalRequiredSkills: number,
  teamSize: number
): AiTeamRecommendationOutput {
  const options: AiTeamRecommendationOutput['options'] = [];

  // Phương án 1: Ưu tiên điểm khớp kỹ năng SFIA cao nhất (Quality-First)
  const byQuality = [...candidates]
    .sort((a, b) => b.matchScore - a.matchScore || b.matchedSkillsCount - a.matchedSkillsCount)
    .slice(0, teamSize);

  options.push({
    optionName: 'Phương án 1 — Ưu tiên chất lượng chuyên môn & độ phủ SFIA cao nhất',
    strategy: 'Chọn các nhân sự có bậc kỹ năng SFIA cao nhất và bao phủ nhiều yêu cầu cốt lõi nhất.',
    confidenceScore: Math.round(
      byQuality.reduce((sum, c) => sum + c.matchScore, 0) / byQuality.length
    ),
    members: byQuality.map((c, idx) => ({
      employeeId: c.employeeId,
      assignedRole: idx === 0 ? 'Tech Lead / Core Owner' : 'Core Engineer',
      reason: `${c.fullName} (${c.jobRole?.title ?? 'Engineer'}) đạt ${c.matchedSkillsCount}/${totalRequiredSkills} kỹ năng (${c.matchedSkills
        .map((s) => `${s.skillCode}:L${s.actualLevel}`)
        .join(', ')}), còn trống ${c.availabilityPercent}% quỹ thời gian.`,
    })),
    tradeOffs:
      'Chất lượng kỹ thuật tối đa, tuy nhiên một số nhân sự chủ chốt có thể có % availability thấp hơn nhóm dự phòng.',
  });

  // Phương án 2: Ưu tiên quỹ thời gian trống cao nhất (Availability-First) nếu khác Phương án 1
  const byAvailability = [...candidates]
    .sort((a, b) => b.availabilityPercent - a.availabilityPercent || b.matchScore - a.matchScore)
    .slice(0, teamSize);

  const isSameTeam =
    byQuality.length === byAvailability.length &&
    byQuality.every((m, i) => m.employeeId === byAvailability[i].employeeId);

  if (!isSameTeam) {
    options.push({
      optionName: 'Phương án 2 — Ưu tiên tốc độ huy động & quỹ thời gian trống (% Availability)',
      strategy: 'Ưu tiên nhân sự đang sẵn sàng tải dự án cao nhất để onboard ngay lập tức.',
      confidenceScore: Math.max(
        60,
        Math.round(byAvailability.reduce((sum, c) => sum + c.matchScore, 0) / byAvailability.length)
      ),
      members: byAvailability.map((c) => ({
        employeeId: c.employeeId,
        assignedRole: c.jobRole?.title ?? 'Project Engineer',
        reason: `${c.fullName} sẵn sàng ${c.availabilityPercent}% thời gian, đáp ứng ${c.matchedSkills
          .map((s) => `${s.skillCode}:L${s.actualLevel}`)
          .join(', ')}.`,
      })),
      tradeOffs:
        'Giảm thiểu rủi ro quá tải dự án, có thể cần Senior review thêm ở các hạng mục kiến trúc bậc cao.',
    });
  } else if (candidates.length > 1) {
    // Tạo thêm phương án tinh gọn 1 nhân sự chủ lực nếu teamSize > 1 hoặc bổ sung lựa chọn thay thế
    const solo = byQuality[0];
    options.push({
      optionName: 'Phương án 2 — Đội hình tinh gọn (Lean Core)',
      strategy: 'Bố trí nhân sự phù hợp nhất làm nòng cốt để tiết kiệm nguồn lực cho các dự án song song.',
      confidenceScore: solo.matchScore,
      members: [
        {
          employeeId: solo.employeeId,
          assignedRole: 'Lead Developer',
          reason: `${solo.fullName} một mình đáp ứng ${solo.matchedSkillsCount}/${totalRequiredSkills} kỹ năng yêu cầu với ${solo.availabilityPercent}% availability.`,
        },
      ],
      tradeOffs: 'Tối ưu chi phí nhân sự nhưng phụ thuộc cao vào một cá nhân chủ chốt (key-person risk).',
    });
  }

  return aiTeamRecommendationOutputSchema.parse({
    briefSummary: `Đã đối chiếu ${totalRequiredSkills} kỹ năng SFIA trích xuất từ Project Brief với ${candidates.length} ứng viên khả dụng trong SQL Server.`,
    options,
  });
}
