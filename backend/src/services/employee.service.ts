import { Op } from 'sequelize';
import {
  CourseSkill,
  Department,
  Employee,
  EmployeeSkillAssessment,
  JobRole,
  RoleSkillRequirement,
  Skill,
  TrainingCourse,
  User,
} from '../models';
import { AppError } from '../utils/AppError';
import { sanitizeTenantUpdate, withTenant, withTenantPayload } from '../utils/tenantScope';
import { CreateEmployeeInput, UpdateEmployeeInput } from '../validations/employee.validation';

export interface ListEmployeesFilter {
  departmentId?: number;
  jobRoleId?: number;
  minAvailability?: number;
  search?: string;
}

export async function getEmployees(tenantId: number, filter: ListEmployeesFilter) {
  const where: Record<string, unknown> = {};

  if (filter.departmentId) where.department_id = filter.departmentId;
  if (filter.jobRoleId) where.job_role_id = filter.jobRoleId;
  if (filter.minAvailability !== undefined) {
    where.availability_percent = { [Op.gte]: filter.minAvailability };
  }
  if (filter.search) {
    where[Op.or as unknown as string] = [
      { full_name: { [Op.like]: `%${filter.search}%` } },
      { employee_code: { [Op.like]: `%${filter.search}%` } },
    ];
  }

  return Employee.findAll({
    where: withTenant(tenantId, where),
    include: [
      { model: Department, as: 'department', attributes: ['id', 'name'] },
      { model: JobRole, as: 'jobRole', attributes: ['id', 'title', 'level_name', 'next_role_id'] },
    ],
    order: [['id', 'ASC']],
  });
}

export async function getEmployeeById(tenantId: number, id: number) {
  const employee = await Employee.findOne({
    where: withTenant(tenantId, { id }),
    include: [
      { model: Department, as: 'department', attributes: ['id', 'name'] },
      {
        model: JobRole,
        as: 'jobRole',
        include: [{ model: JobRole, as: 'nextRole', attributes: ['id', 'title', 'level_name'] }],
      },
      { model: User, as: 'user', attributes: ['id', 'email', 'role'] },
    ],
  });

  if (!employee) {
    throw new AppError('Không tìm thấy nhân sự', 404, 'EMPLOYEE_NOT_FOUND');
  }

  return employee;
}

export async function createEmployee(tenantId: number, input: CreateEmployeeInput) {
  const existing = await Employee.findOne({
    where: withTenant(tenantId, { employee_code: input.employeeCode }),
  });
  if (existing) {
    throw new AppError(`Mã nhân viên '${input.employeeCode}' đã tồn tại`, 409, 'EMPLOYEE_CODE_EXISTS');
  }

  if (input.departmentId) {
    const dept = await Department.findOne({ where: withTenant(tenantId, { id: input.departmentId }) });
    if (!dept) throw new AppError('Phòng ban không thuộc doanh nghiệp này', 400, 'INVALID_DEPARTMENT');
  }

  if (input.jobRoleId) {
    const role = await JobRole.findOne({ where: withTenant(tenantId, { id: input.jobRoleId }) });
    if (!role) throw new AppError('Chức danh không thuộc doanh nghiệp này', 400, 'INVALID_JOB_ROLE');
  }

  return Employee.create(
    withTenantPayload(tenantId, {
      employee_code: input.employeeCode,
      full_name: input.fullName,
      user_id: input.userId ?? null,
      department_id: input.departmentId ?? null,
      job_role_id: input.jobRoleId ?? null,
      availability_percent: input.availabilityPercent ?? 100,
      joined_date: input.joinedDate ?? null,
    })
  );
}

export async function updateEmployee(tenantId: number, id: number, input: UpdateEmployeeInput) {
  const employee = await Employee.findOne({ where: withTenant(tenantId, { id }) });
  if (!employee) {
    throw new AppError('Không tìm thấy nhân sự', 404, 'EMPLOYEE_NOT_FOUND');
  }

  if (input.departmentId) {
    const dept = await Department.findOne({ where: withTenant(tenantId, { id: input.departmentId }) });
    if (!dept) throw new AppError('Phòng ban không thuộc doanh nghiệp này', 400, 'INVALID_DEPARTMENT');
  }

  if (input.jobRoleId) {
    const role = await JobRole.findOne({ where: withTenant(tenantId, { id: input.jobRoleId }) });
    if (!role) throw new AppError('Chức danh không thuộc doanh nghiệp này', 400, 'INVALID_JOB_ROLE');
  }

  const updatePayload: Record<string, unknown> = {};
  if (input.employeeCode !== undefined) updatePayload.employee_code = input.employeeCode;
  if (input.fullName !== undefined) updatePayload.full_name = input.fullName;
  if (input.userId !== undefined) updatePayload.user_id = input.userId;
  if (input.departmentId !== undefined) updatePayload.department_id = input.departmentId;
  if (input.jobRoleId !== undefined) updatePayload.job_role_id = input.jobRoleId;
  if (input.availabilityPercent !== undefined) updatePayload.availability_percent = input.availabilityPercent;
  if (input.joinedDate !== undefined) updatePayload.joined_date = input.joinedDate;

  await employee.update(sanitizeTenantUpdate(updatePayload));
  return employee;
}

export async function deleteEmployee(tenantId: number, id: number) {
  const deletedCount = await Employee.destroy({ where: withTenant(tenantId, { id }) });
  if (deletedCount === 0) {
    throw new AppError('Không tìm thấy nhân sự', 404, 'EMPLOYEE_NOT_FOUND');
  }
  return { id };
}

/**
 * Tự động tính toán khoảng cách năng lực (Career Gap) dựa trên dữ liệu SQL chuẩn xác.
 * Có thể tái sử dụng trực tiếp cho module AI Copilot (Tuần 3).
 */
export async function calculateCareerGap(
  tenantId: number,
  employeeId: number,
  options: { targetRoleId?: number; cycleId?: number } = {}
) {
  const employee = await Employee.findOne({
    where: withTenant(tenantId, { id: employeeId }),
    include: [{ model: JobRole, as: 'jobRole' }],
  });

  if (!employee) {
    throw new AppError('Không tìm thấy nhân sự', 404, 'EMPLOYEE_NOT_FOUND');
  }

  const resolvedTargetRoleId =
    options.targetRoleId ?? employee.jobRole?.next_role_id ?? employee.job_role_id;

  if (!resolvedTargetRoleId) {
    throw new AppError(
      'Nhân sự chưa được gắn chức danh hiện tại hoặc chức danh mục tiêu',
      400,
      'TARGET_ROLE_REQUIRED'
    );
  }

  const targetRole = await JobRole.findOne({
    where: withTenant(tenantId, { id: resolvedTargetRoleId }),
  });
  if (!targetRole) {
    throw new AppError('Không tìm thấy chức danh mục tiêu', 404, 'TARGET_ROLE_NOT_FOUND');
  }

  const requirements = await RoleSkillRequirement.findAll({
    where: withTenant(tenantId, { job_role_id: targetRole.id }),
    include: [{ model: Skill, as: 'skill' }],
  });

  const assessmentWhere: Record<string, unknown> = { employee_id: employee.id };
  if (options.cycleId) assessmentWhere.cycle_id = options.cycleId;

  const assessments = await EmployeeSkillAssessment.findAll({
    where: withTenant(tenantId, assessmentWhere),
    order: [['updated_at', 'DESC']],
  });

  const latestAssessmentBySkill = new Map<number, EmployeeSkillAssessment>();
  for (const assessment of assessments) {
    if (!latestAssessmentBySkill.has(assessment.skill_id)) {
      latestAssessmentBySkill.set(assessment.skill_id, assessment);
    }
  }

  const skillIds = requirements.map((r) => r.skill_id);
  const courseSkills = skillIds.length
    ? await CourseSkill.findAll({
        where: withTenant(tenantId, { skill_id: { [Op.in]: skillIds } }),
        include: [{ model: TrainingCourse, as: 'course' }],
      })
    : [];

  let metCount = 0;
  const gaps = requirements.map((reqItem) => {
    const assessment = latestAssessmentBySkill.get(reqItem.skill_id);
    const verifiedLevel = assessment?.status === 'VERIFIED' ? assessment.verified_level ?? 0 : 0;
    const selfLevel = assessment?.self_level ?? 0;
    const gap = Math.max(0, reqItem.target_level - verifiedLevel);

    if (gap === 0) metCount += 1;

    const suggestedCourses =
      gap > 0
        ? courseSkills
            .filter(
              (cs) =>
                cs.skill_id === reqItem.skill_id &&
                cs.to_level >= reqItem.target_level &&
                cs.course
            )
            .map((cs) => ({
              id: cs.course!.id,
              title: cs.course!.title,
              provider: cs.course!.provider,
              courseUrl: cs.course!.course_url,
              fromLevel: cs.from_level,
              toLevel: cs.to_level,
            }))
        : [];

    return {
      skillId: reqItem.skill_id,
      skillCode: reqItem.skill?.code ?? '',
      skillName: reqItem.skill?.name ?? '',
      isMandatory: reqItem.is_mandatory,
      targetLevel: reqItem.target_level,
      verifiedLevel,
      selfLevel,
      assessmentStatus: assessment?.status ?? 'NOT_ASSESSED',
      gap,
      isMet: gap === 0,
      suggestedCourses,
    };
  });

  const readinessPercent =
    requirements.length > 0 ? Math.round((metCount / requirements.length) * 100) : 100;

  return {
    employee: {
      id: employee.id,
      employeeCode: employee.employee_code,
      fullName: employee.full_name,
      availabilityPercent: employee.availability_percent,
      currentRole: employee.jobRole
        ? { id: employee.jobRole.id, title: employee.jobRole.title }
        : null,
    },
    targetRole: {
      id: targetRole.id,
      title: targetRole.title,
      levelName: targetRole.level_name,
    },
    summary: {
      totalRequiredSkills: requirements.length,
      metSkills: metCount,
      gapSkills: requirements.length - metCount,
      readinessPercent,
    },
    gaps,
  };
}
