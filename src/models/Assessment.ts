import mongoose, { Schema } from 'mongoose';
import { IAssessment, IQuestion } from '../types';

const questionSchema = new Schema({
  type: { type: String, enum: ['mcq', 'coding'], required: true },
  question: { type: String, required: true },
  questionImage: { type: String }, // Cloudinary URL
  options: [String],
  optionImages: [String], // Cloudinary URLs for each option
  correctAnswer: String,
  testCases: [{ input: String, output: String }],
});

const assessmentSchema = new Schema<IAssessment>(
  {
    title: { type: String, required: true },
    description: { type: String },
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    questions: [questionSchema],
    duration: { 
      type: Number, 
      required: true,
      min: [1, 'Duration must be at least 1 minute'],
      max: [480, 'Duration cannot exceed 8 hours (480 minutes)'],
    },
    totalPoints: { type: Number, required: true },
  },
  { timestamps: true }
);

// CRITICAL FIX: Add validation to ensure questions array is not empty
assessmentSchema.pre('save', function(next) {
  if (!this.questions || this.questions.length === 0) {
    next(new Error('Assessment must have at least one question'));
  } else {
    next();
  }
});

export default mongoose.model<IAssessment>('Assessment', assessmentSchema);
