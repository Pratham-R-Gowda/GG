import { Router, Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { query as dbQuery } from '../db';
import { Post } from '../types';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

/**
 * POST /api/posts
 * Create a new post (update or recruitment type)
 */
router.post(
  '/',
  authenticateToken,
  [
    body('type').isIn(['update', 'recruitment']).withMessage('Type must be either "update" or "recruitment"'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('body').trim().notEmpty().withMessage('Body is required'),
    body('mediaUrl').optional().isURL().withMessage('Media URL must be a valid URL'),
    body('targetRole').optional().isIn(['player', 'creator']).withMessage('Target role must be "player" or "creator"'),
    body('game').optional().trim().notEmpty().withMessage('Game cannot be empty if provided'),
    body('region').optional().trim().notEmpty().withMessage('Region cannot be empty if provided'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const { type, title, body, mediaUrl, targetRole, game, region } = req.body;

      // Role-based validation
      if (type === 'recruitment' && req.user.role !== 'organization') {
        return res.status(403).json({ error: 'Only organizations can create recruitment posts' });
      }

      if (type === 'update' && !['player', 'creator'].includes(req.user.role)) {
        return res.status(403).json({ error: 'Only players and creators can create update posts' });
      }

      // Additional validation for recruitment posts
      if (type === 'recruitment') {
        if (!targetRole) {
          return res.status(400).json({ error: 'Target role is required for recruitment posts' });
        }
        if (!game) {
          return res.status(400).json({ error: 'Game is required for recruitment posts' });
        }
        if (!region) {
          return res.status(400).json({ error: 'Region is required for recruitment posts' });
        }
      }

      // Create post
      const result = await dbQuery(
        `INSERT INTO posts (author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         RETURNING id, author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at`,
        [req.user.id, type, title, body, mediaUrl || null, targetRole || null, game || null, region || null]
      );

      const post = result.rows[0];

      res.status(201).json({
        post: {
          id: post.id,
          authorId: post.author_id,
          type: post.type,
          title: post.title,
          body: post.body,
          mediaUrl: post.media_url,
          targetRole: post.target_role,
          game: post.game,
          region: post.region,
          createdAt: post.created_at,
          updatedAt: post.updated_at,
        },
      });
    } catch (error) {
      console.error('Create post error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while creating the post' });
    }
  }
);

/**
 * GET /api/posts/feed
 * Get paginated feed of all posts ordered by creation date (newest first)
 */
router.get(
  '/feed',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  ],
  async (req: Request, res: Response) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const offset = (page - 1) * limit;

      // Get posts with author information
      const result = await dbQuery(
        `SELECT 
           p.id, p.author_id, p.type, p.title, p.body, p.media_url, p.target_role, p.game, p.region, p.created_at, p.updated_at,
           u.name as author_name, u.role as author_role
         FROM posts p
         JOIN users u ON p.author_id = u.id
         ORDER BY p.created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      // Get total count for pagination
      const countResult = await dbQuery('SELECT COUNT(*) FROM posts');
      const totalPosts = parseInt(countResult.rows[0].count);
      const totalPages = Math.ceil(totalPosts / limit);

      const posts = result.rows.map(row => ({
        id: row.id,
        authorId: row.author_id,
        type: row.type,
        title: row.title,
        body: row.body,
        mediaUrl: row.media_url,
        targetRole: row.target_role,
        game: row.game,
        region: row.region,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        author: {
          name: row.author_name,
          role: row.author_role,
        },
      }));

      res.json({
        posts,
        pagination: {
          page,
          limit,
          totalPages,
          totalPosts,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error('Get feed error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while fetching the feed' });
    }
  }
);

/**
 * GET /api/posts/user/:userId
 * Get all posts by a specific user
 */
router.get(
  '/user/:userId',
  [
    param('userId').isString().notEmpty().withMessage('User ID must be a valid UUID'),
  ],
  async (req: Request, res: Response) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      const userId = req.params.userId;

      // Check if user exists
      const userResult = await dbQuery(
        'SELECT id, name, role FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = userResult.rows[0];

      // Get user's posts
      const result = await dbQuery(
        `SELECT id, author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at
         FROM posts
         WHERE author_id = $1
         ORDER BY created_at DESC`,
        [userId]
      );

      const posts = result.rows.map(row => ({
        id: row.id,
        authorId: row.author_id,
        type: row.type,
        title: row.title,
        body: row.body,
        mediaUrl: row.media_url,
        targetRole: row.target_role,
        game: row.game,
        region: row.region,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      res.json({
        posts,
        user: {
          id: user.id,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error) {
      console.error('Get user posts error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while fetching user posts' });
    }
  }
);

/**
 * PUT /api/posts/:postId
 * Update an existing post (only by the author)
 */
router.put(
  '/:postId',
  authenticateToken,
  [
    param('postId').isString().notEmpty().withMessage('Post ID must be a valid UUID'),
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty if provided'),
    body('body').optional().trim().notEmpty().withMessage('Body cannot be empty if provided'),
    body('mediaUrl').optional().isURL().withMessage('Media URL must be a valid URL'),
    body('targetRole').optional().isIn(['player', 'creator']).withMessage('Target role must be "player" or "creator"'),
    body('game').optional().trim().notEmpty().withMessage('Game cannot be empty if provided'),
    body('region').optional().trim().notEmpty().withMessage('Region cannot be empty if provided'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const postId = req.params.postId;

      // Check if post exists and user is the author
      const postResult = await dbQuery(
        'SELECT id, author_id, type FROM posts WHERE id = $1',
        [postId]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const post = postResult.rows[0];

      if (post.author_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own posts' });
      }

      const { title, body, mediaUrl, targetRole, game, region } = req.body;

      // Build update query dynamically based on provided fields
      const updateFields = [];
      const updateValues = [];
      let paramCount = 1;

      if (title !== undefined) {
        updateFields.push(`title = $${paramCount}`);
        updateValues.push(title);
        paramCount++;
      }

      if (body !== undefined) {
        updateFields.push(`body = $${paramCount}`);
        updateValues.push(body);
        paramCount++;
      }

      if (mediaUrl !== undefined) {
        updateFields.push(`media_url = $${paramCount}`);
        updateValues.push(mediaUrl || null);
        paramCount++;
      }

      if (targetRole !== undefined) {
        updateFields.push(`target_role = $${paramCount}`);
        updateValues.push(targetRole || null);
        paramCount++;
      }

      if (game !== undefined) {
        updateFields.push(`game = $${paramCount}`);
        updateValues.push(game || null);
        paramCount++;
      }

      if (region !== undefined) {
        updateFields.push(`region = $${paramCount}`);
        updateValues.push(region || null);
        paramCount++;
      }

      if (updateFields.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      // Add updated_at and postId to the query
      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(postId);

      const updateQuery = `
        UPDATE posts 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at
      `;

      const result = await dbQuery(updateQuery, updateValues);
      const updatedPost = result.rows[0];

      res.json({
        post: {
          id: updatedPost.id,
          authorId: updatedPost.author_id,
          type: updatedPost.type,
          title: updatedPost.title,
          body: updatedPost.body,
          mediaUrl: updatedPost.media_url,
          targetRole: updatedPost.target_role,
          game: updatedPost.game,
          region: updatedPost.region,
          createdAt: updatedPost.created_at,
          updatedAt: updatedPost.updated_at,
        },
      });
    } catch (error) {
      console.error('Update post error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while updating the post' });
    }
  }
);

/**
 * DELETE /api/posts/:postId
 * Delete a post (only by the author)
 */
router.delete(
  '/:postId',
  authenticateToken,
  [
    param('postId').isString().notEmpty().withMessage('Post ID must be a valid UUID'),
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validation failed', details: errors.array() });
      }

      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      const postId = req.params.postId;

      // Check if post exists and user is the author
      const postResult = await dbQuery(
        'SELECT id, author_id FROM posts WHERE id = $1',
        [postId]
      );

      if (postResult.rows.length === 0) {
        return res.status(404).json({ error: 'Post not found' });
      }

      const post = postResult.rows[0];

      if (post.author_id !== req.user.id) {
        return res.status(403).json({ error: 'You can only delete your own posts' });
      }

      // Delete the post
      await dbQuery('DELETE FROM posts WHERE id = $1', [postId]);

      res.json({ success: true, message: 'Post deleted successfully' });
    } catch (error) {
      console.error('Delete post error:', error);
      res.status(500).json({ error: 'An unexpected error occurred while deleting the post' });
    }
  }
);

export default router;
