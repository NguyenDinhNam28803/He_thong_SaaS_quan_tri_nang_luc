import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildDeterministicGapAnalysis,
  buildDeterministicTeamOptions,
  extractSfiaCodesFromBriefFallback,
} from '../services/ai.service';
import { computeCandidateMatchScore, normalizeSkillCriteria } from '../services/staffing.service';
import { sanitizeTenantUpdate, withTenant, withTenantPayload } from '../utils/tenantScope';
import { aiRoadmapOutputSchema } from '../validations/ai.validation';
import { createCourseSchema } from '../validations/course.validation';
import { createSkillSchema } from '../validations/framework.validation';

describe('1. Multi-tenant Isolation Helpers (tenantScope)', () => {
  it('luôn ép buộc organization_id từ JWT và ghi đè mọi organization_id giả mạo trong where/payload', () => {
    const forgedWhere = { email: 'a@b.com', organization_id: 999 };
    const safeWhere = withTenant(1, forgedWhere);
    assert.equal(safeWhere.organization_id, 1);

    const forgedPayload = { name: 'Engineering', organization_id: 999 };
    const safePayload = withTenantPayload(2, forgedPayload);
    assert.equal(safePayload.organization_id, 2);
  });

  it('loại bỏ hoàn toàn organization_id khỏi dữ liệu cập nhật (sanitizeTenantUpdate)', () => {
    const updateInput = { name: 'New Dept', organization_id: 888 };
    const sanitized = sanitizeTenantUpdate(updateInput) as Record<string, unknown>;
    assert.equal(sanitized.name, 'New Dept');
    assert.equal('organization_id' in sanitized, false);
  });
});

describe('2. SFIA 9 Level Range & Course Skill Zod Constraints', () => {
  it('từ chối kỹ năng có minLevel > maxLevel', () => {
    const invalid = createSkillSchema.safeParse({
      body: {
        frameworkId: 1,
        code: 'PROG',
        name: 'Programming',
        category: 'Dev',
        minLevel: 5,
        maxLevel: 3,
      },
    });
    assert.equal(invalid.success, false);
  });

  it('từ chối khóa học có ánh xạ kỹ năng fromLevel > toLevel', () => {
    const invalidCourse = createCourseSchema.safeParse({
      body: {
        title: 'Khóa học nâng bậc',
        skills: [{ skillId: 1, fromLevel: 5, toLevel: 3 }],
      },
    });
    assert.equal(invalidCourse.success, false);
  });
});

describe('3. Staffing Relational Division Helpers & Match Scoring', () => {
  it('gộp trùng skillId bằng cách giữ minLevel cao nhất (normalizeSkillCriteria)', () => {
    const normalized = normalizeSkillCriteria([
      { skillId: 1, minLevel: 3 },
      { skillId: 2, minLevel: 4 },
      { skillId: 1, minLevel: 5 },
    ]);
    assert.equal(normalized.length, 2);
    assert.deepEqual(
      normalized.find((c) => c.skillId === 1),
      { skillId: 1, minLevel: 5 }
    );
  });

  it('tính điểm matchScore hợp lệ trong khoảng 0..100 dựa trên độ phủ kỹ năng và % availability', () => {
    const fullMatchHighAvail = computeCandidateMatchScore({
      matchedCount: 3,
      requiredCount: 3,
      surplusLevels: 2,
      availabilityPercent: 80,
    });
    const partialMatchLowAvail = computeCandidateMatchScore({
      matchedCount: 1,
      requiredCount: 3,
      surplusLevels: 0,
      availabilityPercent: 20,
    });

    assert.ok(fullMatchHighAvail > partialMatchLowAvail);
    assert.ok(fullMatchHighAvail <= 100 && fullMatchHighAvail >= 90);
  });
});

describe('4. Hybrid AI Copilot & Strict Zod Output Validation', () => {
  it('bóc tách Project Brief tiếng Việt thành các mã kỹ năng SFIA 9 hợp lệ qua Zod', () => {
    const extracted = extractSfiaCodesFromBriefFallback(
      'Cần xây dựng hệ thống Fintech Backend API bằng Node.js TypeScript, thiết kế cơ sở dữ liệu SQL Server Multi-tenant và đảm bảo bảo mật OWASP.'
    );
    const codes = extracted.requirements.map((r) => r.skillCode);
    assert.ok(codes.includes('PROG'));
    assert.ok(codes.includes('DBDS'));
    assert.ok(codes.includes('SCTY'));
  });

  it('phân tích Career Gap chuẩn hóa qua aiGapAnalysisOutputSchema', () => {
    const analysis = buildDeterministicGapAnalysis({
      employee: {
        id: 1,
        employeeCode: 'TN-001',
        fullName: 'Nguyễn Văn An',
        availabilityPercent: 80,
        currentRole: { id: 3, title: 'Middle Backend Engineer' },
      },
      targetRole: {
        id: 2,
        title: 'Senior Backend Engineer',
        levelName: 'Senior',
      },
      summary: {
        totalRequiredSkills: 2,
        metSkills: 1,
        gapSkills: 1,
        readinessPercent: 50,
      },
      gaps: [
        {
          skillId: 1,
          skillCode: 'PROG',
          skillName: 'Programming',
          isMandatory: true,
          targetLevel: 4,
          verifiedLevel: 4,
          selfLevel: 4,
          assessmentStatus: 'VERIFIED',
          gap: 0,
          isMet: true,
          suggestedCourses: [],
        },
        {
          skillId: 15,
          skillCode: 'SCTY',
          skillName: 'Information Security',
          isMandatory: true,
          targetLevel: 4,
          verifiedLevel: 0,
          selfLevel: 3,
          assessmentStatus: 'SELF_RATED',
          gap: 4,
          isMet: false,
          suggestedCourses: [
            {
              id: 3,
              title: 'OWASP Top 10 & Application Security',
              provider: 'TechNova Security',
              courseUrl: 'https://lms.technova.vn/courses/appsec-saas',
              fromLevel: 2,
              toLevel: 4,
            },
          ],
        },
      ],
    });

    assert.equal(analysis.readinessVerdict, 'NEEDS_UPSKILLING');
    assert.equal(analysis.criticalGaps.length, 1);
    assert.equal(analysis.criticalGaps[0].skillCode, 'SCTY');
  });

  it('đề xuất 2 phương án ghép đội hình khác nhau từ tập ứng viên SQL và đạt chuẩn Zod', () => {
    const recommendation = buildDeterministicTeamOptions(
      [
        {
          employeeId: 2,
          employeeCode: 'TN-002',
          fullName: 'Trần Thị Bình',
          availabilityPercent: 50,
          department: { id: 1, name: 'Backend' },
          jobRole: { id: 2, title: 'Senior Backend Engineer', levelName: 'Senior' },
          matchedSkillsCount: 3,
          totalRequiredSkills: 3,
          matchScore: 92,
          matchedSkills: [
            { skillId: 1, skillCode: 'PROG', skillName: 'Programming', requiredLevel: 4, actualLevel: 5, status: 'VERIFIED' },
          ],
        },
        {
          employeeId: 1,
          employeeCode: 'TN-001',
          fullName: 'Nguyễn Văn An',
          availabilityPercent: 90,
          department: { id: 1, name: 'Backend' },
          jobRole: { id: 3, title: 'Middle Backend Engineer', levelName: 'Middle' },
          matchedSkillsCount: 2,
          totalRequiredSkills: 3,
          matchScore: 74,
          matchedSkills: [
            { skillId: 1, skillCode: 'PROG', skillName: 'Programming', requiredLevel: 4, actualLevel: 4, status: 'VERIFIED' },
          ],
        },
      ],
      3,
      1
    );

    assert.equal(recommendation.options.length, 2);
    assert.equal(recommendation.options[0].members[0].employeeId, 2);
    assert.equal(recommendation.options[1].members[0].employeeId, 1);
  });

  it('validate cấu trúc aiRoadmapOutputSchema chặt chẽ', () => {
    const parsed = aiRoadmapOutputSchema.safeParse({
      planTitle: 'Lộ trình lên Senior Backend',
      analysisSummary: 'Tập trung bù đắp bảo mật ứng dụng và thiết kế phần mềm.',
      items: [
        {
          skillId: 15,
          courseId: 3,
          actionTitle: 'Hoàn thành khóa OWASP Top 10',
          actionDescription: 'Áp dụng checklist bảo mật vào PR thực tế.',
          targetLevel: 4,
          dueInDays: 21,
        },
      ],
    });
    assert.equal(parsed.success, true);
  });
});
