import express from 'express';
import { query } from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

/**
 * GET /api/search/talent
 * Search for players and creators. Organization role only.
 * Supports full-text search via ?q= and exact-match filters.
 * Always paginated: LIMIT 20 OFFSET n.
 */
router.get('/talent', authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (req.user?.role !== 'organization') {
      return res.status(403).json({
        error: 'Access denied. Only organizations can access talent search.',
      });
    }

    const { roleType, game, region, rank, lookingForTeam, q } = req.query;
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;

    const queryParams: unknown[] = [];
    let paramIndex = 1;

    let baseQuery = `
      SELECT
        u.id as user_id,
        u.name,
        u.role,
        CASE
          WHEN u.role = 'player' THEN pp.gamer_tag
          WHEN u.role = 'creator' THEN cp.creator_name
        END as display_name,
        CASE
          WHEN u.role = 'player' THEN pp.primary_game
          WHEN u.role = 'creator' THEN cp.primary_game
        END as main_game,
        CASE
          WHEN u.role = 'player' THEN pp.region
          ELSE NULL
        END as region,
        CASE
          WHEN u.role = 'player' THEN pp.rank
          ELSE NULL
        END as rank,
        CASE
          WHEN u.role = 'player' THEN pp.about_me
          WHEN u.role = 'creator' THEN cp.about_me
        END as summary,
        CASE
          WHEN u.role = 'player' THEN pp.looking_for_team
          ELSE NULL
        END as looking_for_team,
        CASE
          WHEN u.role = 'player' THEN pp.avatar_url
          WHEN u.role = 'creator' THEN cp.avatar_url
        END as avatar_url
      FROM users u
      LEFT JOIN player_profiles pp ON u.id = pp.user_id AND u.role = 'player'
      LEFT JOIN creator_profiles cp ON u.id = cp.user_id AND u.role = 'creator'
      WHERE u.role IN ('player', 'creator')
    `;

    if (roleType) {
      baseQuery += ` AND u.role = $${paramIndex}`;
      queryParams.push(roleType);
      paramIndex++;
    }

    if (game) {
      // Use junction table for player game filter; ILIKE for creator primary_game
      baseQuery += ` AND (
        (u.role = 'player' AND EXISTS (
          SELECT 1 FROM player_games pg
          WHERE pg.player_profile_id = pp.id AND pg.game ILIKE $${paramIndex}
        )) OR
        (u.role = 'player' AND pp.primary_game ILIKE $${paramIndex}) OR
        (u.role = 'creator' AND cp.primary_game ILIKE $${paramIndex})
      )`;
      queryParams.push(`%${game}%`);
      paramIndex++;
    }

    if (region) {
      baseQuery += ` AND u.role = 'player' AND pp.region = $${paramIndex}`;
      queryParams.push(region);
      paramIndex++;
    }

    if (rank) {
      baseQuery += ` AND u.role = 'player' AND pp.rank ILIKE $${paramIndex}`;
      queryParams.push(`%${rank}%`);
      paramIndex++;
    }

    if (lookingForTeam !== undefined) {
      const isLookingForTeam = lookingForTeam === 'true';
      baseQuery += ` AND u.role = 'player' AND pp.looking_for_team = $${paramIndex}`;
      queryParams.push(isLookingForTeam);
      paramIndex++;
    }

    // Full-text search on player_profiles.search_vector
    if (q && typeof q === 'string' && q.trim()) {
      baseQuery += ` AND (
        (u.role = 'player' AND pp.search_vector @@ plainto_tsquery('english', $${paramIndex})) OR
        (u.role = 'creator' AND (cp.creator_name ILIKE $${paramIndex + 1} OR cp.about_me ILIKE $${paramIndex + 1}))
      )`;
      queryParams.push(q.trim());
      queryParams.push(`%${q.trim()}%`);
      paramIndex += 2;
    }

    baseQuery += ` ORDER BY u.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const result = await query(baseQuery, queryParams);

    const results = result.rows.map(row => ({
      userId: row.user_id,
      name: row.name,
      role: row.role,
      displayName: row.display_name,
      mainGame: row.main_game,
      region: row.region,
      rank: row.rank,
      summary: row.summary
        ? row.summary.substring(0, 150) + (row.summary.length > 150 ? '...' : '')
        : null,
      lookingForTeam: row.looking_for_team,
      avatarUrl: row.avatar_url,
    }));

    res.json({ results, page, limit });
  } catch (error) {
    console.error('Talent search error:', error);
    res.status(500).json({ error: 'Failed to search talent' });
  }
});

export default router;
