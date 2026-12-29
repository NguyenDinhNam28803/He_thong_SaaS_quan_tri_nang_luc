import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { CourseSkill, Skill, TrainingCourse } from '../models';
import { AppError } from '../utils/AppError';
import { sanitizeTenantUpdate, withTenant, withTenantPayload } from '../utils/tenantScope';
import { CreateCourseInput, UpdateCourseInput } from '../validations/course.validation';

export async function getCourses(tenantId: number) {
  return TrainingCourse.findAll({
    where: withTenant(tenantId),
    include: [
      {
        model: CourseSkill,
        as: 'courseSkills',
        include: [{ model: Skill, as: 'skill', attributes: ['id', 'code', 'name'] }],
      },
    ],
    order: [['id', 'ASC']],
  });
}

export async function getCourseById(tenantId: number, id: number) {
  const course = await TrainingCourse.findOne({
    where: withTenant(tenantId, { id }),
    include: [
      {
        model: CourseSkill,
        as: 'courseSkills',
        include: [{ model: Skill, as: 'skill', attributes: ['id', 'code', 'name'] }],
      },
    ],
  });

  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404, 'COURSE_NOT_FOUND');
  }

  return course;
}

export async function createCourse(tenantId: number, input: CreateCourseInput) {
  if (input.skills && input.skills.length > 0) {
    const skillIds = [...new Set(input.skills.map((s) => s.skillId))];
    const validSkills = await Skill.findAll({
      where: {
        id: { [Op.in]: skillIds },
        [Op.or]: [{ organization_id: null }, { organization_id: tenantId }],
      },
    });
    if (validSkills.length !== skillIds.length) {
      throw new AppError('Một hoặc nhiều skillId không tồn tại trong hệ thống/Tenant', 400, 'INVALID_SKILL');
    }
  }

  return sequelize.transaction(async (transaction) => {
    const created = await TrainingCourse.create(
      withTenantPayload(tenantId, {
        title: input.title,
        provider: input.provider ?? null,
        course_url: input.courseUrl ?? null,
        duration_hours: input.durationHours ?? null,
        description: input.description ?? null,
      }),
      { transaction }
    );

    if (input.skills && input.skills.length > 0) {
      await CourseSkill.bulkCreate(
        input.skills.map((item) =>
          withTenantPayload(tenantId, {
            course_id: created.id,
            skill_id: item.skillId,
            from_level: item.fromLevel,
            to_level: item.toLevel,
          })
        ),
        { transaction }
      );
    }

    return created;
  });
}

export async function updateCourse(tenantId: number, id: number, input: UpdateCourseInput) {
  const course = await TrainingCourse.findOne({ where: withTenant(tenantId, { id }) });
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404, 'COURSE_NOT_FOUND');
  }

  await sequelize.transaction(async (transaction) => {
    const updatePayload: Record<string, unknown> = {};
    if (input.title !== undefined) updatePayload.title = input.title;
    if (input.provider !== undefined) updatePayload.provider = input.provider;
    if (input.courseUrl !== undefined) updatePayload.course_url = input.courseUrl;
    if (input.durationHours !== undefined) updatePayload.duration_hours = input.durationHours;
    if (input.description !== undefined) updatePayload.description = input.description;

    await course.update(sanitizeTenantUpdate(updatePayload), { transaction });

    if (input.skills) {
      await CourseSkill.destroy({
        where: withTenant(tenantId, { course_id: id }),
        transaction,
      });

      if (input.skills.length > 0) {
        await CourseSkill.bulkCreate(
          input.skills.map((item) =>
            withTenantPayload(tenantId, {
              course_id: id,
              skill_id: item.skillId,
              from_level: item.fromLevel,
              to_level: item.toLevel,
            })
          ),
          { transaction }
        );
      }
    }
  });

  return course;
}

export async function deleteCourse(tenantId: number, id: number) {
  const course = await TrainingCourse.findOne({ where: withTenant(tenantId, { id }) });
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404, 'COURSE_NOT_FOUND');
  }

  await sequelize.transaction(async (transaction) => {
    await CourseSkill.destroy({
      where: withTenant(tenantId, { course_id: id }),
      transaction,
    });
    await course.destroy({ transaction });
  });

  return { id };
}
