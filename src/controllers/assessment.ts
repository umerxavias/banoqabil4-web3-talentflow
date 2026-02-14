import { Request, Response } from 'express';
import Assessment from '../models/Assessment';
import Company from '../models/Company';
import { serializeDoc, serializeDocs } from '../utils/serializer';
import { AppError, asyncHandler } from '../middlewares/errorHandler';

export const createAssessment = asyncHandler(async (req: Request, res: Response) => {
  const { title, description, questions, duration, company } = req.body;
  const userId = req.user?.userId;

  // Validation
  if (!title || !description) {
    throw new AppError('Title and description are required', 400);
  }

  if (!questions || questions.length === 0) {
    throw new AppError('Assessment must have at least one question', 400);
  }

  if (!company) {
    throw new AppError('Company ID is required', 400);
  }

  // CRITICAL FIX: Validate duration
  if (!duration || duration < 1 || duration > 480) {
    throw new AppError('Duration must be between 1 and 480 minutes', 400);
  }

  // Validate questions structure
  questions.forEach((q: any, index: number) => {
    if (!q.question) throw new AppError(`Question ${index + 1}: Question text is required`, 400);
    if (q.type === 'mcq') {
      if (!q.options || q.options.length < 2) {
        throw new AppError(`Question ${index + 1}: MCQ must have at least 2 options`, 400);
      }
      if (q.correctAnswer === undefined || q.correctAnswer === null) {
        throw new AppError(`Question ${index + 1}: Correct answer is required`, 400);
      }
      // CRITICAL FIX: Validate correct answer index is within range
      const correctAnswerIndex = parseInt(q.correctAnswer);
      if (isNaN(correctAnswerIndex) || correctAnswerIndex < 0 || correctAnswerIndex >= q.options.length) {
        throw new AppError(`Question ${index + 1}: Correct answer index must be between 0 and ${q.options.length - 1}`, 400);
      }
    }
  });

  // Check company ownership
  const companyDoc = await Company.findById(company);
  if (!companyDoc) {
    throw new AppError('Company not found', 404);
  }

  if (companyDoc.admin.toString() !== userId) {
    throw new AppError('Unauthorized - You do not own this company', 403);
  }

  // Create assessment
  const totalPoints = questions.length;
  const assessment = new Assessment({ title, description, questions, duration, company, totalPoints });
  await assessment.save();

  res.status(201).json(serializeDoc(assessment));
});

export const getAssessments = asyncHandler(async (req: Request, res: Response) => {
  const { company } = req.query;
  const userCompany = req.user?.company;

  // CRITICAL FIX: If company param provided, verify user owns that company
  if (company && company !== userCompany) {
    throw new AppError('Unauthorized - You can only access your own company assessments', 403);
  }

  // CRITICAL FIX: Filter by user's company if no company param provided
  const filter = company ? { company } : (userCompany ? { company: userCompany } : {});
  
  const assessments = await Assessment.find(filter);
  res.json(serializeDocs(assessments));
});

export const getAssessment = asyncHandler(async (req: Request, res: Response) => {
  const { assessmentId } = req.params;
  
  if (!assessmentId || assessmentId === '[object Object]') {
    throw new AppError('Invalid assessment ID', 400);
  }
  
  const assessment = await Assessment.findById(assessmentId);
  if (!assessment) {
    throw new AppError('Assessment not found', 404);
  }

  res.json(serializeDoc(assessment));
});

export const updateAssessment = asyncHandler(async (req: Request, res: Response) => {
  let { assessmentId } = req.params;
  
  if (!assessmentId || assessmentId === '[object Object]') {
    throw new AppError('Invalid assessment ID', 400);
  }
  
  assessmentId = assessmentId.trim();
  
  const assessment = await Assessment.findById(assessmentId);
  if (!assessment) {
    throw new AppError('Assessment not found', 404);
  }

  const company = await Company.findById(assessment.company);
  if (!company) {
    throw new AppError('Company not found', 404);
  }

  if (company.admin.toString() !== req.user?.userId) {
    throw new AppError('Unauthorized', 403);
  }

  // Validate questions if provided
  if (req.body.questions) {
    req.body.questions.forEach((q: any, index: number) => {
      if (!q.question) throw new AppError(`Question ${index + 1}: Question text is required`, 400);
      if (q.type === 'mcq') {
        if (!q.options || q.options.length < 2) {
          throw new AppError(`Question ${index + 1}: MCQ must have at least 2 options`, 400);
        }
        if (q.correctAnswer === undefined || q.correctAnswer === null) {
          throw new AppError(`Question ${index + 1}: Correct answer is required`, 400);
        }
      }
    });
  }

  Object.assign(assessment, req.body);
  await assessment.save();

  res.json(serializeDoc(assessment));
});

export const deleteAssessment = asyncHandler(async (req: Request, res: Response) => {
  let { assessmentId } = req.params;
  
  if (!assessmentId || assessmentId === '[object Object]') {
    throw new AppError('Invalid assessment ID', 400);
  }
  
  assessmentId = assessmentId.trim();
  
  const assessment = await Assessment.findById(assessmentId);
  if (!assessment) {
    throw new AppError('Assessment not found', 404);
  }

  const company = await Company.findById(assessment.company);
  if (!company) {
    throw new AppError('Company not found', 404);
  }

  if (company.admin.toString() !== req.user?.userId) {
    throw new AppError('Unauthorized', 403);
  }

  await Assessment.findByIdAndDelete(assessmentId);
  res.json({ message: 'Assessment deleted' });
});
