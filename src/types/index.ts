import { Document, Types } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'candidate';
  company?: Types.ObjectId;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  comparePassword(password: string): Promise<boolean>;
}

export interface ICompany extends Document {
  name: string;
  email: string;
  admin: Types.ObjectId;
  description?: string;
  logo?: string; // Cloudinary URL
  industry?: string;
  foundedYear?: number;
  numberOfEmployees?: string;
  website?: string;
  address?: string;
  phone?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IQuestion {
  _id?: Types.ObjectId;
  type: 'mcq' | 'coding';
  question: string;
  questionImage?: string; // Cloudinary URL for question image
  options?: string[];
  optionImages?: string[]; // Cloudinary URLs for option images
  correctAnswer?: string;
  testCases?: { input: string; output: string }[];
}

export interface IAssessment extends Document {
  title: string;
  description: string;
  company: Types.ObjectId;
  questions: IQuestion[];
  duration: number;
  totalPoints: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IJob extends Document {
  title: string;
  description: string;
  company: Types.ObjectId;
  assessment: Types.ObjectId;
  status: 'open' | 'closed';
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IApplication extends Document {
  candidate: Types.ObjectId;
  job: Types.ObjectId;
  status: 'applied' | 'test_sent' | 'completed' | 'rejected';
  testLink?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ITestResult extends Document {
  candidate: Types.ObjectId;
  assessment: Types.ObjectId;
  application: Types.ObjectId;
  answers: { questionId: string; answer: string }[];
  score: number;
  totalPoints: number;
  startedAt: Date;
  submittedAt?: Date;
  status: 'in_progress' | 'submitted';
}

export interface AuthRequest {
  email: string;
  password: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'candidate';
  company?: string;
}
