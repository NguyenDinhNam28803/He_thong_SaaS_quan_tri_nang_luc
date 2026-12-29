/**
 * Helper cô lập dữ liệu Multi-tenant cho mô hình MVC:
 * Tự động gắn điều kiện organization_id vào mọi truy vấn Sequelize
 * và chặn việc ghi đè organization_id khi cập nhật bản ghi.
 */
export function withTenant<T extends Record<string, unknown>>(
  tenantId: number,
  where: T = {} as T
): T & { organization_id: number } {
  return {
    ...where,
    organization_id: tenantId,
  };
}

export function withTenantPayload<T extends Record<string, unknown>>(
  tenantId: number,
  data: T
): T & { organization_id: number } {
  return {
    ...data,
    organization_id: tenantId,
  };
}

export function sanitizeTenantUpdate<T extends Record<string, unknown>>(
  data: T
): Omit<T, 'organization_id'> {
  const safeData = { ...data };
  delete (safeData as Record<string, unknown>).organization_id;
  return safeData;
}
