import { Router } from 'express';
import { aiRouter } from './ai.routes';
import { assessmentRouter } from './assessment.routes';
import { authRouter } from './auth.routes';
import { courseRouter } from './course.routes';
import { departmentRouter } from './department.routes';
import { employeeRouter } from './employee.routes';
import { frameworkRouter } from './framework.routes';
import { jobRoleRouter } from './jobRole.routes';
import { skillRouter } from './skill.routes';
import { staffingRouter } from './staffing.routes';

const apiV1Router = Router();

// RESTful API v1 Endpoints (Đầy đủ Tuần 1 -> Tuần 3)
apiV1Router.use('/auth', authRouter);
apiV1Router.use('/departments', departmentRouter);
apiV1Router.use('/employees', employeeRouter);
apiV1Router.use('/frameworks', frameworkRouter);
apiV1Router.use('/skills', skillRouter);
apiV1Router.use('/job-roles', jobRoleRouter);
apiV1Router.use('/assessments', assessmentRouter);
apiV1Router.use('/courses', courseRouter);
apiV1Router.use('/staffing', staffingRouter);
apiV1Router.use('/ai', aiRouter);

export { apiV1Router };
