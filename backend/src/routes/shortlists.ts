import { Router, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { query } from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

// All IDs are UUIDs (strings) — no parseInt anywhere

const router = Router();

/**
 * Middleware to check if user is an organization
 */
const requireOrganization = (req: AuthRequest, res: Response, next: Function) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'organization') {
    return res.status(403).json({ error: 'Organization role required' });
  }

  next();
};

/**
 * POST /api/shortlists
 * Create a new shortlist (organization only)
 */
router.post(
  '/',
  authenticateToken,
  requireOrganization,
  [
    body('name').trim().notEmpty().withMessage('Shortlist name is required'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const { name } = req.body;
      const orgUserId = req.user!.id;

      const result = await query(
        `INSERT INTO shortlists (org_user_id, name, created_at, updated_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id, org_user_id, name, created_at, updated_at`,
        [orgUserId, name]
      );

      const shortlist = result.rows[0];

      res.status(201).json({
        shortlist: {
          id: shortlist.id,
          orgUserId: shortlist.org_user_id,
          name: shortlist.name,
          createdAt: shortlist.created_at,
          updatedAt: shortlist.updated_at,
        },
      });
    } catch (error) {
      console.error('Create shortlist error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while creating shortlist' });
    }
  }
);

/**
 * GET /api/shortlists
 * Get all shortlists for the authenticated organization
 */
router.get(
  '/',
  authenticateToken,
  requireOrganization,
  async (req: AuthRequest, res: Response) => {
    try {
      const orgUserId = req.user!.id;

      const result = await query(
        `SELECT s.id, s.org_user_id, s.name, s.created_at, s.updated_at,
                COUNT(sm.id) as member_count
         FROM shortlists s
         LEFT JOIN shortlist_members sm ON s.id = sm.shortlist_id
         WHERE s.org_user_id = $1
         GROUP BY s.id, s.org_user_id, s.name, s.created_at, s.updated_at
         ORDER BY s.created_at DESC`,
        [orgUserId]
      );

      const shortlists = result.rows.map(row => ({
        id: row.id,
        orgUserId: row.org_user_id,
        name: row.name,
        memberCount: parseInt(row.member_count, 10),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      res.json({ shortlists });
    } catch (error) {
      console.error('Get shortlists error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while retrieving shortlists' });
    }
  }
);

/**
 * DELETE /api/shortlists/:shortlistId
 * Delete a shortlist (organization only, owner only)
 */
router.delete(
  '/:shortlistId',
  authenticateToken,
  requireOrganization,
  [
    param('shortlistId').isString().notEmpty().withMessage('Valid shortlist ID is required'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const shortlistId = req.params.shortlistId;
      const orgUserId = req.user!.id;

      const shortlistCheck = await query(
        'SELECT id FROM shortlists WHERE id = $1 AND org_user_id = $2',
        [shortlistId, orgUserId]
      );

      if (shortlistCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Shortlist not found or access denied' });
      }

      await query('DELETE FROM shortlists WHERE id = $1', [shortlistId]);

      res.json({ success: true, message: 'Shortlist deleted successfully' });
    } catch (error) {
      console.error('Delete shortlist error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while deleting shortlist' });
    }
  }
);

/**
 * POST /api/shortlists/:shortlistId/members
 * Add a member to a shortlist (organization only, owner only)
 */
router.post(
  '/:shortlistId/members',
  authenticateToken,
  requireOrganization,
  [
    param('shortlistId').isString().notEmpty().withMessage('Valid shortlist ID is required'),
    body('userId').isString().notEmpty().withMessage('Valid user ID is required'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const shortlistId = req.params.shortlistId;
      const { userId } = req.body;
      const orgUserId = req.user!.id;

      const shortlistCheck = await query(
        'SELECT id FROM shortlists WHERE id = $1 AND org_user_id = $2',
        [shortlistId, orgUserId]
      );

      if (shortlistCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Shortlist not found or access denied' });
      }

      const userCheck = await query(
        "SELECT id, role FROM users WHERE id = $1 AND role IN ('player', 'creator')",
        [userId]
      );

      if (userCheck.rows.length === 0) {
        return res.status(400).json({ error: 'User not found or not eligible for shortlists' });
      }

      const memberCheck = await query(
        'SELECT id FROM shortlist_members WHERE shortlist_id = $1 AND user_id = $2',
        [shortlistId, userId]
      );

      if (memberCheck.rows.length > 0) {
        return res.status(400).json({ error: 'User is already in this shortlist' });
      }

      const result = await query(
        `INSERT INTO shortlist_members (shortlist_id, user_id, added_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         RETURNING id, shortlist_id, user_id, added_at`,
        [shortlistId, userId]
      );

      const member = result.rows[0];

      res.status(201).json({
        member: {
          id: member.id,
          shortlistId: member.shortlist_id,
          userId: member.user_id,
          addedAt: member.added_at,
        },
      });
    } catch (error: any) {
      console.error('Add shortlist member error:', error);
      if (error.code === '23505') {
        return res.status(400).json({ error: 'User is already in this shortlist' });
      }
      res.status(500).json({ error: 'An unexpected error occurred while adding member to shortlist' });
    }
  }
);

/**
 * GET /api/shortlists/:shortlistId/members
 * Get all members of a shortlist with full profile data (organization only, owner only)
 * JOINs player_profiles and creator_profiles — no N+1 queries
 */
router.get(
  '/:shortlistId/members',
  authenticateToken,
  requireOrganization,
  [
    param('shortlistId').isString().notEmpty().withMessage('Valid shortlist ID is required'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const shortlistId = req.params.shortlistId;
      const orgUserId = req.user!.id;

      const shortlistCheck = await query(
        'SELECT id, name FROM shortlists WHERE id = $1 AND org_user_id = $2',
        [shortlistId, orgUserId]
      );

      if (shortlistCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Shortlist not found or access denied' });
      }

      // Single JOIN query — no N+1 calls
      const result = await query(
        `SELECT
           sm.id          AS member_id,
           sm.user_id,
           sm.added_at,
           u.id           AS u_id,
           u.name         AS u_name,
           u.email        AS u_email,
           u.role         AS u_role,
           pp.gamer_tag,
           pp.primary_game AS pp_primary_game,
           pp.region       AS pp_region,
           pp.rank         AS pp_rank,
           pp.avatar_url   AS pp_avatar_url,
           cp.creator_name,
           cp.primary_game AS cp_primary_game,
           cp.region       AS cp_region,
           cp.avatar_url   AS cp_avatar_url
         FROM shortlist_members sm
         JOIN users u ON sm.user_id = u.id
         LEFT JOIN player_profiles pp  ON pp.user_id  = u.id AND u.role = 'player'
         LEFT JOIN creator_profiles cp ON cp.user_id  = u.id AND u.role = 'creator'
         WHERE sm.shortlist_id = $1
         ORDER BY sm.added_at DESC`,
        [shortlistId]
      );

      const members = result.rows.map(row => {
        let profile: Record<string, any> | null = null;

        if (row.u_role === 'player') {
          profile = {
            gamerTag: row.gamer_tag,
            primaryGame: row.pp_primary_game,
            region: row.pp_region,
            rank: row.pp_rank,
            avatarUrl: row.pp_avatar_url,
          };
        } else if (row.u_role === 'creator') {
          profile = {
            creatorName: row.creator_name,
            primaryGame: row.cp_primary_game,
            region: row.cp_region,
            avatarUrl: row.cp_avatar_url,
          };
        }

        return {
          id: row.member_id,
          userId: row.user_id,
          addedAt: row.added_at,
          user: {
            id: row.u_id,
            name: row.u_name,
            email: row.u_email,
            role: row.u_role,
          },
          profile,
        };
      });

      res.json({
        shortlist: {
          id: shortlistId,
          name: shortlistCheck.rows[0].name,
        },
        members,
      });
    } catch (error) {
      console.error('Get shortlist members error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while retrieving shortlist members' });
    }
  }
);

/**
 * DELETE /api/shortlists/:shortlistId/members/:userId
 * Remove a member from a shortlist (organization only, owner only)
 */
router.delete(
  '/:shortlistId/members/:userId',
  authenticateToken,
  requireOrganization,
  [
    param('shortlistId').isString().notEmpty().withMessage('Valid shortlist ID is required'),
    param('userId').isString().notEmpty().withMessage('Valid user ID is required'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const shortlistId = req.params.shortlistId;
      const userId = req.params.userId;
      const orgUserId = req.user!.id;

      const shortlistCheck = await query(
        'SELECT id FROM shortlists WHERE id = $1 AND org_user_id = $2',
        [shortlistId, orgUserId]
      );

      if (shortlistCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Shortlist not found or access denied' });
      }

      const memberCheck = await query(
        'SELECT id FROM shortlist_members WHERE shortlist_id = $1 AND user_id = $2',
        [shortlistId, userId]
      );

      if (memberCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Member not found in this shortlist' });
      }

      await query(
        'DELETE FROM shortlist_members WHERE shortlist_id = $1 AND user_id = $2',
        [shortlistId, userId]
      );

      res.json({ success: true, message: 'Member removed from shortlist successfully' });
    } catch (error) {
      console.error('Remove shortlist member error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while removing member from shortlist' });
    }
  }
);

export default router;
