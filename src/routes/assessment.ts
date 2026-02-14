import { Router } from 'express';
import { createAssessment, getAssessments, getAssessment, updateAssessment, deleteAssessment } from '../controllers/assessment';
import { authenticate, authorize } from '../middlewares/auth';
import { deleteLimiter, createUpdateLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.post('/', authenticate, authorize(['admin']), createUpdateLimiter, createAssessment);
router.get('/', authenticate, authorize(['admin']), getAssessments);
router.get('/:assessmentId', authenticate, getAssessment);
router.put('/:assessmentId', authenticate, authorize(['admin']), createUpdateLimiter, updateAssessment);
router.delete('/:assessmentId', authenticate, authorize(['admin']), deleteLimiter, deleteAssessment);

export default router;
