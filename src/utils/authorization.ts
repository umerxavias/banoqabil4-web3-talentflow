import { Request, Response } from 'express';
import Company from '../models/Company';
import { AppError } from '../middlewares/errorHandler';

// Check if user owns the company
export const checkCompanyOwnership = async (companyId: string, userId: string) => {
  const company = await Company.findById(companyId);
  if (!company) throw new AppError('Company not found', 404);
  
  if (company.admin.toString() !== userId) {
    throw new AppError('Unauthorized - You do not own this company', 403);
  }
  
  return company;
};

// Check if user is admin of company
export const isCompanyAdmin = async (companyId: string, userId: string): Promise<boolean> => {
  const company = await Company.findById(companyId);
  return company?.admin.toString() === userId;
};

// Middleware to check company ownership
export const requireCompanyOwnership = (paramName: string = 'companyId') => {
  return async (req: Request, res: Response, next: any) => {
    try {
      const companyId = req.params[paramName] || req.body.company;
      const userId = req.user?.userId;
      
      if (!userId) throw new AppError('Unauthorized', 401);
      if (!companyId) throw new AppError('Company ID required', 400);
      
      await checkCompanyOwnership(companyId, userId);
      next();
    } catch (error) {
      next(error);
    }
  };
};
