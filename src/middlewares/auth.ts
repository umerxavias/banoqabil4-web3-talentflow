import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWTPayload } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      console.error('No token provided in request');
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;
    req.user = decoded;
    console.log('Token verified for user:', decoded.userId, 'Role:', decoded.role, 'Company:', decoded.company);
    next();
  } catch (error) {
    console.error('Token verification failed:', error instanceof Error ? error.message : 'Unknown error');
    res.status(401).json({ error: 'Invalid token', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};

export const authorize = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      console.error('No user in request');
      return res.status(401).json({ error: 'No user in request' });
    }

    if (!roles.includes(req.user.role)) {
      console.error('User role not authorized. User role:', req.user.role, 'Required roles:', roles);
      return res.status(403).json({ error: 'Forbidden', userRole: req.user.role, requiredRoles: roles });
    }
    next();
  };
};
