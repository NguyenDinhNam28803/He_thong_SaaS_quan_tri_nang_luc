import { Router } from 'express';
import {
  createDepartment,
  deleteDepartment,
  getDepartmentById,
  listDepartments,
  updateDepartment,
} from '../controllers/department.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createDepartmentSchema,
  departmentIdParamSchema,
  updateDepartmentSchema,
} from '../validations/department.validation';

const departmentRouter = Router();

departmentRouter.use(authMiddleware, tenantMiddleware);

departmentRouter.get('/', listDepartments);
departmentRouter.get('/:id', validateMiddleware(departmentIdParamSchema), getDepartmentById);
departmentRouter.post(
  '/',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createDepartmentSchema),
  createDepartment
);
departmentRouter.patch(
  '/:id',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(updateDepartmentSchema),
  updateDepartment
);
departmentRouter.delete(
  '/:id',
  rbacMiddleware('ORG_ADMIN'),
  validateMiddleware(departmentIdParamSchema),
  deleteDepartment
);

export { departmentRouter };
