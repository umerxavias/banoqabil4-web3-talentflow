import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('MongoDB connected');
  } catch (error) {
    console.warn('MongoDB connection warning:', error instanceof Error ? error.message : error);
    console.warn('Server will run without database. Use MongoDB Atlas for production.');
  }
};
