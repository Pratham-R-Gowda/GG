import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { body, validationResult } from 'express-validator';
import { query } from '../db';
import { User } from '../types';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

const JWT_SECRET: string = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRATION: string = process.env.JWT_EXPIRATION || '15m';
const REFRESH_TOKEN_EXPIRY_DAYS = 30;
const DOMAIN = process.env.DOMAIN || 'http://localhost:3000';

// ============================================================
// Email helper
// ============================================================

function createMailTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendVerificationEmail(email: string, token: string) {
  const transporter = createMailTransport();
  const verifyUrl = `${DOMAIN}/verify-email?token=${token}`;
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'noreply@ggconnect.gg',
    to: email,
    subject: 'Verify your GGConnect email',
    html: `<p>Click <a href="${verifyUrl}">here</a> to verify your email. This link expires in 24 hours.</p>`,
  });
}

// ============================================================
// Token helpers
// ============================================================

function generateAccessToken(userId: string, email: string, role: string): string {
  return jwt.sign({ userId, email, role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRATION,
  } as jwt.SignOptions);
}

async function generateRefreshToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(64).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

  await query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
    [userId, token, expiresAt]
  );
  return token;
}

// ============================================================
// POST /api/auth/signup
// ============================================================

router.post(
  '/signup',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').isIn(['player', 'creator', 'organization']).withMessage('Invalid role'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const { name, email, password, role } = req.body;

      const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
      if (existingUser.rows.length > 0) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const result = await query(
        `INSERT INTO users (name, email, password_hash, role, email_verified, onboarding_complete, created_at, updated_at)
         VALUES ($1, $2, $3, $4, false, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id, name, email, role, email_verified, onboarding_complete, created_at, updated_at`,
        [name, email, passwordHash, role]
      );

      const user = result.rows[0];

      // Generate email verification token
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const tokenExpiry = new Date();
      tokenExpiry.setHours(tokenExpiry.getHours() + 24);

      await query(
        `INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
        [user.id, verificationToken, tokenExpiry]
      );

      // Send verification email (non-blocking — don't fail signup if email fails)
      try {
        await sendVerificationEmail(email, verificationToken);
      } catch (emailErr) {
        console.error('Failed to send verification email:', emailErr);
      }

      res.status(201).json({
        message: 'Account created. Please verify your email before logging in.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error('Signup error:', error);
      res.status(500).json({ error: 'An unexpected error occurred during signup' });
    }
  }
);

// ============================================================
// POST /api/auth/login
// ============================================================

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const { email, password } = req.body;

      const result = await query(
        'SELECT id, name, email, password_hash, role, email_verified, onboarding_complete, created_at, updated_at FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];

      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (!user.email_verified) {
        return res.status(403).json({
          error: 'Please verify your email before logging in.',
          canResend: true,
        });
      }

      const accessToken = generateAccessToken(user.id, user.email, user.role);
      const refreshToken = await generateRefreshToken(user.id);

      // Set refresh token as httpOnly cookie
      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
      });

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          emailVerified: user.email_verified,
          onboardingComplete: user.onboarding_complete,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
        },
        token: accessToken,
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'An unexpected error occurred during login' });
    }
  }
);

// ============================================================
// POST /api/auth/logout
// ============================================================

router.post('/logout', async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (refreshToken) {
      await query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    }
    res.clearCookie('refresh_token');
    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// ============================================================
// POST /api/auth/refresh
// ============================================================

router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) {
      return res.status(401).json({ error: 'No refresh token' });
    }

    const tokenResult = await query(
      `SELECT rt.*, u.id as uid, u.email, u.role
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token = $1 AND rt.expires_at > NOW()`,
      [refreshToken]
    );

    if (tokenResult.rows.length === 0) {
      res.clearCookie('refresh_token');
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const row = tokenResult.rows[0];

    // Rotate refresh token
    await query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
    const newRefreshToken = await generateRefreshToken(row.uid);

    res.cookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    });

    const accessToken = generateAccessToken(row.uid, row.email, row.role);
    res.json({ token: accessToken });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

// ============================================================
// GET /api/auth/verify-email
// ============================================================

router.get('/verify-email', async (req: Request, res: Response) => {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Token is required' });
    }

    const tokenResult = await query(
      `SELECT user_id FROM email_verification_tokens WHERE token = $1 AND expires_at > NOW()`,
      [token]
    );

    if (tokenResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired verification token' });
    }

    const userId = tokenResult.rows[0].user_id;

    await query('UPDATE users SET email_verified = true WHERE id = $1', [userId]);
    await query('DELETE FROM email_verification_tokens WHERE token = $1', [token]);

    res.redirect(`${DOMAIN}/login?verified=true`);
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ error: 'Email verification failed' });
  }
});

// ============================================================
// POST /api/auth/resend-verification
// ============================================================

router.post(
  '/resend-verification',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required')],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const { email } = req.body;

      const userResult = await query(
        'SELECT id, email_verified FROM users WHERE email = $1',
        [email]
      );

      // Always return success to avoid email enumeration
      if (userResult.rows.length === 0 || userResult.rows[0].email_verified) {
        return res.json({ message: 'If that email exists and is unverified, a new link has been sent.' });
      }

      const userId = userResult.rows[0].id;

      // Delete old tokens for this user
      await query('DELETE FROM email_verification_tokens WHERE user_id = $1', [userId]);

      const verificationToken = crypto.randomBytes(32).toString('hex');
      const tokenExpiry = new Date();
      tokenExpiry.setHours(tokenExpiry.getHours() + 24);

      await query(
        `INSERT INTO email_verification_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
        [userId, verificationToken, tokenExpiry]
      );

      try {
        await sendVerificationEmail(email, verificationToken);
      } catch (emailErr) {
        console.error('Failed to send verification email:', emailErr);
      }

      res.json({ message: 'If that email exists and is unverified, a new link has been sent.' });
    } catch (error) {
      console.error('Resend verification error:', error);
      res.status(500).json({ error: 'Failed to resend verification email' });
    }
  }
);

// ============================================================
// GET /api/auth/me
// ============================================================

router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    res.json({
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        emailVerified: req.user.emailVerified,
        onboardingComplete: req.user.onboardingComplete,
        createdAt: req.user.createdAt,
        updatedAt: req.user.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'An unexpected error occurred' });
  }
});

export default router;
