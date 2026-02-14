import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { AuthRequest } from '../types';
import { isValidEmail, isStrongPassword } from '../middlewares/validation';
import { AppError, asyncHandler } from '../middlewares/errorHandler';
import { serializeDoc } from '../utils/serializer';
import { sendPasswordResetEmail } from '../services/email';
import crypto from 'crypto';

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;

  // Validation
  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required', 400);
  }

  if (!isValidEmail(email)) {
    throw new AppError('Invalid email format', 400);
  }

  const passwordCheck = isStrongPassword(password);
  if (!passwordCheck.valid) {
    throw new AppError('Password does not meet requirements', 400, passwordCheck.errors.join(', '));
  }

  // Check if user exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new AppError('Email already exists', 400);
  }

  // Create user
  const user = new User({ 
    name: name.trim(), 
    email: email.toLowerCase(), 
    password, 
    role: role || 'candidate' 
  });
  await user.save();

  // Generate token
  const token = jwt.sign(
    { userId: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '7d' }
  );

  res.status(201).json({ 
    token, 
    user: serializeDoc({ 
      _id: user._id, 
      name: user.name, 
      email: user.email, 
      role: user.role 
    }) 
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as AuthRequest;

  // Validation
  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  if (!isValidEmail(email)) {
    throw new AppError('Invalid email format', 400);
  }

  // Find user
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw new AppError('Invalid credentials', 401);
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid credentials', 401);
  }

  // Generate token
  const token = jwt.sign(
    { userId: user._id.toString(), email: user.email, role: user.role, company: user.company?.toString() },
    process.env.JWT_SECRET!,
    { expiresIn: '7d' }
  );

  res.json({ 
    token, 
    user: serializeDoc({ 
      _id: user._id, 
      name: user.name, 
      email: user.email, 
      role: user.role, 
      company: user.company 
    }) 
  });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user?.userId;

  // Validation
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required', 400);
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from current password', 400);
  }

  const passwordCheck = isStrongPassword(newPassword);
  if (!passwordCheck.valid) {
    throw new AppError('New password does not meet requirements', 400, passwordCheck.errors.join(', '));
  }

  // Find user
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Verify current password
  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw new AppError('Current password is incorrect', 401);
  }

  // Update password
  user.password = newPassword;
  await user.save();

  res.json({ message: 'Password changed successfully' });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  // Validation
  if (!email) {
    throw new AppError('Email is required', 400);
  }

  if (!isValidEmail(email)) {
    throw new AppError('Invalid email format', 400);
  }

  // Find user
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Don't reveal if email exists for security
    return res.json({ message: 'If email exists, reset instructions will be sent' });
  }

  // Generate reset token (valid for 1 hour)
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
  
  user.resetPasswordToken = resetTokenHash;
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  // Send email with reset link
  const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  try {
    await sendPasswordResetEmail(user.email, user.name, resetLink);
  } catch (emailError) {
    console.error('Failed to send password reset email:', emailError);
    throw new AppError('Failed to send reset email', 500);
  }

  res.json({ message: 'If email exists, reset instructions will be sent' });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;

  // Validation
  if (!token || !newPassword) {
    throw new AppError('Token and new password are required', 400);
  }

  const passwordCheck = isStrongPassword(newPassword);
  if (!passwordCheck.valid) {
    throw new AppError('Password does not meet requirements', 400, passwordCheck.errors.join(', '));
  }

  // Hash token to compare
  const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

  // Find user with valid reset token
  const user = await User.findOne({
    resetPasswordToken: resetTokenHash,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new AppError('Invalid or expired reset token', 400);
  }

  // Update password
  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ message: 'Password reset successfully' });
});
