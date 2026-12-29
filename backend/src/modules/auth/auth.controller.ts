import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../core/utils/response';
import { AuthService } from './auth.service';
import { LoginInput, RegisterOrgInput } from './auth.validation';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  registerOrg = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.registerOrganization(req.body as RegisterOrgInput);
      sendSuccess(res, result, 'Đăng ký doanh nghiệp & tài khoản quản trị thành công', 201);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.login(req.body as LoginInput);
      sendSuccess(res, result, 'Đăng nhập thành công');
    } catch (error) {
      next(error);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authService.getCurrentSession(req.tenantId!, req.user!.userId);
      sendSuccess(res, result, 'Lấy thông tin phiên hiện tại thành công');
    } catch (error) {
      next(error);
    }
  };
}
