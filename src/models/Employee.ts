import mongoose, { Schema, Document } from 'mongoose';

interface IEmployee extends Document {
  name: string;
  email: string;
  department: string;
  position: string;
  company: mongoose.Types.ObjectId;
  assignedAssessment?: mongoose.Types.ObjectId; // Assessment to take
  assessmentStatus?: 'pending' | 'completed' | 'failed'; // Status of assessment
  createdAt?: Date;
  updatedAt?: Date;
}

const employeeSchema = new Schema<IEmployee>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    department: { type: String, required: true },
    position: { type: String, required: true },
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    assignedAssessment: { type: Schema.Types.ObjectId, ref: 'Assessment', sparse: true },
    assessmentStatus: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  },
  { timestamps: true }
);

export default mongoose.model<IEmployee>('Employee', employeeSchema);
