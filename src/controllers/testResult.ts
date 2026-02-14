import { Request, Response } from 'express';
import TestResult from '../models/TestResult';
import Application from '../models/Application';
import Assessment from '../models/Assessment';
import Job from '../models/Job';
import User from '../models/User';
import { evaluateTest } from '../services/evaluation';
import { sendResultEmail } from '../services/email';

// Helper function to recursively serialize ObjectIds to strings
const serializeObjectIds = (obj: any): any => {
  // Use JSON stringify/parse to ensure complete serialization
  const jsonStr = JSON.stringify(obj, (key, value) => {
    // Handle ObjectId - convert to string
    if (value && typeof value === 'object' && value._bsontype === 'ObjectId') {
      return value.toString();
    }
    // Handle Date - convert to ISO string
    if (value instanceof Date) {
      return value.toISOString();
    }
    return value;
  });
  
  return JSON.parse(jsonStr);
};

export const startTest = async (req: Request, res: Response) => {
  try {
    const { applicationId } = req.body;
    const candidateId = req.user?.userId;

    if (!applicationId) {
      return res.status(400).json({ error: 'Application ID is required' });
    }

    const application = await Application.findById(applicationId).populate('job');
    if (!application) return res.status(404).json({ error: 'Application not found' });

    // CRITICAL FIX: Verify candidate owns this application
    if (application.candidate.toString() !== candidateId) {
      return res.status(403).json({ error: 'Unauthorized - You do not own this application' });
    }

    const job = application.job as any;
    const assessment = await Assessment.findById(job.assessment);
    if (!assessment) return res.status(404).json({ error: 'Assessment not found' });

    const existingResult = await TestResult.findOne({ application: applicationId });
    
    // CRITICAL FIX: Prevent starting new test if one is already in progress
    if (existingResult && existingResult.status === 'in_progress') {
      return res.status(400).json({ error: 'Test already in progress' });
    }
    
    if (existingResult && existingResult.status === 'submitted') {
      return res.status(400).json({ error: 'Test already submitted' });
    }

    let testResult = existingResult;
    if (!testResult) {
      testResult = new TestResult({
        candidate: candidateId,
        assessment: assessment._id,
        application: applicationId,
        totalPoints: assessment.totalPoints,
        status: 'in_progress',
      });
      await testResult.save();
    }

    res.json({
      testResult: testResult._id.toString(),
      assessment: { _id: assessment._id.toString(), questions: assessment.questions, duration: assessment.duration },
    });
  } catch (error) {
    console.error('Start test error:', error);
    res.status(500).json({ error: 'Failed to start test', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const submitTest = async (req: Request, res: Response) => {
  try {
    const { testResultId, answers } = req.body;
    const candidateId = req.user?.userId;

    if (!testResultId || !answers) {
      return res.status(400).json({ error: 'Test result ID and answers are required' });
    }

    // CRITICAL FIX: Validate answers is an array
    if (!Array.isArray(answers)) {
      return res.status(400).json({ error: 'Answers must be an array' });
    }

    const testResult = await TestResult.findById(testResultId).populate('assessment application');
    if (!testResult) return res.status(404).json({ error: 'Test result not found' });

    // CRITICAL FIX: Verify candidate owns this test result
    if (testResult.candidate.toString() !== candidateId) {
      return res.status(403).json({ error: 'Unauthorized - You do not own this test result' });
    }

    if (testResult.status === 'submitted') {
      return res.status(400).json({ error: 'Test already submitted' });
    }

    const assessment = testResult.assessment as any;
    
    // CRITICAL FIX: Validate all answers have valid questionIds from assessment
    const validQuestionIds = new Set(assessment.questions.map((q: any) => q._id?.toString()));
    for (const answer of answers) {
      if (!answer.questionId || !validQuestionIds.has(answer.questionId.toString())) {
        return res.status(400).json({ error: 'Invalid question ID in answers' });
      }
      if (answer.selectedOption === undefined || answer.selectedOption === null) {
        return res.status(400).json({ error: 'All questions must be answered' });
      }
    }

    // CRITICAL FIX: Validate test duration - check if submitted within time limit
    const startedAt = testResult.startedAt || new Date();
    const submittedAt = new Date();
    const durationSeconds = (submittedAt.getTime() - startedAt.getTime()) / 1000;
    const maxDurationSeconds = assessment.duration * 60;
    
    // Allow 5 minute grace period for network delays
    if (durationSeconds > maxDurationSeconds + 300) {
      return res.status(400).json({ error: 'Test submission exceeded time limit' });
    }
    
    // Convert answers from { questionId, selectedOption } to { questionId, answer }
    const formattedAnswers = answers.map((ans: any) => ({
      questionId: ans.questionId,
      answer: ans.selectedOption?.toString() || '0',
    }));

    const score = evaluateTest(assessment.questions, formattedAnswers);

    testResult.answers = answers;
    testResult.score = score;
    testResult.status = 'submitted';
    testResult.submittedAt = submittedAt;
    await testResult.save();

    const application = testResult.application as any;
    application.status = 'completed';
    await application.save();

    const candidate = await User.findById(testResult.candidate);
    try {
      await sendResultEmail(candidate?.email!, score, testResult.totalPoints);
    } catch (emailError) {
      console.error('Failed to send result email:', emailError);
    }

    res.json({ score, totalPoints: testResult.totalPoints, percentage: ((score / testResult.totalPoints) * 100).toFixed(2) });
  } catch (error) {
    console.error('Submit test error:', error);
    res.status(500).json({ error: 'Failed to submit test', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getTestResult = async (req: Request, res: Response) => {
  try {
    const testResult = await TestResult.findById(req.params.id).populate('candidate assessment');
    if (!testResult) return res.status(404).json({ error: 'Test result not found' });

    // Ensure _id is serialized as string (recursively)
    const obj = testResult.toObject();
    const serialized = serializeObjectIds(obj);

    res.json(serialized);
  } catch (error) {
    console.error('Get test result error:', error);
    res.status(500).json({ error: 'Failed to fetch test result', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getTestResults = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const companyId = req.user?.company;

    if (!companyId) {
      return res.status(400).json({ error: 'Company ID is required' });
    }

    // CRITICAL FIX: Ignore company query param - use only from JWT token
    // This prevents users from querying other companies' data
    
    // Get all jobs for this company
    const jobs = await Job.find({ company: companyId });
    const jobIds = jobs.map(j => j._id);

    // Get all applications for this company's jobs
    const applications = await Application.find({ job: { $in: jobIds } });
    const applicationIds = applications.map(a => a._id);

    // CRITICAL FIX: Add pagination support
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
    const skip = (page - 1) * limit;

    // Get all test results for these applications with pagination
    const testResults = await TestResult.find({
      application: { $in: applicationIds },
      status: 'submitted',
    })
      .populate('candidate assessment application')
      .sort({ submittedAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const totalCount = await TestResult.countDocuments({
      application: { $in: applicationIds },
      status: 'submitted',
    });

    // Format results for frontend
    const formattedResults = testResults.map((result: any) => {
      const candidate = result.candidate;
      const assessment = result.assessment;
      const application = result.application;
      const job = application?.job;

      const percentage = ((result.score / result.totalPoints) * 100).toFixed(0);

      return {
        id: result._id,
        candidateName: candidate?.name || 'Unknown',
        candidateEmail: candidate?.email || 'Unknown',
        jobName: job?.title || 'Unknown',
        assessmentName: assessment?.title || 'Unknown',
        score: result.score,
        totalPoints: result.totalPoints,
        percentage: parseInt(percentage),
        correctAnswers: result.score,
        totalQuestions: result.totalPoints,
        timeTaken: result.submittedAt && result.startedAt 
          ? Math.floor((new Date(result.submittedAt).getTime() - new Date(result.startedAt).getTime()) / 1000)
          : 0,
        completedAt: result.submittedAt,
        aiAssessmentScore: parseInt(percentage),
      };
    });

    res.json({
      data: formattedResults,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / limit),
        totalCount,
        limit,
        hasNextPage: page * limit < totalCount,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error('Get test results error:', error);
    res.status(500).json({ error: 'Failed to fetch test results', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};
