import mongoose, { Schema } from 'mongoose';
import { ITestResult } from '../types';

const testResultSchema = new Schema<ITestResult>(
  {
    candidate: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assessment: { type: Schema.Types.ObjectId, ref: 'Assessment', required: true },
    application: { type: Schema.Types.ObjectId, ref: 'Application', required: true },
    answers: [{ questionId: String, answer: String }],
    score: { type: Number, default: 0 },
    totalPoints: { type: Number, required: true },
    startedAt: { type: Date, default: Date.now },
    submittedAt: Date,
    status: { type: String, enum: ['in_progress', 'submitted'], default: 'in_progress' },
  },
  { timestamps: true }
);

export default mongoose.model<ITestResult>('TestResult', testResultSchema);
