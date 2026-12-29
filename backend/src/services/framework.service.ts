import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { CompetencyFramework, Skill, SkillLevelDefinition } from '../models';
import { AppError } from '../utils/AppError';
import { withTenantPayload } from '../utils/tenantScope';
import { CreateFrameworkInput, CreateSkillInput } from '../validations/framework.validation';

export interface ListSkillsFilter {
  frameworkId?: number;
  category?: string;
  search?: string;
}

export async function getFrameworks(tenantId: number) {
  return CompetencyFramework.findAll({
    where: {
      [Op.or]: [{ organization_id: null }, { organization_id: tenantId }],
    },
    order: [
      ['is_system', 'DESC'],
      ['id', 'ASC'],
    ],
  });
}

export async function createCustomFramework(tenantId: number, input: CreateFrameworkInput) {
  return CompetencyFramework.create(
    withTenantPayload(tenantId, {
      code: input.code,
      name: input.name,
      version: input.version,
      framework_type: input.frameworkType,
      description: input.description ?? null,
      is_system: false,
    })
  );
}

export async function getSkills(tenantId: number, filter: ListSkillsFilter) {
  const conditions: Record<string, unknown>[] = [
    {
      [Op.or]: [{ organization_id: null }, { organization_id: tenantId }],
    },
  ];

  if (filter.frameworkId) conditions.push({ framework_id: filter.frameworkId });
  if (filter.category) conditions.push({ category: { [Op.like]: `%${filter.category}%` } });
  if (filter.search) {
    conditions.push({
      [Op.or]: [
        { code: { [Op.like]: `%${filter.search}%` } },
        { name: { [Op.like]: `%${filter.search}%` } },
      ],
    });
  }

  return Skill.findAll({
    where: { [Op.and]: conditions },
    include: [
      { model: CompetencyFramework, as: 'framework', attributes: ['id', 'code', 'name', 'is_system'] },
      {
        model: SkillLevelDefinition,
        as: 'levelDefinitions',
        separate: true,
        order: [['level', 'ASC']],
      },
    ],
    order: [
      ['framework_id', 'ASC'],
      ['code', 'ASC'],
    ],
  });
}

export async function createCustomSkill(tenantId: number, input: CreateSkillInput) {
  const framework = await CompetencyFramework.findOne({
    where: { id: input.frameworkId, organization_id: tenantId },
  });
  if (!framework) {
    throw new AppError(
      'Chỉ được thêm kỹ năng vào khung năng lực tùy biến thuộc doanh nghiệp của bạn',
      400,
      'INVALID_CUSTOM_FRAMEWORK'
    );
  }

  if (input.levelDefinitions) {
    for (const def of input.levelDefinitions) {
      if (def.level < input.minLevel || def.level > input.maxLevel) {
        throw new AppError(
          `Tiêu chí bậc ${def.level} nằm ngoài dải hợp lệ [${input.minLevel}-${input.maxLevel}]`,
          400,
          'INVALID_LEVEL_RANGE'
        );
      }
    }
  }

  return sequelize.transaction(async (transaction) => {
    const createdSkill = await Skill.create(
      withTenantPayload(tenantId, {
        framework_id: input.frameworkId,
        code: input.code,
        name: input.name,
        category: input.category,
        subcategory: input.subcategory ?? null,
        description: input.description ?? null,
        min_level: input.minLevel,
        max_level: input.maxLevel,
      }),
      { transaction }
    );

    if (input.levelDefinitions && input.levelDefinitions.length > 0) {
      await SkillLevelDefinition.bulkCreate(
        input.levelDefinitions.map((def) => ({
          skill_id: createdSkill.id,
          level: def.level,
          guiding_phrase: def.guidingPhrase,
          criteria_description: def.criteriaDescription,
        })),
        { transaction }
      );
    }

    return createdSkill;
  });
}
