import mongoose, { Schema } from 'mongoose';
import { IApplication } from '../types';

const applicationSchema = new Schema<IApplication>(
  {
    candidate: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    job: { type: Schema.Types.ObjectId, ref: 'Job', required: true },
    status: { type: String, enum: ['applied', 'test_sent', 'completed', 'rejected'], default: 'applied' },
    testLink: String,
  },
  { timestamps: true }
);

export default mongoose.model<IApplication>('Application', applicationSchema);
