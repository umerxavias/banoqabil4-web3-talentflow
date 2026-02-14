import { Router } from 'express';
import { createEmployee, getEmployees, getEmployee, updateEmployee, deleteEmployee } from '../controllers/employee';
import { authenticate, authorize } from '../middlewares/auth';
import { deleteLimiter, createUpdateLimiter } from '../middlewares/rateLimiter';

const router = Router();

router.post('/', authenticate, authorize(['admin']), createUpdateLimiter, createEmployee);
router.get('/', authenticate, authorize(['admin']), getEmployees);
router.get('/:id', authenticate, getEmployee);
router.put('/:id', authenticate, authorize(['admin']), createUpdateLimiter, updateEmployee);
router.delete('/:id', authenticate, authorize(['admin']), deleteLimiter, deleteEmployee);

export default router;
