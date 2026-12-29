import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { JobRole, RoleSkillRequirement, Skill } from '../models';
import { AppError } from '../utils/AppError';
import { sanitizeTenantUpdate, withTenant, withTenantPayload } from '../utils/tenantScope';
import {
  CreateJobRoleInput,
  SetJobRoleRequirementsInput,
  UpdateJobRoleInput,
} from '../validations/jobRole.validation';

export async function getJobRoles(tenantId: number) {
  return JobRole.findAll({
    where: withTenant(tenantId),
    include: [
      { model: JobRole, as: 'nextRole', attributes: ['id', 'title', 'level_name'] },
      {
        model: RoleSkillRequirement,
        as: 'requirements',
        include: [{ model: Skill, as: 'skill', attributes: ['id', 'code', 'name', 'min_level', 'max_level'] }],
      },
    ],
    order: [['id', 'ASC']],
  });
}

export async function getJobRoleById(tenantId: number, id: number) {
  const role = await JobRole.findOne({
    where: withTenant(tenantId, { id }),
    include: [
      { model: JobRole, as: 'nextRole', attributes: ['id', 'title', 'level_name'] },
      {
        model: RoleSkillRequirement,
        as: 'requirements',
        include: [{ model: Skill, as: 'skill', attributes: ['id', 'code', 'name', 'min_level', 'max_level'] }],
      },
    ],
  });

  if (!role) {
    throw new AppError('Không tìm thấy chức danh', 404, 'JOB_ROLE_NOT_FOUND');
  }

  return role;
}

export async function createJobRole(tenantId: number, input: CreateJobRoleInput) {
  const existing = await JobRole.findOne({ where: withTenant(tenantId, { title: input.title }) });
  if (existing) {
    throw new AppError(`Chức danh '${input.title}' đã tồn tại`, 409, 'JOB_ROLE_EXISTS');
  }

  if (input.nextRoleId) {
    const nextRole = await JobRole.findOne({ where: withTenant(tenantId, { id: input.nextRoleId }) });
    if (!nextRole) {
      throw new AppError('Chức danh kế tiếp (nextRoleId) không thuộc doanh nghiệp này', 400, 'INVALID_NEXT_ROLE');
    }
  }

  return JobRole.create(
    withTenantPayload(tenantId, {
      title: input.title,
      level_name: input.levelName ?? null,
      description: input.description ?? null,
      next_role_id: input.nextRoleId ?? null,
    })
  );
}

export async function updateJobRole(tenantId: number, id: number, input: UpdateJobRoleInput) {
  const role = await JobRole.findOne({ where: withTenant(tenantId, { id }) });
  if (!role) {
    throw new AppError('Không tìm thấy chức danh', 404, 'JOB_ROLE_NOT_FOUND');
  }

  if (input.nextRoleId === id) {
    throw new AppError('nextRoleId không thể trỏ vào chính chức danh hiện tại', 400, 'SELF_LOOP_ROLE');
  }

  if (input.nextRoleId) {
    const nextRole = await JobRole.findOne({ where: withTenant(tenantId, { id: input.nextRoleId }) });
    if (!nextRole) {
      throw new AppError('Chức danh kế tiếp không thuộc doanh nghiệp này', 400, 'INVALID_NEXT_ROLE');
    }
  }

  const updatePayload: Record<string, unknown> = {};
  if (input.title !== undefined) updatePayload.title = input.title;
  if (input.levelName !== undefined) updatePayload.level_name = input.levelName;
  if (input.description !== undefined) updatePayload.description = input.description;
  if (input.nextRoleId !== undefined) updatePayload.next_role_id = input.nextRoleId;

  await role.update(sanitizeTenantUpdate(updatePayload));
  return role;
}

export async function deleteJobRole(tenantId: number, id: number) {
  const deletedCount = await JobRole.destroy({ where: withTenant(tenantId, { id }) });
  if (deletedCount === 0) {
    throw new AppError('Không tìm thấy chức danh', 404, 'JOB_ROLE_NOT_FOUND');
  }
  return { id };
}

export async function setJobRoleRequirements(
  tenantId: number,
  jobRoleId: number,
  input: SetJobRoleRequirementsInput
) {
  const role = await JobRole.findOne({ where: withTenant(tenantId, { id: jobRoleId }) });
  if (!role) {
    throw new AppError('Không tìm thấy chức danh', 404, 'JOB_ROLE_NOT_FOUND');
  }

  const skillIds = [...new Set(input.requirements.map((r) => r.skillId))];
  const skills = await Skill.findAll({
    where: {
      id: { [Op.in]: skillIds },
      [Op.or]: [{ organization_id: null }, { organization_id: tenantId }],
    },
  });

  const skillMap = new Map(skills.map((s) => [s.id, s]));

  for (const item of input.requirements) {
    const skill = skillMap.get(item.skillId);
    if (!skill) {
      throw new AppError(`Kỹ năng ID=${item.skillId} không tồn tại hoặc không thuộc Tenant`, 400, 'INVALID_SKILL');
    }
    if (item.targetLevel < skill.min_level || item.targetLevel > skill.max_level) {
      throw new AppError(
        `Kỹ năng ${skill.code} (${skill.name}) chỉ hỗ trợ bậc từ ${skill.min_level} đến ${skill.max_level}`,
        400,
        'SFIA_LEVEL_OUT_OF_RANGE'
      );
    }
  }

  return sequelize.transaction(async (transaction) => {
    await RoleSkillRequirement.destroy({
      where: withTenant(tenantId, { job_role_id: jobRoleId }),
      transaction,
    });

    return RoleSkillRequirement.bulkCreate(
      input.requirements.map((item) =>
        withTenantPayload(tenantId, {
          job_role_id: jobRoleId,
          skill_id: item.skillId,
          target_level: item.targetLevel,
          is_mandatory: item.isMandatory,
        })
      ),
      { transaction }
    );
  });
}
