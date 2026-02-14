import { Request, Response } from 'express';
import Job from '../models/Job';
import Company from '../models/Company';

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

export const createJob = async (req: Request, res: Response) => {
  try {
    const { title, description, assessment, company } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const companyDoc = await Company.findById(company);
    if (!companyDoc) return res.status(404).json({ error: 'Company not found' });

    if (companyDoc.admin.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const job = new Job({ title, description, company, assessment });
    await job.save();

    // Populate assessment details before returning
    await job.populate('assessment');

    // Ensure _id is serialized as string (recursively)
    const obj = job.toObject();
    const serialized = serializeObjectIds(obj);

    res.status(201).json(serialized);
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({ error: 'Failed to create job', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getJobs = async (req: Request, res: Response) => {
  try {
    const { company, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, parseInt(limit as string) || 10);
    const skip = (pageNum - 1) * limitNum;

    // Get total count for pagination
    const totalCount = await Job.countDocuments(company ? { company } : {});

    // Fetch paginated jobs
    const jobs = await Job.find(company ? { company } : {})
      .populate('company assessment')
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    // Ensure _id fields are serialized as strings (recursively)
    const serialized = jobs.map(job => {
      const obj = job.toObject();
      return serializeObjectIds(obj);
    });

    const totalPages = Math.ceil(totalCount / limitNum);

    res.json({
      data: serialized,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalCount,
        limit: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getJob = async (req: Request, res: Response) => {
  try {
    const job = await Job.findById(req.params.id).populate('company assessment');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    // Ensure _id is serialized as string (recursively)
    const obj = job.toObject();
    const serialized = serializeObjectIds(obj);

    res.json(serialized);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch job' });
  }
};

export const updateJob = async (req: Request, res: Response) => {
  try {
    const job = await Job.findById(req.params.id).populate('company');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const company = job.company as any;
    if (company.admin.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    Object.assign(job, req.body);
    await job.save();

    // Populate assessment details before returning
    await job.populate('assessment');

    // Ensure _id is serialized as string (recursively)
    const obj = job.toObject();
    const serialized = serializeObjectIds(obj);

    res.json(serialized);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update job' });
  }
};

export const deleteJob = async (req: Request, res: Response) => {
  try {
    const job = await Job.findById(req.params.id).populate('company');
    if (!job) return res.status(404).json({ error: 'Job not found' });

    const company = job.company as any;
    if (company.admin.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await Job.findByIdAndDelete(req.params.id);
    res.json({ message: 'Job deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete job' });
  }
};
