import { Router } from 'express';
import { authMiddleware } from '../../core/middlewares/auth.middleware';
import { tenantMiddleware } from '../../core/middlewares/tenant.middleware';
import { validateMiddleware } from '../../core/middlewares/validate.middleware';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';
import { loginSchema, registerOrgSchema } from './auth.validation';

// Manual Dependency Injection (Repository -> Service -> Controller)
const authRepository = new AuthRepository();
const authService = new AuthService(authRepository);
const authController = new AuthController(authService);

const authRouter = Router();

authRouter.post('/register-org', validateMiddleware(registerOrgSchema), authController.registerOrg);
authRouter.post('/login', validateMiddleware(loginSchema), authController.login);
authRouter.get('/me', authMiddleware, tenantMiddleware, authController.me);

export { authRouter };
