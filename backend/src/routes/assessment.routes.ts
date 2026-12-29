import { Router } from 'express';
import {
  createAssessmentCycle,
  listAssessmentCycles,
  listAssessments,
  selfRateSkill,
  verifyAssessment,
} from '../controllers/assessment.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  createCycleSchema,
  listAssessmentsSchema,
  selfRateSchema,
  verifyAssessmentSchema,
} from '../validations/assessment.validation';

const assessmentRouter = Router();

assessmentRouter.use(authMiddleware, tenantMiddleware);

assessmentRouter.get('/cycles', listAssessmentCycles);
assessmentRouter.post(
  '/cycles',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(createCycleSchema),
  createAssessmentCycle
);

assessmentRouter.get('/', validateMiddleware(listAssessmentsSchema), listAssessments);
assessmentRouter.post('/self-rate', validateMiddleware(selfRateSchema), selfRateSkill);
assessmentRouter.patch(
  '/:id/verify',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(verifyAssessmentSchema),
  verifyAssessment
);

export { assessmentRouter };
