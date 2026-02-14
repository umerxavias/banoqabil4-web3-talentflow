import { Router } from 'express';
import { createCompany, getCompany, updateCompany, getCompanies } from '../controllers/company';
import { authenticate, authorize } from '../middlewares/auth';
import { upload } from '../services/upload';

const router = Router();

router.post('/', authenticate, authorize(['admin']), upload.single('logo'), createCompany);
router.get('/', authenticate, getCompanies);
router.get('/:id', authenticate, getCompany);
router.put('/:id', authenticate, authorize(['admin']), upload.single('logo'), updateCompany);

export default router;
