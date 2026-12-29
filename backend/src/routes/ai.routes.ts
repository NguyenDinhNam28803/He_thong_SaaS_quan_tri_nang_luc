import { Router } from 'express';
import {
  analyzeGap,
  generateRoadmap,
  getLearningPlans,
  patchLearningPlanItemStatus,
  recommendTeam,
} from '../controllers/ai.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { rbacMiddleware } from '../middlewares/rbac.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import {
  analyzeGapRequestSchema,
  generateRoadmapRequestSchema,
  listLearningPlansQuerySchema,
  recommendTeamRequestSchema,
  updateLearningPlanItemStatusSchema,
} from '../validations/ai.validation';

const aiRouter = Router();

aiRouter.use(authMiddleware, tenantMiddleware);

aiRouter.get('/learning-plans', validateMiddleware(listLearningPlansQuerySchema), getLearningPlans);
aiRouter.patch(
  '/learning-plans/items/:itemId/status',
  validateMiddleware(updateLearningPlanItemStatusSchema),
  patchLearningPlanItemStatus
);

aiRouter.post('/analyze-gap', validateMiddleware(analyzeGapRequestSchema), analyzeGap);
aiRouter.post('/generate-roadmap', validateMiddleware(generateRoadmapRequestSchema), generateRoadmap);
aiRouter.post(
  '/recommend-team',
  rbacMiddleware('ORG_ADMIN', 'MANAGER'),
  validateMiddleware(recommendTeamRequestSchema),
  recommendTeam
);

export { aiRouter };
