import { Router } from 'express';
import { getMe, login, registerOrg } from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { loginSchema, registerOrgSchema } from '../validations/auth.validation';

const authRouter = Router();

authRouter.post('/register-org', validateMiddleware(registerOrgSchema), registerOrg);
authRouter.post('/login', validateMiddleware(loginSchema), login);
authRouter.get('/me', authMiddleware, tenantMiddleware, getMe);

export { authRouter };
