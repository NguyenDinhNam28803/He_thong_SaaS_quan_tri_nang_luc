import { Router } from 'express';
import { searchStaffing } from '../controllers/staffing.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { tenantMiddleware } from '../middlewares/tenant.middleware';
import { validateMiddleware } from '../middlewares/validate.middleware';
import { staffingSearchSchema } from '../validations/staffing.validation';

const staffingRouter = Router();

staffingRouter.use(authMiddleware, tenantMiddleware);

staffingRouter.post('/search', validateMiddleware(staffingSearchSchema), searchStaffing);

export { staffingRouter };
