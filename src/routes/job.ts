import { Router } from 'express';
import { createJob, getJobs, getJob, updateJob, deleteJob } from '../controllers/job';
import { authenticate, authorize } from '../middlewares/auth';
import { deleteLimiter, createUpdateLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.post('/', authenticate, authorize(['admin']), createUpdateLimiter, createJob);
router.get('/', authenticate, getJobs);
router.get('/:id', authenticate, getJob);
router.put('/:id', authenticate, authorize(['admin']), createUpdateLimiter, updateJob);
router.delete('/:id', authenticate, authorize(['admin']), deleteLimiter, deleteJob);

export default router;
