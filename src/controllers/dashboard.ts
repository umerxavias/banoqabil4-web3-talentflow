import { Request, Response } from 'express';
import Job from '../models/Job';
import Assessment from '../models/Assessment';
import Application from '../models/Application';
import TestResult from '../models/TestResult';
import Employee from '../models/Employee';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const companyId = req.user?.company;

    if (!companyId) {
      return res.status(400).json({ error: 'Company ID is required' });
    }

    // Fetch all data in parallel
    const [jobs, assessments, employees] = await Promise.all([
      Job.find({ company: companyId }).populate('assessment'),
      Assessment.find({ company: companyId }),
      Employee.find({ company: companyId }),
    ]);

    // Get applications only for this company's jobs
    const jobIds = jobs.map(j => j._id);
    const applications = await Application.find({ job: { $in: jobIds } }).populate('job');

    // Get test results only for this company's assessments
    const assessmentIds = assessments.map(a => a._id);
    const testResults = await TestResult.find({ assessment: { $in: assessmentIds } }).populate('assessment');

    // Calculate statistics
    const totalJobs = jobs.length;
    const totalAssessments = assessments.length;
    const totalQuestions = assessments.reduce((sum, assessment) => {
      return sum + (assessment.questions?.length || 0);
    }, 0);
    const totalApplications = applications.length;
    const totalEmployees = employees.length;

    // Calculate test statistics
    const totalTests = testResults.length;
    const averageScore = testResults.length > 0
      ? Math.round(
          testResults.reduce((sum, test) => sum + test.score, 0) / testResults.length
        )
      : 0;

    // Get recent applications (last 5)
    const recentApplications = applications
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime())
      .slice(0, 5)
      .map((app) => ({
        id: app._id,
        jobTitle: (app.job as any)?.title || 'Unknown Job',
        status: app.status,
        createdAt: app.createdAt,
      }));

    // Get job statistics
    const jobStats = jobs.map((job) => ({
      id: job._id,
      title: job.title,
      applicationsCount: applications.filter((app) => app.job.toString() === job._id.toString()).length,
      status: job.status,
    }));

    // Get assessment statistics
    const assessmentStats = assessments.map((assessment) => ({
      id: assessment._id,
      title: assessment.title,
      questionsCount: assessment.questions?.length || 0,
      testsCount: testResults.filter((test) => test.assessment.toString() === assessment._id.toString()).length,
    }));

    // Get top performers (by average score)
    const performerMap = new Map<string, { scores: number[]; count: number }>();
    testResults.forEach((test) => {
      const candidateId = test.candidate.toString();
      if (!performerMap.has(candidateId)) {
        performerMap.set(candidateId, { scores: [], count: 0 });
      }
      const performer = performerMap.get(candidateId)!;
      performer.scores.push(test.score);
      performer.count += 1;
    });

    const topPerformers = Array.from(performerMap.entries())
      .map(([candidateId, data]) => ({
        candidateId,
        averageScore: Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length),
        testsCount: data.count,
      }))
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, 5);

    res.json({
      summary: {
        totalJobs,
        totalAssessments,
        totalQuestions,
        totalApplications,
        totalEmployees,
        totalTests,
        averageScore,
      },
      recentApplications,
      jobStats,
      assessmentStats,
      topPerformers,
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard stats',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
