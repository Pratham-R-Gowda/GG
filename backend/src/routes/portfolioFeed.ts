import { Router, Request, Response } from 'express';
import { query as dbQuery } from '../db';

const router = Router();

/**
 * GET /api/portfolio/feed
 * Returns portfolio items from all users, paginated, ordered by created_at DESC
 */
router.get('/feed', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const offset = (page - 1) * limit;

    const result = await dbQuery(
      `SELECT pi.id, pi.user_id, pi.type, pi.title, pi.description, pi.media_url, pi.game,
              pi.created_at, pi.updated_at,
              u.name as author_name, u.role as author_role
       FROM portfolio_items pi
       JOIN users u ON pi.user_id = u.id
       ORDER BY pi.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await dbQuery('SELECT COUNT(*) FROM portfolio_items');
    const total = parseInt(countResult.rows[0].count);

    const items = result.rows.map(row => ({
      id: row.id,
      userId: row.user_id,
      type: row.type,
      title: row.title,
      description: row.description,
      mediaUrl: row.media_url,
      game: row.game,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      author: {
        name: row.author_name,
        role: row.author_role,
      },
    }));

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Portfolio feed error:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio feed' });
  }
});

export default router;
