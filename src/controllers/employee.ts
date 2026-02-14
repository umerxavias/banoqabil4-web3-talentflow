import { Request, Response } from 'express';
import Employee from '../models/Employee';
import Company from '../models/Company';
import Assessment from '../models/Assessment';
import { sendEmployeeAssessmentLink } from '../services/email';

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

export const createEmployee = async (req: Request, res: Response) => {
  try {
    const { name, email, department, position, company, assignedAssessment } = req.body;
    const userId = req.user?.userId;

    if (!name || !email || !department || !position || !company) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const companyDoc = await Company.findById(company);
    if (!companyDoc) return res.status(404).json({ error: 'Company not found' });

    if (companyDoc.admin.toString() !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const employee = new Employee({ name, email, department, position, company, assignedAssessment });
    await employee.save();

    // Send email if assessment is assigned
    if (assignedAssessment) {
      try {
        const assessment = await Assessment.findById(assignedAssessment);
        if (assessment) {
          const testLink = `${process.env.FRONTEND_URL}/assessment/${assignedAssessment}`;
          await sendEmployeeAssessmentLink(email, name, assessment.title, testLink);
        }
      } catch (emailError) {
        console.error('Failed to send assessment email:', emailError);
        // Don't fail the request if email fails
      }
    }

    // Ensure _id is serialized as string (recursively)
    const obj = employee.toObject();
    const serialized = serializeObjectIds(obj);

    res.status(201).json(serialized);
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ error: 'Failed to create employee', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getEmployees = async (req: Request, res: Response) => {
  try {
    const { company } = req.query;
    const employees = await Employee.find(company ? { company } : {}).populate('assignedAssessment', 'title');
    
    // Ensure _id fields are serialized as strings (recursively)
    const serialized = employees.map(emp => {
      const obj = emp.toObject();
      const result = serializeObjectIds(obj);
      
      // If assignedAssessment is populated, extract just the title
      if (result.assignedAssessment && typeof result.assignedAssessment === 'object' && result.assignedAssessment.title) {
        result.assignedAssessmentTitle = result.assignedAssessment.title;
        result.assignedAssessment = result.assignedAssessment._id;
      }
      
      return result;
    });
    
    res.json(serialized);
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ error: 'Failed to fetch employees', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const getEmployee = async (req: Request, res: Response) => {
  try {
    const employee = await Employee.findById(req.params.id).populate('assignedAssessment', 'title');
    if (!employee) return res.status(404).json({ error: 'Employee not found' });
    
    // Ensure _id is serialized as string (recursively)
    const obj = employee.toObject();
    const serialized = serializeObjectIds(obj);
    
    res.json(serialized);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch employee' });
  }
};

export const updateEmployee = async (req: Request, res: Response) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const company = await Company.findById(employee.company);
    if (company?.admin.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // If assessment is being assigned and wasn't before, send email
    if (req.body.assignedAssessment && !employee.assignedAssessment) {
      try {
        const assessment = await Assessment.findById(req.body.assignedAssessment);
        if (assessment) {
          const testLink = `${process.env.FRONTEND_URL}/assessment/${req.body.assignedAssessment}`;
          await sendEmployeeAssessmentLink(employee.email, employee.name, assessment.title, testLink);
        }
      } catch (emailError) {
        console.error('Failed to send assessment email:', emailError);
      }
    }

    Object.assign(employee, req.body);
    await employee.save();
    
    // Ensure _id is serialized as string (recursively)
    const obj = employee.toObject();
    const serialized = serializeObjectIds(obj);
    
    res.json(serialized);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update employee' });
  }
};

export const deleteEmployee = async (req: Request, res: Response) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const company = await Company.findById(employee.company);
    if (company?.admin.toString() !== req.user?.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await Employee.findByIdAndDelete(req.params.id);
    res.json({ message: 'Employee deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete employee' });
  }
};
