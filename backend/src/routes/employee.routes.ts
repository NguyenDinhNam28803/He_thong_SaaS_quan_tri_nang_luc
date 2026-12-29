import { Router } from 'express';
import {
  createEmployee,
  deleteEmployee,
  getEmployeeById,
  getEmployeeCareerGap,
  listEmployees,
  updateEmployee,
} from '../controllers/employee.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  careerGapQuerySchema,
  createEmployeeSchema,
  employeeIdParamSchema,
  listEmployeesSchema,
  updateEmployeeSchema,
} from '../validations/employee.validation';

const employeeRouter = Router();

employeeRouter.use(authMiddleware, tenantMiddleware);

employeeRouter.get('/', validateMiddleware(listEmployeesSchema), listEmployees);
employeeRouter.get('/:id', validateMiddleware(employeeIdParamSchema), getEmployeeById);
employeeRouter.get('/:id/career-gap', validateMiddleware(careerGapQuerySchema), getEmployeeCareerGap);
employeeRouter.post(
  '/',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createEmployeeSchema),
  createEmployee
);
employeeRouter.patch(
  '/:id',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(updateEmployeeSchema),
  updateEmployee
);
employeeRouter.delete(
  '/:id',
  rbacMiddleware('ORG_ADMIN'),
  validateMiddleware(employeeIdParamSchema),
  deleteEmployee
);

export { employeeRouter };
