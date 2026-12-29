import { Op } from 'sequelize';
import { AssessmentCycle, Employee, EmployeeSkillAssessment, Skill, User } from '../models';
import { AuthUserPayload } from '../types/express';
import { AppError } from '../utils/AppError';
import { withTenant, withTenantPayload } from '../utils/tenantScope';
import {
  CreateCycleInput,
  SelfRateInput,
  VerifyAssessmentInput,
} from '../validations/assessment.validation';

export interface ListAssessmentsFilter {
  employeeId?: number;
  cycleId?: number;
  skillId?: number;
  status?: string;
}

export async function getAssessmentCycles(tenantId: number) {
  return AssessmentCycle.findAll({
    where: withTenant(tenantId),
    order: [['start_date', 'DESC']],
  });
}

export async function createAssessmentCycle(tenantId: number, input: CreateCycleInput) {
  return AssessmentCycle.create(
    withTenantPayload(tenantId, {
      name: input.name,
      start_date: input.startDate,
      end_date: input.endDate,
      status: input.status,
    })
  );
}

export async function getAssessments(tenantId: number, filter: ListAssessmentsFilter) {
  const where: Record<string, unknown> = {};

  if (filter.employeeId) where.employee_id = filter.employeeId;
  if (filter.cycleId) where.cycle_id = filter.cycleId;
  if (filter.skillId) where.skill_id = filter.skillId;
  if (filter.status) where.status = filter.status;

  return EmployeeSkillAssessment.findAll({
    where: withTenant(tenantId, where),
    include: [
      { model: Employee, as: 'employee', attributes: ['id', 'employee_code', 'full_name'] },
      { model: Skill, as: 'skill', attributes: ['id', 'code', 'name', 'min_level', 'max_level'] },
      { model: AssessmentCycle, as: 'cycle', attributes: ['id', 'name', 'status'] },
      { model: User, as: 'verifiedBy', attributes: ['id', 'email', 'role'] },
    ],
    order: [['updated_at', 'DESC']],
  });
}

export async function submitSelfRate(
  tenantId: number,
  actor: AuthUserPayload,
  input: SelfRateInput
): Promise<{ assessment: EmployeeSkillAssessment; created: boolean }> {
  let employee: Employee | null = null;

  if (actor.role === 'EMPLOYEE') {
    employee = await Employee.findOne({
      where: withTenant(tenantId, { user_id: actor.userId }),
    });
    if (!employee) {
      throw new AppError('Tài khoản hiện tại chưa được gắn hồ sơ nhân sự', 400, 'EMPLOYEE_PROFILE_MISSING');
    }
    if (input.employeeId && input.employeeId !== employee.id) {
      throw new AppError('Nhân viên chỉ được tự đánh giá cho hồ sơ của chính mình', 403, 'FORBIDDEN');
    }
  } else {
    if (!input.employeeId) {
      throw new AppError('Vui lòng cung cấp employeeId', 400, 'EMPLOYEE_ID_REQUIRED');
    }
    employee = await Employee.findOne({
      where: withTenant(tenantId, { id: input.employeeId }),
    });
    if (!employee) {
      throw new AppError('Không tìm thấy nhân sự trong doanh nghiệp', 404, 'EMPLOYEE_NOT_FOUND');
    }
  }

  const skill = await Skill.findOne({
    where: {
      id: input.skillId,
      [Op.or]: [{ organization_id: null }, { organization_id: tenantId }],
    },
  });
  if (!skill) {
    throw new AppError('Không tìm thấy kỹ năng', 404, 'SKILL_NOT_FOUND');
  }
  if (input.selfLevel < skill.min_level || input.selfLevel > skill.max_level) {
    throw new AppError(
      `Kỹ năng ${skill.code} chỉ chấp nhận bậc từ ${skill.min_level} đến ${skill.max_level}`,
      400,
      'SFIA_LEVEL_OUT_OF_RANGE'
    );
  }

  const cycle = input.cycleId
    ? await AssessmentCycle.findOne({ where: withTenant(tenantId, { id: input.cycleId }) })
    : await AssessmentCycle.findOne({
        where: withTenant(tenantId, { status: 'ACTIVE' }),
        order: [['start_date', 'DESC']],
      });

  if (!cycle) {
    throw new AppError('Không tìm thấy chu kỳ đánh giá đang hoạt động', 400, 'ACTIVE_CYCLE_NOT_FOUND');
  }
  if (cycle.status === 'CLOSED') {
    throw new AppError('Chu kỳ đánh giá này đã đóng', 400, 'CYCLE_CLOSED');
  }

  const existing = await EmployeeSkillAssessment.findOne({
    where: withTenant(tenantId, {
      employee_id: employee.id,
      skill_id: skill.id,
      cycle_id: cycle.id,
    }),
  });

  if (existing) {
    await existing.update({
      self_level: input.selfLevel,
      evidence_url: input.evidenceUrl ?? existing.evidence_url,
      evidence_note: input.evidenceNote ?? existing.evidence_note,
      status: 'SELF_RATED',
      verified_level: null,
      verified_by_user_id: null,
      verified_at: null,
    });
    return { assessment: existing, created: false };
  }

  const created = await EmployeeSkillAssessment.create(
    withTenantPayload(tenantId, {
      employee_id: employee.id,
      skill_id: skill.id,
      cycle_id: cycle.id,
      self_level: input.selfLevel,
      evidence_url: input.evidenceUrl ?? null,
      evidence_note: input.evidenceNote ?? null,
      status: 'SELF_RATED' as const,
    })
  );

  return { assessment: created, created: true };
}

export async function verifySkillAssessment(
  tenantId: number,
  verifierUserId: number,
  assessmentId: number,
  input: VerifyAssessmentInput
) {
  const assessment = await EmployeeSkillAssessment.findOne({
    where: withTenant(tenantId, { id: assessmentId }),
    include: [{ model: Skill, as: 'skill' }],
  });

  if (!assessment) {
    throw new AppError('Không tìm thấy bản ghi đánh giá', 404, 'ASSESSMENT_NOT_FOUND');
  }

  const resolvedVerifiedLevel =
    input.status === 'VERIFIED' ? (input.verifiedLevel ?? assessment.self_level) : null;

  if (input.status === 'VERIFIED' && assessment.skill && resolvedVerifiedLevel !== null) {
    if (
      resolvedVerifiedLevel < assessment.skill.min_level ||
      resolvedVerifiedLevel > assessment.skill.max_level
    ) {
      throw new AppError(
        `Bậc duyệt cho kỹ năng ${assessment.skill.code} phải nằm trong khoảng ${assessment.skill.min_level}–${assessment.skill.max_level}`,
        400,
        'SFIA_LEVEL_OUT_OF_RANGE'
      );
    }
  }

  await assessment.update({
    status: input.status,
    verified_level: resolvedVerifiedLevel,
    evidence_note: input.evidenceNote !== undefined ? input.evidenceNote : assessment.evidence_note,
    verified_by_user_id: verifierUserId,
    verified_at: new Date(),
  });

  return assessment;
}
