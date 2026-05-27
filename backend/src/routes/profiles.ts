import { Router, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { query } from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// ============================================================================
// URL VALIDATION HELPER
// ============================================================================

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// PLAYER PROFILE ENDPOINTS
// ============================================================================

/**
 * POST /player
 * Create a player profile for the authenticated user
 */
router.post(
  '/player',
  authenticateToken,
  [
    body('gamerTag').notEmpty().withMessage('Gamer tag is required'),
    body('region').optional().isString(),
    body('primaryGame').optional().isString(),
    body('games').optional().isArray(),
    body('roles').optional().isArray(),
    body('rank').optional().isString(),
    body('languages').optional().isArray(),
    body('tournamentHistory').optional().isString(),
    body('aboutMe').optional().isString(),
    body('lookingForTeam').optional().isBoolean(),
    body('avatarUrl').optional().isString(),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const {
      gamerTag,
      region,
      primaryGame,
      games,
      roles,
      rank,
      languages,
      tournamentHistory,
      aboutMe,
      lookingForTeam,
      avatarUrl,
    } = req.body;

    try {
      await query('BEGIN');

      const profileResult = await query(
        `INSERT INTO player_profiles (
          user_id, gamer_tag, region, primary_game, rank,
          tournament_history, about_me, looking_for_team, avatar_url,
          created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, user_id, gamer_tag, region, primary_game, rank,
                  tournament_history, about_me, looking_for_team, avatar_url,
                  created_at, updated_at`,
        [
          req.user.id,
          gamerTag,
          region || null,
          primaryGame || null,
          rank || null,
          tournamentHistory || null,
          aboutMe || null,
          lookingForTeam ?? false,
          avatarUrl || null,
        ]
      );

      const profile = profileResult.rows[0];
      const profileId = profile.id;

      // Insert into junction tables
      if (Array.isArray(games) && games.length > 0) {
        for (const game of games) {
          await query(
            'INSERT INTO player_games (player_profile_id, game) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, game]
          );
        }
      }

      if (Array.isArray(roles) && roles.length > 0) {
        for (const role of roles) {
          await query(
            'INSERT INTO player_roles (player_profile_id, role_name) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, role]
          );
        }
      }

      if (Array.isArray(languages) && languages.length > 0) {
        for (const language of languages) {
          await query(
            'INSERT INTO player_languages (player_profile_id, language) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, language]
          );
        }
      }

      // Set onboarding_complete on users table
      await query(
        'UPDATE users SET onboarding_complete = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [req.user.id]
      );

      await query('COMMIT');

      // Fetch the full profile with arrays
      const fullProfileResult = await query(
        `SELECT
          pp.id, pp.user_id, pp.gamer_tag, pp.region, pp.primary_game, pp.rank,
          pp.tournament_history, pp.about_me, pp.looking_for_team, pp.avatar_url,
          pp.created_at, pp.updated_at,
          COALESCE(array_agg(DISTINCT pg.game) FILTER (WHERE pg.game IS NOT NULL), '{}') AS games,
          COALESCE(array_agg(DISTINCT pr.role_name) FILTER (WHERE pr.role_name IS NOT NULL), '{}') AS roles,
          COALESCE(array_agg(DISTINCT pl.language) FILTER (WHERE pl.language IS NOT NULL), '{}') AS languages
        FROM player_profiles pp
        LEFT JOIN player_games pg ON pg.player_profile_id = pp.id
        LEFT JOIN player_roles pr ON pr.player_profile_id = pp.id
        LEFT JOIN player_languages pl ON pl.player_profile_id = pp.id
        WHERE pp.id = $1
        GROUP BY pp.id`,
        [profileId]
      );

      res.status(201).json(fullProfileResult.rows[0]);
    } catch (error) {
      await query('ROLLBACK');
      console.error('Error creating player profile:', error);
      res.status(500).json({ error: 'Failed to create player profile' });
    }
  }
);

/**
 * GET /player/:userId
 * Get a player profile by user ID
 */
router.get(
  '/player/:userId',
  [param('userId').isString().notEmpty()],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { userId } = req.params;

    try {
      const result = await query(
        `SELECT
          pp.id, pp.user_id, pp.gamer_tag, pp.region, pp.primary_game, pp.rank,
          pp.tournament_history, pp.about_me, pp.looking_for_team, pp.avatar_url,
          pp.created_at, pp.updated_at,
          COALESCE(array_agg(DISTINCT pg.game) FILTER (WHERE pg.game IS NOT NULL), '{}') AS games,
          COALESCE(array_agg(DISTINCT pr.role_name) FILTER (WHERE pr.role_name IS NOT NULL), '{}') AS roles,
          COALESCE(array_agg(DISTINCT pl.language) FILTER (WHERE pl.language IS NOT NULL), '{}') AS languages
        FROM player_profiles pp
        LEFT JOIN player_games pg ON pg.player_profile_id = pp.id
        LEFT JOIN player_roles pr ON pr.player_profile_id = pp.id
        LEFT JOIN player_languages pl ON pl.player_profile_id = pp.id
        WHERE pp.user_id = $1
        GROUP BY pp.id`,
        [userId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Player profile not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error fetching player profile:', error);
      res.status(500).json({ error: 'Failed to fetch player profile' });
    }
  }
);

/**
 * PUT /player/:userId
 * Update a player profile
 */
router.put(
  '/player/:userId',
  authenticateToken,
  [
    param('userId').isString().notEmpty(),
    body('gamerTag').optional().notEmpty().withMessage('Gamer tag cannot be empty'),
    body('region').optional().isString(),
    body('primaryGame').optional().isString(),
    body('games').optional().isArray(),
    body('roles').optional().isArray(),
    body('rank').optional().isString(),
    body('languages').optional().isArray(),
    body('tournamentHistory').optional().isString(),
    body('aboutMe').optional().isString(),
    body('lookingForTeam').optional().isBoolean(),
    body('avatarUrl').optional().isString(),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { userId } = req.params;

    if (req.user.id !== userId) {
      res.status(403).json({ error: 'Forbidden: You can only update your own profile' });
      return;
    }

    const {
      gamerTag,
      region,
      primaryGame,
      games,
      roles,
      rank,
      languages,
      tournamentHistory,
      aboutMe,
      lookingForTeam,
      avatarUrl,
    } = req.body;

    try {
      await query('BEGIN');

      // Build dynamic update query
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramCount = 1;

      if (gamerTag !== undefined) {
        updates.push(`gamer_tag = $${paramCount++}`);
        values.push(gamerTag);
      }
      if (region !== undefined) {
        updates.push(`region = $${paramCount++}`);
        values.push(region || null);
      }
      if (primaryGame !== undefined) {
        updates.push(`primary_game = $${paramCount++}`);
        values.push(primaryGame || null);
      }
      if (rank !== undefined) {
        updates.push(`rank = $${paramCount++}`);
        values.push(rank || null);
      }
      if (tournamentHistory !== undefined) {
        updates.push(`tournament_history = $${paramCount++}`);
        values.push(tournamentHistory || null);
      }
      if (aboutMe !== undefined) {
        updates.push(`about_me = $${paramCount++}`);
        values.push(aboutMe || null);
      }
      if (lookingForTeam !== undefined) {
        updates.push(`looking_for_team = $${paramCount++}`);
        values.push(lookingForTeam);
      }
      if (avatarUrl !== undefined) {
        updates.push(`avatar_url = $${paramCount++}`);
        values.push(avatarUrl || null);
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(userId);

      let profileId: string;

      if (updates.length > 1) {
        const updateResult = await query(
          `UPDATE player_profiles SET ${updates.join(', ')} WHERE user_id = $${paramCount} RETURNING id`,
          values
        );

        if (updateResult.rows.length === 0) {
          await query('ROLLBACK');
          res.status(404).json({ error: 'Player profile not found' });
          return;
        }

        profileId = updateResult.rows[0].id;
      } else {
        // No scalar fields to update, just get the profile id
        const profileResult = await query(
          'SELECT id FROM player_profiles WHERE user_id = $1',
          [userId]
        );

        if (profileResult.rows.length === 0) {
          await query('ROLLBACK');
          res.status(404).json({ error: 'Player profile not found' });
          return;
        }

        profileId = profileResult.rows[0].id;
      }

      // Update junction tables if provided
      if (Array.isArray(games)) {
        await query('DELETE FROM player_games WHERE player_profile_id = $1', [profileId]);
        for (const game of games) {
          await query(
            'INSERT INTO player_games (player_profile_id, game) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, game]
          );
        }
      }

      if (Array.isArray(roles)) {
        await query('DELETE FROM player_roles WHERE player_profile_id = $1', [profileId]);
        for (const role of roles) {
          await query(
            'INSERT INTO player_roles (player_profile_id, role_name) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, role]
          );
        }
      }

      if (Array.isArray(languages)) {
        await query('DELETE FROM player_languages WHERE player_profile_id = $1', [profileId]);
        for (const language of languages) {
          await query(
            'INSERT INTO player_languages (player_profile_id, language) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, language]
          );
        }
      }

      await query('COMMIT');

      // Fetch the full updated profile
      const fullProfileResult = await query(
        `SELECT
          pp.id, pp.user_id, pp.gamer_tag, pp.region, pp.primary_game, pp.rank,
          pp.tournament_history, pp.about_me, pp.looking_for_team, pp.avatar_url,
          pp.created_at, pp.updated_at,
          COALESCE(array_agg(DISTINCT pg.game) FILTER (WHERE pg.game IS NOT NULL), '{}') AS games,
          COALESCE(array_agg(DISTINCT pr.role_name) FILTER (WHERE pr.role_name IS NOT NULL), '{}') AS roles,
          COALESCE(array_agg(DISTINCT pl.language) FILTER (WHERE pl.language IS NOT NULL), '{}') AS languages
        FROM player_profiles pp
        LEFT JOIN player_games pg ON pg.player_profile_id = pp.id
        LEFT JOIN player_roles pr ON pr.player_profile_id = pp.id
        LEFT JOIN player_languages pl ON pl.player_profile_id = pp.id
        WHERE pp.id = $1
        GROUP BY pp.id`,
        [profileId]
      );

      res.json(fullProfileResult.rows[0]);
    } catch (error) {
      await query('ROLLBACK');
      console.error('Error updating player profile:', error);
      res.status(500).json({ error: 'Failed to update player profile' });
    }
  }
);

// ============================================================================
// CREATOR PROFILE ENDPOINTS
// ============================================================================

/**
 * POST /creator
 * Create a creator profile for the authenticated user
 */
router.post(
  '/creator',
  authenticateToken,
  [
    body('creatorName').notEmpty().withMessage('Creator name is required'),
    body('primaryGame').optional().isString(),
    body('contentTypes').optional().isArray(),
    body('youtubeUrl').optional().isString(),
    body('twitchUrl').optional().isString(),
    body('tiktokUrl').optional().isString(),
    body('youtubeFollowers').optional().isNumeric(),
    body('twitchFollowers').optional().isNumeric(),
    body('tiktokFollowers').optional().isNumeric(),
    body('aboutMe').optional().isString(),
    body('avatarUrl').optional().isString(),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const {
      creatorName,
      primaryGame,
      contentTypes,
      youtubeUrl,
      twitchUrl,
      tiktokUrl,
      youtubeFollowers,
      twitchFollowers,
      tiktokFollowers,
      aboutMe,
      avatarUrl,
    } = req.body;

    // Validate URLs if provided
    if (youtubeUrl && !isValidUrl(youtubeUrl)) {
      res.status(400).json({ error: 'Invalid YouTube URL format' });
      return;
    }
    if (twitchUrl && !isValidUrl(twitchUrl)) {
      res.status(400).json({ error: 'Invalid Twitch URL format' });
      return;
    }
    if (tiktokUrl && !isValidUrl(tiktokUrl)) {
      res.status(400).json({ error: 'Invalid TikTok URL format' });
      return;
    }

    try {
      await query('BEGIN');

      const profileResult = await query(
        `INSERT INTO creator_profiles (
          user_id, creator_name, primary_game, youtube_url, twitch_url, tiktok_url,
          youtube_followers, twitch_followers, tiktok_followers, about_me, avatar_url,
          created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, user_id, creator_name, primary_game, youtube_url, twitch_url, tiktok_url,
                  youtube_followers, twitch_followers, tiktok_followers, about_me, avatar_url,
                  created_at, updated_at`,
        [
          req.user.id,
          creatorName,
          primaryGame || null,
          youtubeUrl || null,
          twitchUrl || null,
          tiktokUrl || null,
          youtubeFollowers ?? 0,
          twitchFollowers ?? 0,
          tiktokFollowers ?? 0,
          aboutMe || null,
          avatarUrl || null,
        ]
      );

      const profile = profileResult.rows[0];
      const profileId = profile.id;

      // Insert into creator_content_types junction table
      if (Array.isArray(contentTypes) && contentTypes.length > 0) {
        for (const contentType of contentTypes) {
          await query(
            'INSERT INTO creator_content_types (creator_profile_id, content_type) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, contentType]
          );
        }
      }

      // Set onboarding_complete on users table
      await query(
        'UPDATE users SET onboarding_complete = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [req.user.id]
      );

      await query('COMMIT');

      // Fetch the full profile with arrays
      const fullProfileResult = await query(
        `SELECT
          cp.id, cp.user_id, cp.creator_name, cp.primary_game, cp.youtube_url, cp.twitch_url,
          cp.tiktok_url, cp.youtube_followers, cp.twitch_followers, cp.tiktok_followers,
          cp.about_me, cp.avatar_url, cp.created_at, cp.updated_at,
          COALESCE(array_agg(DISTINCT cct.content_type) FILTER (WHERE cct.content_type IS NOT NULL), '{}') AS "contentTypes"
        FROM creator_profiles cp
        LEFT JOIN creator_content_types cct ON cct.creator_profile_id = cp.id
        WHERE cp.id = $1
        GROUP BY cp.id`,
        [profileId]
      );

      res.status(201).json(fullProfileResult.rows[0]);
    } catch (error) {
      await query('ROLLBACK');
      console.error('Error creating creator profile:', error);
      res.status(500).json({ error: 'Failed to create creator profile' });
    }
  }
);

/**
 * GET /creator/:userId
 * Get a creator profile by user ID
 */
router.get(
  '/creator/:userId',
  [param('userId').isString().notEmpty()],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { userId } = req.params;

    try {
      const result = await query(
        `SELECT
          cp.id, cp.user_id, cp.creator_name, cp.primary_game, cp.youtube_url, cp.twitch_url,
          cp.tiktok_url, cp.youtube_followers, cp.twitch_followers, cp.tiktok_followers,
          cp.about_me, cp.avatar_url, cp.created_at, cp.updated_at,
          COALESCE(array_agg(DISTINCT cct.content_type) FILTER (WHERE cct.content_type IS NOT NULL), '{}') AS "contentTypes"
        FROM creator_profiles cp
        LEFT JOIN creator_content_types cct ON cct.creator_profile_id = cp.id
        WHERE cp.user_id = $1
        GROUP BY cp.id`,
        [userId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Creator profile not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error fetching creator profile:', error);
      res.status(500).json({ error: 'Failed to fetch creator profile' });
    }
  }
);

/**
 * PUT /creator/:userId
 * Update a creator profile
 */
router.put(
  '/creator/:userId',
  authenticateToken,
  [
    param('userId').isString().notEmpty(),
    body('creatorName').optional().notEmpty().withMessage('Creator name cannot be empty'),
    body('primaryGame').optional().isString(),
    body('contentTypes').optional().isArray(),
    body('youtubeUrl').optional().isString(),
    body('twitchUrl').optional().isString(),
    body('tiktokUrl').optional().isString(),
    body('youtubeFollowers').optional().isNumeric(),
    body('twitchFollowers').optional().isNumeric(),
    body('tiktokFollowers').optional().isNumeric(),
    body('aboutMe').optional().isString(),
    body('avatarUrl').optional().isString(),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { userId } = req.params;

    if (req.user.id !== userId) {
      res.status(403).json({ error: 'Forbidden: You can only update your own profile' });
      return;
    }

    const {
      creatorName,
      primaryGame,
      contentTypes,
      youtubeUrl,
      twitchUrl,
      tiktokUrl,
      youtubeFollowers,
      twitchFollowers,
      tiktokFollowers,
      aboutMe,
      avatarUrl,
    } = req.body;

    // Validate URLs if provided
    if (youtubeUrl && !isValidUrl(youtubeUrl)) {
      res.status(400).json({ error: 'Invalid YouTube URL format' });
      return;
    }
    if (twitchUrl && !isValidUrl(twitchUrl)) {
      res.status(400).json({ error: 'Invalid Twitch URL format' });
      return;
    }
    if (tiktokUrl && !isValidUrl(tiktokUrl)) {
      res.status(400).json({ error: 'Invalid TikTok URL format' });
      return;
    }

    try {
      await query('BEGIN');

      const updates: string[] = [];
      const values: unknown[] = [];
      let paramCount = 1;

      if (creatorName !== undefined) {
        updates.push(`creator_name = $${paramCount++}`);
        values.push(creatorName);
      }
      if (primaryGame !== undefined) {
        updates.push(`primary_game = $${paramCount++}`);
        values.push(primaryGame || null);
      }
      if (youtubeUrl !== undefined) {
        updates.push(`youtube_url = $${paramCount++}`);
        values.push(youtubeUrl || null);
      }
      if (twitchUrl !== undefined) {
        updates.push(`twitch_url = $${paramCount++}`);
        values.push(twitchUrl || null);
      }
      if (tiktokUrl !== undefined) {
        updates.push(`tiktok_url = $${paramCount++}`);
        values.push(tiktokUrl || null);
      }
      if (youtubeFollowers !== undefined) {
        updates.push(`youtube_followers = $${paramCount++}`);
        values.push(youtubeFollowers);
      }
      if (twitchFollowers !== undefined) {
        updates.push(`twitch_followers = $${paramCount++}`);
        values.push(twitchFollowers);
      }
      if (tiktokFollowers !== undefined) {
        updates.push(`tiktok_followers = $${paramCount++}`);
        values.push(tiktokFollowers);
      }
      if (aboutMe !== undefined) {
        updates.push(`about_me = $${paramCount++}`);
        values.push(aboutMe || null);
      }
      if (avatarUrl !== undefined) {
        updates.push(`avatar_url = $${paramCount++}`);
        values.push(avatarUrl || null);
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(userId);

      let profileId: string;

      if (updates.length > 1) {
        const updateResult = await query(
          `UPDATE creator_profiles SET ${updates.join(', ')} WHERE user_id = $${paramCount} RETURNING id`,
          values
        );

        if (updateResult.rows.length === 0) {
          await query('ROLLBACK');
          res.status(404).json({ error: 'Creator profile not found' });
          return;
        }

        profileId = updateResult.rows[0].id;
      } else {
        const profileResult = await query(
          'SELECT id FROM creator_profiles WHERE user_id = $1',
          [userId]
        );

        if (profileResult.rows.length === 0) {
          await query('ROLLBACK');
          res.status(404).json({ error: 'Creator profile not found' });
          return;
        }

        profileId = profileResult.rows[0].id;
      }

      // Update content types junction table if provided
      if (Array.isArray(contentTypes)) {
        await query('DELETE FROM creator_content_types WHERE creator_profile_id = $1', [profileId]);
        for (const contentType of contentTypes) {
          await query(
            'INSERT INTO creator_content_types (creator_profile_id, content_type) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [profileId, contentType]
          );
        }
      }

      await query('COMMIT');

      // Fetch the full updated profile
      const fullProfileResult = await query(
        `SELECT
          cp.id, cp.user_id, cp.creator_name, cp.primary_game, cp.youtube_url, cp.twitch_url,
          cp.tiktok_url, cp.youtube_followers, cp.twitch_followers, cp.tiktok_followers,
          cp.about_me, cp.avatar_url, cp.created_at, cp.updated_at,
          COALESCE(array_agg(DISTINCT cct.content_type) FILTER (WHERE cct.content_type IS NOT NULL), '{}') AS "contentTypes"
        FROM creator_profiles cp
        LEFT JOIN creator_content_types cct ON cct.creator_profile_id = cp.id
        WHERE cp.id = $1
        GROUP BY cp.id`,
        [profileId]
      );

      res.json(fullProfileResult.rows[0]);
    } catch (error) {
      await query('ROLLBACK');
      console.error('Error updating creator profile:', error);
      res.status(500).json({ error: 'Failed to update creator profile' });
    }
  }
);

// ============================================================================
// ORGANIZATION PROFILE ENDPOINTS
// ============================================================================

/**
 * POST /organization
 * Create an organization profile for the authenticated user
 */
router.post(
  '/organization',
  authenticateToken,
  [
    body('orgName').notEmpty().withMessage('Organization name is required'),
    body('logoUrl').optional().isString(),
    body('region').optional().isString(),
    body('games').optional().isString(),
    body('description').optional().isString(),
    body('websiteUrl').optional().isString(),
    body('contactEmail').optional().isEmail().withMessage('Invalid contact email'),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const {
      orgName,
      logoUrl,
      region,
      games,
      description,
      websiteUrl,
      contactEmail,
    } = req.body;

    try {
      await query('BEGIN');

      const profileResult = await query(
        `INSERT INTO organization_profiles (
          user_id, org_name, logo_url, region, games, description, website_url, contact_email,
          created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, user_id, org_name, logo_url, region, games, description, website_url,
                  contact_email, created_at, updated_at`,
        [
          req.user.id,
          orgName,
          logoUrl || null,
          region || null,
          games || null,
          description || null,
          websiteUrl || null,
          contactEmail || null,
        ]
      );

      // Set onboarding_complete on users table
      await query(
        'UPDATE users SET onboarding_complete = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [req.user.id]
      );

      await query('COMMIT');

      res.status(201).json(profileResult.rows[0]);
    } catch (error) {
      await query('ROLLBACK');
      console.error('Error creating organization profile:', error);
      res.status(500).json({ error: 'Failed to create organization profile' });
    }
  }
);

/**
 * GET /organization/:userId
 * Get an organization profile by user ID
 */
router.get(
  '/organization/:userId',
  [param('userId').isString().notEmpty()],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { userId } = req.params;

    try {
      const result = await query(
        `SELECT id, user_id, org_name, logo_url, region, games, description, website_url,
                contact_email, created_at, updated_at
         FROM organization_profiles
         WHERE user_id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Organization profile not found' });
        return;
      }

      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error fetching organization profile:', error);
      res.status(500).json({ error: 'Failed to fetch organization profile' });
    }
  }
);

/**
 * PUT /organization/:userId
 * Update an organization profile
 */
router.put(
  '/organization/:userId',
  authenticateToken,
  [
    param('userId').isString().notEmpty(),
    body('orgName').optional().notEmpty().withMessage('Organization name cannot be empty'),
    body('logoUrl').optional().isString(),
    body('region').optional().isString(),
    body('games').optional().isString(),
    body('description').optional().isString(),
    body('websiteUrl').optional().isString(),
    body('contactEmail').optional().isEmail().withMessage('Invalid contact email'),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { userId } = req.params;

    if (req.user.id !== userId) {
      res.status(403).json({ error: 'Forbidden: You can only update your own profile' });
      return;
    }

    const {
      orgName,
      logoUrl,
      region,
      games,
      description,
      websiteUrl,
      contactEmail,
    } = req.body;

    try {
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramCount = 1;

      if (orgName !== undefined) {
        updates.push(`org_name = $${paramCount++}`);
        values.push(orgName);
      }
      if (logoUrl !== undefined) {
        updates.push(`logo_url = $${paramCount++}`);
        values.push(logoUrl || null);
      }
      if (region !== undefined) {
        updates.push(`region = $${paramCount++}`);
        values.push(region || null);
      }
      if (games !== undefined) {
        updates.push(`games = $${paramCount++}`);
        values.push(games || null);
      }
      if (description !== undefined) {
        updates.push(`description = $${paramCount++}`);
        values.push(description || null);
      }
      if (websiteUrl !== undefined) {
        updates.push(`website_url = $${paramCount++}`);
        values.push(websiteUrl || null);
      }
      if (contactEmail !== undefined) {
        updates.push(`contact_email = $${paramCount++}`);
        values.push(contactEmail || null);
      }

      if (updates.length === 0) {
        // Nothing to update, just return the current profile
        const currentResult = await query(
          `SELECT id, user_id, org_name, logo_url, region, games, description, website_url,
                  contact_email, created_at, updated_at
           FROM organization_profiles WHERE user_id = $1`,
          [userId]
        );

        if (currentResult.rows.length === 0) {
          res.status(404).json({ error: 'Organization profile not found' });
          return;
        }

        res.json(currentResult.rows[0]);
        return;
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(userId);

      const updateResult = await query(
        `UPDATE organization_profiles SET ${updates.join(', ')} WHERE user_id = $${paramCount}
         RETURNING id, user_id, org_name, logo_url, region, games, description, website_url,
                   contact_email, created_at, updated_at`,
        values
      );

      if (updateResult.rows.length === 0) {
        res.status(404).json({ error: 'Organization profile not found' });
        return;
      }

      res.json(updateResult.rows[0]);
    } catch (error) {
      console.error('Error updating organization profile:', error);
      res.status(500).json({ error: 'Failed to update organization profile' });
    }
  }
);

// ============================================================================
// PORTFOLIO ITEM ENDPOINTS
// ============================================================================

/**
 * POST /portfolio
 * Create a portfolio item for the authenticated user
 */
router.post(
  '/portfolio',
  authenticateToken,
  [
    body('type').isIn(['video', 'image']).withMessage('Type must be video or image'),
    body('title').notEmpty().withMessage('Title is required'),
    body('description').optional().isString(),
    body('mediaUrl').notEmpty().withMessage('Media URL is required'),
    body('game').optional().isString(),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { type, title, description, mediaUrl, game } = req.body;

    if (!isValidUrl(mediaUrl)) {
      res.status(400).json({ error: 'Invalid media URL format' });
      return;
    }

    try {
      const result = await query(
        `INSERT INTO portfolio_items (
          user_id, type, title, description, media_url, game, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, user_id, type, title, description, media_url, game, created_at, updated_at`,
        [req.user.id, type, title, description || null, mediaUrl, game || null]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error('Error creating portfolio item:', error);
      res.status(500).json({ error: 'Failed to create portfolio item' });
    }
  }
);

/**
 * GET /portfolio/user/:userId
 * Get all portfolio items for a user
 */
router.get(
  '/portfolio/user/:userId',
  [param('userId').isString().notEmpty()],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { userId } = req.params;

    try {
      const result = await query(
        `SELECT id, user_id, type, title, description, media_url, game, created_at, updated_at
         FROM portfolio_items
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
      );

      res.json(result.rows);
    } catch (error) {
      console.error('Error fetching portfolio items:', error);
      res.status(500).json({ error: 'Failed to fetch portfolio items' });
    }
  }
);

/**
 * PUT /portfolio/:itemId
 * Update a portfolio item
 */
router.put(
  '/portfolio/:itemId',
  authenticateToken,
  [
    param('itemId').isString().notEmpty(),
    body('type').optional().isIn(['video', 'image']).withMessage('Type must be video or image'),
    body('title').optional().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().isString(),
    body('mediaUrl').optional().isString(),
    body('game').optional().isString(),
  ],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { itemId } = req.params;

    // Check ownership
    const ownerCheck = await query(
      'SELECT user_id FROM portfolio_items WHERE id = $1',
      [itemId]
    );

    if (ownerCheck.rows.length === 0) {
      res.status(404).json({ error: 'Portfolio item not found' });
      return;
    }

    if (req.user.id !== ownerCheck.rows[0].user_id) {
      res.status(403).json({ error: 'Forbidden: You can only update your own portfolio items' });
      return;
    }

    const { type, title, description, mediaUrl, game } = req.body;

    if (mediaUrl && !isValidUrl(mediaUrl)) {
      res.status(400).json({ error: 'Invalid media URL format' });
      return;
    }

    try {
      const updates: string[] = [];
      const values: unknown[] = [];
      let paramCount = 1;

      if (type !== undefined) {
        updates.push(`type = $${paramCount++}`);
        values.push(type);
      }
      if (title !== undefined) {
        updates.push(`title = $${paramCount++}`);
        values.push(title);
      }
      if (description !== undefined) {
        updates.push(`description = $${paramCount++}`);
        values.push(description || null);
      }
      if (mediaUrl !== undefined) {
        updates.push(`media_url = $${paramCount++}`);
        values.push(mediaUrl);
      }
      if (game !== undefined) {
        updates.push(`game = $${paramCount++}`);
        values.push(game || null);
      }

      if (updates.length === 0) {
        const currentResult = await query(
          'SELECT id, user_id, type, title, description, media_url, game, created_at, updated_at FROM portfolio_items WHERE id = $1',
          [itemId]
        );
        res.json(currentResult.rows[0]);
        return;
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(itemId);

      const updateResult = await query(
        `UPDATE portfolio_items SET ${updates.join(', ')} WHERE id = $${paramCount}
         RETURNING id, user_id, type, title, description, media_url, game, created_at, updated_at`,
        values
      );

      res.json(updateResult.rows[0]);
    } catch (error) {
      console.error('Error updating portfolio item:', error);
      res.status(500).json({ error: 'Failed to update portfolio item' });
    }
  }
);

/**
 * DELETE /portfolio/:itemId
 * Delete a portfolio item
 */
router.delete(
  '/portfolio/:itemId',
  authenticateToken,
  [param('itemId').isString().notEmpty()],
  async (req: AuthRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { itemId } = req.params;

    try {
      // Check ownership
      const ownerCheck = await query(
        'SELECT user_id FROM portfolio_items WHERE id = $1',
        [itemId]
      );

      if (ownerCheck.rows.length === 0) {
        res.status(404).json({ error: 'Portfolio item not found' });
        return;
      }

      if (req.user.id !== ownerCheck.rows[0].user_id) {
        res.status(403).json({ error: 'Forbidden: You can only delete your own portfolio items' });
        return;
      }

      await query('DELETE FROM portfolio_items WHERE id = $1', [itemId]);

      res.status(204).send();
    } catch (error) {
      console.error('Error deleting portfolio item:', error);
      res.status(500).json({ error: 'Failed to delete portfolio item' });
    }
  }
);

export default router;
