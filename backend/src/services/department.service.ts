import { Department, User } from '../models';
import { AppError } from '../utils/AppError';
import { sanitizeTenantUpdate, withTenant, withTenantPayload } from '../utils/tenantScope';
import { CreateDepartmentInput, UpdateDepartmentInput } from '../validations/department.validation';

export async function getDepartments(tenantId: number) {
  return Department.findAll({
    where: withTenant(tenantId),
    include: [{ model: User, as: 'manager', attributes: ['id', 'email', 'role'] }],
    order: [['id', 'ASC']],
  });
}

export async function getDepartmentById(tenantId: number, id: number) {
  const department = await Department.findOne({
    where: withTenant(tenantId, { id }),
    include: [{ model: User, as: 'manager', attributes: ['id', 'email', 'role'] }],
  });

  if (!department) {
    throw new AppError('Không tìm thấy phòng ban', 404, 'DEPARTMENT_NOT_FOUND');
  }

  return department;
}

export async function createDepartment(tenantId: number, input: CreateDepartmentInput) {
  const { name, description, managerUserId } = input;

  const existing = await Department.findOne({ where: withTenant(tenantId, { name }) });
  if (existing) {
    throw new AppError(`Phòng ban '${name}' đã tồn tại trong doanh nghiệp`, 409, 'DEPARTMENT_EXISTS');
  }

  if (managerUserId) {
    const manager = await User.findOne({ where: withTenant(tenantId, { id: managerUserId }) });
    if (!manager) {
      throw new AppError('Quản lý phòng ban không thuộc doanh nghiệp này', 400, 'INVALID_MANAGER');
    }
  }

  return Department.create(
    withTenantPayload(tenantId, {
      name,
      description: description ?? null,
      manager_user_id: managerUserId ?? null,
    })
  );
}

export async function updateDepartment(
  tenantId: number,
  id: number,
  input: UpdateDepartmentInput
) {
  const department = await Department.findOne({ where: withTenant(tenantId, { id }) });
  if (!department) {
    throw new AppError('Không tìm thấy phòng ban', 404, 'DEPARTMENT_NOT_FOUND');
  }

  if (input.managerUserId) {
    const manager = await User.findOne({ where: withTenant(tenantId, { id: input.managerUserId }) });
    if (!manager) {
      throw new AppError('Quản lý phòng ban không thuộc doanh nghiệp này', 400, 'INVALID_MANAGER');
    }
  }

  const updatePayload: Record<string, unknown> = {};
  if (input.name !== undefined) updatePayload.name = input.name;
  if (input.description !== undefined) updatePayload.description = input.description;
  if (input.managerUserId !== undefined) updatePayload.manager_user_id = input.managerUserId;

  await department.update(sanitizeTenantUpdate(updatePayload));
  return department;
}

export async function deleteDepartment(tenantId: number, id: number) {
  const deletedCount = await Department.destroy({
    where: withTenant(tenantId, { id }),
  });

  if (deletedCount === 0) {
    throw new AppError('Không tìm thấy phòng ban', 404, 'DEPARTMENT_NOT_FOUND');
  }

  return { id };
}
