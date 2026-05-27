import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken, requireRole, canEditProfile, canCreatePost, canAccessTalentSearch, canManageShortlists, isResourceOwner, AuthRequest } from './auth';
import { query } from '../db';
import { User } from '../types';

// Mock the database query function
jest.mock('../db');
const mockQuery = query as jest.MockedFunction<typeof query>;

// Mock JWT
jest.mock('jsonwebtoken');
const mockJwt = jwt as jest.Mocked<typeof jwt>;

describe('Authentication Middleware', () => {
  let req: Partial<AuthRequest>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      headers: {},
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticateToken', () => {
    it('should authenticate valid token and attach user to request', async () => {
      const mockUser = {
        id: 1,
        name: 'Test User',
        email: 'test@example.com',
        role: 'player' as const,
        created_at: new Date(),
        updated_at: new Date(),
      };

      req.headers = { authorization: 'Bearer valid-token' };
      (mockJwt.verify as jest.Mock).mockReturnValue({ userId: 1, email: 'test@example.com', role: 'player' });
      mockQuery.mockResolvedValue({ 
        rows: [mockUser], 
        command: 'SELECT', 
        rowCount: 1, 
        oid: 0, 
        fields: [] 
      } as any);

      await authenticateToken(req as AuthRequest, res as Response, next);

      expect(mockJwt.verify).toHaveBeenCalledWith('valid-token', expect.any(String));
      expect(mockQuery).toHaveBeenCalledWith(
        'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
        [1]
      );
      expect(req.user).toEqual({
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        role: mockUser.role,
        createdAt: mockUser.created_at,
        updatedAt: mockUser.updated_at,
      });
      expect(next).toHaveBeenCalled();
    });

    it('should return 401 when no token provided', async () => {
      req.headers = {};

      await authenticateToken(req as AuthRequest, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', async () => {
      req.headers = { authorization: 'Bearer invalid-token' };
      (mockJwt.verify as jest.Mock).mockImplementation(() => {
        throw new jwt.JsonWebTokenError('Invalid token');
      });

      await authenticateToken(req as AuthRequest, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when token is expired', async () => {
      req.headers = { authorization: 'Bearer expired-token' };
      (mockJwt.verify as jest.Mock).mockImplementation(() => {
        throw new jwt.TokenExpiredError('Token expired', new Date());
      });

      await authenticateToken(req as AuthRequest, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Token expired' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when user not found in database', async () => {
      req.headers = { authorization: 'Bearer valid-token' };
      (mockJwt.verify as jest.Mock).mockReturnValue({ userId: 999, email: 'test@example.com', role: 'player' });
      mockQuery.mockResolvedValue({ 
        rows: [], 
        command: 'SELECT', 
        rowCount: 0, 
        oid: 0, 
        fields: [] 
      } as any);

      await authenticateToken(req as AuthRequest, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid token' });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('requireRole', () => {
    const mockUser: User = {
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      role: 'player',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should allow access when user has required role', () => {
      req.user = mockUser;
      const middleware = requireRole('player');

      middleware(req as AuthRequest, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should allow access when user has one of multiple required roles', () => {
      req.user = mockUser;
      const middleware = requireRole(['player', 'creator']);

      middleware(req as AuthRequest, res as Response, next);

      expect(next).toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should deny access when user does not have required role', () => {
      req.user = mockUser;
      const middleware = requireRole('organization');

      middleware(req as AuthRequest, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: 'Insufficient permissions. This action requires one of the following roles: organization'
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should deny access when user is not authenticated', () => {
      req.user = undefined;
      const middleware = requireRole('player');

      middleware(req as AuthRequest, res as Response, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Authentication required' });
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('Helper Functions', () => {
    const mockUser: User = {
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      role: 'player',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    describe('canEditProfile', () => {
      it('should return true when user owns the profile', () => {
        expect(canEditProfile(1, mockUser)).toBe(true);
      });

      it('should return false when user does not own the profile', () => {
        expect(canEditProfile(2, mockUser)).toBe(false);
      });

      it('should return false when user is not provided', () => {
        expect(canEditProfile(1, undefined)).toBe(false);
      });
    });

    describe('canCreatePost', () => {
      it('should allow players to create update posts', () => {
        expect(canCreatePost('update', { ...mockUser, role: 'player' })).toBe(true);
      });

      it('should allow creators to create update posts', () => {
        expect(canCreatePost('update', { ...mockUser, role: 'creator' })).toBe(true);
      });

      it('should not allow organizations to create update posts', () => {
        expect(canCreatePost('update', { ...mockUser, role: 'organization' })).toBe(false);
      });

      it('should not allow viewers to create update posts', () => {
        expect(canCreatePost('update', { ...mockUser, role: 'viewer' })).toBe(false);
      });

      it('should allow organizations to create recruitment posts', () => {
        expect(canCreatePost('recruitment', { ...mockUser, role: 'organization' })).toBe(true);
      });

      it('should not allow players to create recruitment posts', () => {
        expect(canCreatePost('recruitment', { ...mockUser, role: 'player' })).toBe(false);
      });

      it('should not allow creators to create recruitment posts', () => {
        expect(canCreatePost('recruitment', { ...mockUser, role: 'creator' })).toBe(false);
      });

      it('should return false when user is not provided', () => {
        expect(canCreatePost('update', undefined)).toBe(false);
        expect(canCreatePost('recruitment', undefined)).toBe(false);
      });
    });

    describe('canAccessTalentSearch', () => {
      it('should allow organizations to access talent search', () => {
        expect(canAccessTalentSearch({ ...mockUser, role: 'organization' })).toBe(true);
      });

      it('should not allow players to access talent search', () => {
        expect(canAccessTalentSearch({ ...mockUser, role: 'player' })).toBe(false);
      });

      it('should not allow creators to access talent search', () => {
        expect(canAccessTalentSearch({ ...mockUser, role: 'creator' })).toBe(false);
      });

      it('should not allow viewers to access talent search', () => {
        expect(canAccessTalentSearch({ ...mockUser, role: 'viewer' })).toBe(false);
      });

      it('should return false when user is not provided', () => {
        expect(canAccessTalentSearch(undefined)).toBe(false);
      });
    });

    describe('canManageShortlists', () => {
      it('should allow organizations to manage shortlists', () => {
        expect(canManageShortlists({ ...mockUser, role: 'organization' })).toBe(true);
      });

      it('should not allow players to manage shortlists', () => {
        expect(canManageShortlists({ ...mockUser, role: 'player' })).toBe(false);
      });

      it('should not allow creators to manage shortlists', () => {
        expect(canManageShortlists({ ...mockUser, role: 'creator' })).toBe(false);
      });

      it('should not allow viewers to manage shortlists', () => {
        expect(canManageShortlists({ ...mockUser, role: 'viewer' })).toBe(false);
      });

      it('should return false when user is not provided', () => {
        expect(canManageShortlists(undefined)).toBe(false);
      });
    });

    describe('isResourceOwner', () => {
      it('should return true when user owns the resource', () => {
        expect(isResourceOwner(1, mockUser)).toBe(true);
      });

      it('should return false when user does not own the resource', () => {
        expect(isResourceOwner(2, mockUser)).toBe(false);
      });

      it('should return false when user is not provided', () => {
        expect(isResourceOwner(1, undefined)).toBe(false);
      });
    });
  });
});

// Property-based tests for authorization
import * as fc from 'fast-check';

describe('Authorization Property Tests', () => {
  /**
   * Feature: ggconnect, Property 30: Role-based access control prevents unauthorized actions
   * Validates: Requirements 12.2, 12.3, 12.5, 16.4
   */
  test('Property 30: Role-based access control prevents unauthorized actions', async () => {
    await fc.assert(
      fc.property(
        fc.record({
          userRole: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          actionType: fc.constantFrom('editProfile' as const, 'createUpdatePost' as const, 'createRecruitmentPost' as const, 'accessTalentSearch' as const, 'manageShortlists' as const),
          resourceOwnerId: fc.integer({ min: 1, max: 100 }),
          currentUserId: fc.integer({ min: 1, max: 100 }),
        }),
        (testData) => {
          const mockUser: User = {
            id: testData.currentUserId,
            name: 'Test User',
            email: 'test@example.com',
            role: testData.userRole,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          let hasAccess = false;
          let expectedAccess = false;

          switch (testData.actionType) {
            case 'editProfile':
              hasAccess = canEditProfile(testData.resourceOwnerId, mockUser);
              expectedAccess = testData.currentUserId === testData.resourceOwnerId;
              break;

            case 'createUpdatePost':
              hasAccess = canCreatePost('update', mockUser);
              expectedAccess = ['player', 'creator'].includes(testData.userRole);
              break;

            case 'createRecruitmentPost':
              hasAccess = canCreatePost('recruitment', mockUser);
              expectedAccess = testData.userRole === 'organization';
              break;

            case 'accessTalentSearch':
              hasAccess = canAccessTalentSearch(mockUser);
              expectedAccess = testData.userRole === 'organization';
              break;

            case 'manageShortlists':
              hasAccess = canManageShortlists(mockUser);
              expectedAccess = testData.userRole === 'organization';
              break;
          }

          // Role-based access control should prevent unauthorized actions
          expect(hasAccess).toBe(expectedAccess);

          // Additional checks for specific role restrictions
          if (testData.actionType === 'editProfile') {
            // Only resource owners should be able to edit profiles
            if (testData.currentUserId !== testData.resourceOwnerId) {
              expect(hasAccess).toBe(false);
            }
          }

          if (testData.actionType === 'createUpdatePost') {
            // Only players and creators should be able to create update posts
            if (!['player', 'creator'].includes(testData.userRole)) {
              expect(hasAccess).toBe(false);
            }
          }

          if (testData.actionType === 'createRecruitmentPost') {
            // Only organizations should be able to create recruitment posts
            if (testData.userRole !== 'organization') {
              expect(hasAccess).toBe(false);
            }
          }

          if (testData.actionType === 'accessTalentSearch') {
            // Only organizations should be able to access talent search
            if (testData.userRole !== 'organization') {
              expect(hasAccess).toBe(false);
            }
          }

          if (testData.actionType === 'manageShortlists') {
            // Only organizations should be able to manage shortlists
            if (testData.userRole !== 'organization') {
              expect(hasAccess).toBe(false);
            }
          }

          // Viewers should never have access to any protected actions
          if (testData.userRole === 'viewer') {
            if (testData.actionType !== 'editProfile' || testData.currentUserId !== testData.resourceOwnerId) {
              expect(hasAccess).toBe(false);
            }
          }
        }
      ),
      { numRuns: 200 }
    );
  });

  /**
   * Test that requireRole middleware properly enforces role restrictions
   */
  test('Property 30b: requireRole middleware enforces role restrictions', async () => {
    await fc.assert(
      fc.property(
        fc.record({
          userRole: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          requiredRole: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          userId: fc.integer({ min: 1, max: 100 }),
        }),
        (testData) => {
          const mockUser: User = {
            id: testData.userId,
            name: 'Test User',
            email: 'test@example.com',
            role: testData.userRole,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          const req: Partial<AuthRequest> = { user: mockUser };
          const res: Partial<Response> = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
          };
          const next: NextFunction = jest.fn();

          const middleware = requireRole(testData.requiredRole);
          middleware(req as AuthRequest, res as Response, next);

          const shouldHaveAccess = testData.userRole === testData.requiredRole;

          if (shouldHaveAccess) {
            // Should call next() and not set error response
            expect(next).toHaveBeenCalled();
            expect(res.status).not.toHaveBeenCalled();
          } else {
            // Should set 403 status and not call next()
            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith({
              error: `Insufficient permissions. This action requires one of the following roles: ${testData.requiredRole}`
            });
            expect(next).not.toHaveBeenCalled();
          }

          // Reset mocks for next iteration
          jest.clearAllMocks();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Test that requireRole middleware handles multiple roles correctly
   */
  test('Property 30c: requireRole middleware handles multiple roles', async () => {
    await fc.assert(
      fc.property(
        fc.record({
          userRole: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          requiredRoles: fc.array(
            fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
            { minLength: 1, maxLength: 3 }
          ),
          userId: fc.integer({ min: 1, max: 100 }),
        }),
        (testData) => {
          // Remove duplicates from required roles
          const uniqueRequiredRoles = [...new Set(testData.requiredRoles)];

          const mockUser: User = {
            id: testData.userId,
            name: 'Test User',
            email: 'test@example.com',
            role: testData.userRole,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          const req: Partial<AuthRequest> = { user: mockUser };
          const res: Partial<Response> = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
          };
          const next: NextFunction = jest.fn();

          const middleware = requireRole(uniqueRequiredRoles);
          middleware(req as AuthRequest, res as Response, next);

          const shouldHaveAccess = uniqueRequiredRoles.includes(testData.userRole);

          if (shouldHaveAccess) {
            // Should call next() and not set error response
            expect(next).toHaveBeenCalled();
            expect(res.status).not.toHaveBeenCalled();
          } else {
            // Should set 403 status and not call next()
            expect(res.status).toHaveBeenCalledWith(403);
            expect(res.json).toHaveBeenCalledWith({
              error: `Insufficient permissions. This action requires one of the following roles: ${uniqueRequiredRoles.join(', ')}`
            });
            expect(next).not.toHaveBeenCalled();
          }

          // Reset mocks for next iteration
          jest.clearAllMocks();
        }
      ),
      { numRuns: 100 }
    );
  });
});
