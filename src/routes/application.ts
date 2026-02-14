import { Router } from 'express';
import { applyJob, getApplications, getApplication } from '../controllers/application';
import { authenticate, authorize } from '../middlewares/auth';
import { createUpdateLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.post('/apply', authenticate, authorize(['candidate']), createUpdateLimiter, applyJob);
router.get('/', authenticate, getApplications);
router.get('/:id', authenticate, getApplication);

export default router;
