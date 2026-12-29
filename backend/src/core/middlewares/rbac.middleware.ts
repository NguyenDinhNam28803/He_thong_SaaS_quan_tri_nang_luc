import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { UserRole } from '../types/express';

export function rbacMiddleware(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Chưa xác thực người dùng', 401, 'UNAUTHORIZED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Quyền ${req.user.role} không được phép thực hiện thao tác này`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
}
