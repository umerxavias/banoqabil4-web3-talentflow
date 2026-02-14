import { Request, Response } from 'express';
import Application from '../models/Application';
import Job from '../models/Job';
import User from '../models/User';
import TestResult from '../models/TestResult';
import { sendTestLink } from '../services/email';
import crypto from 'crypto';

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

export const applyJob = async (req: Request, res: Response) => {
  try {
    const { jobId } = req.body;
    const candidateId = req.user?.userId;

    if (!jobId) {
      return res.status(400).json({ error: 'Job ID is required' });
    }

    const job = await Job.findById(jobId).populate('assessment');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    // CRITICAL FIX: Check if job is open
    if (job.status !== 'open') {
      return res.status(400).json({ error: 'This job is no longer open for applications' });
    }

    // CRITICAL FIX: Check for duplicate application (unique constraint)
    const existingApplication = await Application.findOne({ candidate: candidateId, job: jobId });
    if (existingApplication) return res.status(400).json({ error: 'You have already applied for this job' });

    const application = new Application({ candidate: candidateId, job: jobId });
    await application.save();

    const testLink = `${process.env.FRONTEND_URL}/assessment/${jobId}/${application._id}`;
    application.testLink = testLink;
    application.status = 'test_sent';
    await application.save();

    const candidate = await User.findById(candidateId);
    try {
      await sendTestLink(candidate?.email!, testLink, job.title);
    } catch (emailError) {
      console.error('Email sending failed but application was created:', emailError);
    }

    // Ensure _id is serialized as string (recursively)
    const obj = application.toObject();
    const serialized = serializeObjectIds(obj);

    res.status(201).json(serialized);
  } catch (error) {
    console.error('Apply job error:', error);
    res.status(500).json({ error: 'Failed to apply', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getApplications = async (req: Request, res: Response) => {
  try {
    const companyId = req.user?.company;
    const { job, candidate } = req.query;
    const filter: any = {};

    // CRITICAL FIX: Add company isolation - only get applications for this company's jobs
    if (companyId) {
      const companyJobs = await Job.find({ company: companyId });
      const jobIds = companyJobs.map(j => j._id);
      filter.job = { $in: jobIds };
    }

    if (job) filter.job = job;
    if (candidate) filter.candidate = candidate;

    const applications = await Application.find(filter).populate('candidate job');
    
    // Ensure _id fields are serialized as strings (recursively)
    const serialized = applications.map(app => {
      const obj = app.toObject();
      return serializeObjectIds(obj);
    });
    
    res.json(serialized);
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getApplication = async (req: Request, res: Response) => {
  try {
    const application = await Application.findById(req.params.id).populate('candidate job');
    if (!application) return res.status(404).json({ error: 'Application not found' });

    // Ensure _id is serialized as string (recursively)
    const obj = application.toObject();
    const serialized = serializeObjectIds(obj);

    res.json(serialized);
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Failed to fetch application', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};
