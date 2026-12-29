import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

/**
 * TenantMiddleware: Ép buộc mọi request đã xác thực phải có ngữ cảnh organization_id hợp lệ.
 * Tuyệt đối không tin tưởng organization_id gửi từ client body/query.
 */
export function tenantMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const organizationId = req.user?.organizationId;
  if (!organizationId || !Number.isInteger(organizationId) || organizationId <= 0) {
    return next(new AppError('Không xác định được doanh nghiệp (Tenant)', 403, 'TENANT_REQUIRED'));
  }

  req.tenantId = organizationId;
  next();
}
