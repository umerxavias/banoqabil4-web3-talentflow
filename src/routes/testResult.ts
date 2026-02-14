import { Router } from 'express';
import { startTest, submitTest, getTestResult, getTestResults } from '../controllers/testResult';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.post('/start', authenticate, authorize(['candidate']), startTest);
router.post('/submit', authenticate, authorize(['candidate']), submitTest);
router.get('/', authenticate, authorize(['admin']), getTestResults);
router.get('/:id', authenticate, getTestResult);

export default router;
