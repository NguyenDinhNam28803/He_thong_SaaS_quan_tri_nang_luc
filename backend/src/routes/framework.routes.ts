import { Router } from 'express';
import { createFramework, listFrameworks } from '../controllers/framework.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { createFrameworkSchema } from '../validations/framework.validation';

const frameworkRouter = Router();

frameworkRouter.use(authMiddleware, tenantMiddleware);

frameworkRouter.get('/', listFrameworks);
frameworkRouter.post(
  '/',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createFrameworkSchema),
  createFramework
);

export { frameworkRouter };
