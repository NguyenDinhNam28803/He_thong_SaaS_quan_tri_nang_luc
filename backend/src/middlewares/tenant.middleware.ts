import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

/**
 * TenantMiddleware: Ép buộc mọi request đã xác thực phải có organization_id hợp lệ từ JWT.
 * Tuyệt đối không tin organization_id gửi lên từ client body/query.
 */
export function tenantMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const organizationId = req.user?.organizationId;
  if (!organizationId || !Number.isInteger(organizationId) || organizationId <= 0) {
    return next(new AppError('Không xác định được doanh nghiệp (Tenant)', 403, 'TENANT_REQUIRED'));
  }

  req.tenantId = organizationId;
  next();
}
