import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../db';
import { User } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export interface AuthRequest extends Request {
  user?: User;
}

/**
 * Middleware to authenticate JWT tokens
 */
export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      email: string;
      role: string;
    };

    const result = await query(
      'SELECT id, name, email, role, email_verified, onboarding_complete, created_at, updated_at FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }

    req.user = {
      id: result.rows[0].id,
      name: result.rows[0].name,
      email: result.rows[0].email,
      role: result.rows[0].role,
      emailVerified: result.rows[0].email_verified,
      onboardingComplete: result.rows[0].onboarding_complete,
      createdAt: result.rows[0].created_at,
      updatedAt: result.rows[0].updated_at,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired' });
      return;
    }
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

/**
 * Middleware to check if user has required role(s)
 */
export const requireRole = (allowedRoles: User['role'][] | User['role']) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Insufficient permissions. This action requires one of the following roles: ' + roles.join(', '),
      });
      return;
    }

    next();
  };
};

export const canEditProfile = (userId: string, currentUser?: User): boolean => {
  if (!currentUser) return false;
  return currentUser.id === userId;
};

export const canCreatePost = (postType: 'update' | 'recruitment', currentUser?: User): boolean => {
  if (!currentUser) return false;
  if (postType === 'update') return ['player', 'creator'].includes(currentUser.role);
  if (postType === 'recruitment') return currentUser.role === 'organization';
  return false;
};

export const canAccessTalentSearch = (currentUser?: User): boolean => {
  if (!currentUser) return false;
  return currentUser.role === 'organization';
};

export const canManageShortlists = (currentUser?: User): boolean => {
  if (!currentUser) return false;
  return currentUser.role === 'organization';
};

export const isResourceOwner = (resourceOwnerId: string, currentUser?: User): boolean => {
  if (!currentUser) return false;
  return currentUser.id === resourceOwnerId;
};
