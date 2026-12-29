import { Router } from 'express';
import { createSkill, listSkills } from '../controllers/framework.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { createSkillSchema, listSkillsSchema } from '../validations/framework.validation';

const skillRouter = Router();

skillRouter.use(authMiddleware, tenantMiddleware);

skillRouter.get('/', validateMiddleware(listSkillsSchema), listSkills);
skillRouter.post(
  '/',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createSkillSchema),
  createSkill
);

export { skillRouter };
