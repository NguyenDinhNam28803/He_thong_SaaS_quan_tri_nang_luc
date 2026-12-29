import { Router } from 'express';
import {
  createJobRole,
  deleteJobRole,
  getJobRoleById,
  listJobRoles,
  setJobRoleRequirements,
  updateJobRole,
} from '../controllers/jobRole.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createJobRoleSchema,
  jobRoleIdParamSchema,
  setJobRoleRequirementsSchema,
  updateJobRoleSchema,
} from '../validations/jobRole.validation';

const jobRoleRouter = Router();

jobRoleRouter.use(authMiddleware, tenantMiddleware);

jobRoleRouter.get('/', listJobRoles);
jobRoleRouter.get('/:id', validateMiddleware(jobRoleIdParamSchema), getJobRoleById);
jobRoleRouter.post(
  '/',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createJobRoleSchema),
  createJobRole
);
jobRoleRouter.patch(
  '/:id',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(updateJobRoleSchema),
  updateJobRole
);
jobRoleRouter.delete(
  '/:id',
  rbacMiddleware('ORG_ADMIN'),
  validateMiddleware(jobRoleIdParamSchema),
  deleteJobRole
);
jobRoleRouter.put(
  '/:id/requirements',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(setJobRoleRequirementsSchema),
  setJobRoleRequirements
);

export { jobRoleRouter };
