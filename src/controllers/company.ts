import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import Company from '../models/Company';
import User from '../models/User';
import { uploadToCloudinary } from '../services/upload';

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

export const createCompany = async (req: Request, res: Response) => {
  try {
    const { name, email, description, industry, foundedYear, numberOfEmployees, website, address, phone } = req.body;
    const admin = req.user?.userId;

    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const existingCompany = await Company.findOne({ email });
    if (existingCompany) return res.status(400).json({ error: 'Company email already exists' });

    let logoUrl = '';
    
    // Handle logo upload if file is present
    if ((req as any).file) {
      try {
        console.log('Uploading logo to Cloudinary...');
        logoUrl = await uploadToCloudinary((req as any).file);
        console.log('Logo uploaded successfully:', logoUrl);
      } catch (uploadError) {
        console.error('Logo upload to Cloudinary failed:', uploadError);
        // Continue without logo if upload fails
      }
    }

    const company = new Company({ 
      name, 
      email, 
      admin, 
      description,
      industry,
      foundedYear,
      numberOfEmployees,
      website,
      address,
      phone,
      logo: logoUrl || undefined,
    });
    await company.save();

    // Update user's company field
    const user = await User.findByIdAndUpdate(admin, { company: company._id }, { new: true });

    // Generate new JWT with company ID
    const token = jwt.sign(
      { userId: user?._id, email: user?.email, role: user?.role, company: company._id.toString() },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    console.log('Company created:', company._id);
    
    // Ensure _id is serialized as string (recursively)
    const companyObj = company.toObject();
    const serializedCompany = serializeObjectIds(companyObj);

    res.status(201).json({
      token,
      user: { id: user?._id.toString(), name: user?.name, email: user?.email, role: user?.role, company: company._id.toString() },
      company: serializedCompany,
    });
  } catch (error) {
    console.error('Create company error:', error);
    res.status(500).json({ error: 'Failed to create company', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getCompany = async (req: Request, res: Response) => {
  try {
    const company = await Company.findById(req.params.id).populate('admin', 'name email');
    if (!company) return res.status(404).json({ error: 'Company not found' });

    // Ensure _id is serialized as string (recursively)
    const obj = company.toObject();
    const serialized = serializeObjectIds(obj);

    res.json(serialized);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch company' });
  }
};

export const getCompanies = async (req: Request, res: Response) => {
  try {
    const companies = await Company.find().populate('admin', 'name email');
    
    // Ensure _id fields are serialized as strings (recursively)
    const serialized = companies.map(comp => {
      const obj = comp.toObject();
      return serializeObjectIds(obj);
    });
    
    res.json(serialized);
  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({ error: 'Failed to fetch companies', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const updateCompany = async (req: Request, res: Response) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found' });

    if (company.admin.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    console.log('Update request received. File present:', !!(req as any).file);
    
    // Handle logo upload if file is present
    if ((req as any).file) {
      try {
        console.log('Uploading logo to Cloudinary...');
        const logoUrl = await uploadToCloudinary((req as any).file);
        console.log('Logo uploaded successfully:', logoUrl);
        req.body.logo = logoUrl;
      } catch (uploadError) {
        console.error('Logo upload to Cloudinary failed:', uploadError);
        return res.status(500).json({ error: 'Failed to upload logo', details: uploadError instanceof Error ? uploadError.message : 'Unknown error' });
      }
    } else {
      console.log('No file in request, keeping existing logo');
    }

    Object.assign(company, req.body);
    await company.save();

    // Ensure _id is serialized as string (recursively)
    const obj = company.toObject();
    const serialized = serializeObjectIds(obj);

    res.json(serialized);
  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({ error: 'Failed to update company', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};
