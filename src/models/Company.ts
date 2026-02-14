import mongoose, { Schema } from 'mongoose';
import { ICompany } from '../types';

const companySchema = new Schema<ICompany>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    admin: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    description: { type: String },
    logo: { type: String }, // Cloudinary URL
    industry: { type: String },
    foundedYear: { type: Number },
    numberOfEmployees: { type: String },
    website: { type: String },
    address: { type: String },
    phone: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<ICompany>('Company', companySchema);
