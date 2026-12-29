import { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess } from '../utils/response';
import { LoginInput, RegisterOrgInput } from '../validations/auth.validation';

export async function registerOrg(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.registerOrganization(req.body as RegisterOrgInput);
    sendSuccess(res, result, 'Đăng ký doanh nghiệp & tài khoản quản trị thành công', 201);
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.loginUser(req.body as LoginInput);
    sendSuccess(res, result, 'Đăng nhập thành công');
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.getCurrentSession(req.tenantId!, req.user!.userId);
    sendSuccess(res, result, 'Lấy thông tin phiên hiện tại thành công');
  } catch (error) {
    next(error);
  }
}
