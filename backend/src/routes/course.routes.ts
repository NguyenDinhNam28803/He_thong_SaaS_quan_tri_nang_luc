import { Router } from 'express';
import {
  createCourse,
  deleteCourse,
  getCourseById,
  listCourses,
  updateCourse,
} from '../controllers/course.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  courseIdParamSchema,
  createCourseSchema,
  updateCourseSchema,
} from '../validations/course.validation';

const courseRouter = Router();

courseRouter.use(authMiddleware, tenantMiddleware);

courseRouter.get('/', listCourses);
courseRouter.get('/:id', validateMiddleware(courseIdParamSchema), getCourseById);
courseRouter.post(
  '/',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createCourseSchema),
  createCourse
);
courseRouter.patch(
  '/:id',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(updateCourseSchema),
  updateCourse
);
courseRouter.delete(
  '/:id',
  rbacMiddleware('ORG_ADMIN'),
  validateMiddleware(courseIdParamSchema),
  deleteCourse
);

export { courseRouter };
