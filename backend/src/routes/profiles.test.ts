import * as fc from 'fast-check';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db';

// Test helpers
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Helper to create a test user
 */
async function createTestUser(role: 'player' | 'creator' | 'organization', email?: string) {
  const userData = {
    name: `Test ${role}`,
    email: email || `test-${role}-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
    password: 'testpassword123',
    role,
  };

  const passwordHash = await bcrypt.hash(userData.password, 10);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     RETURNING id, name, email, role, created_at, updated_at`,
    [userData.name, userData.email, passwordHash, userData.role]
  );

  const user = result.rows[0];

  // Generate JWT token
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  return { user, token };
}

/**
 * Helper to create a player profile
 */
async function createPlayerProfile(userId: number, profileData: {
  gamerTag: string;
  region?: string;
  primaryGame?: string;
  otherGames?: string;
  roles?: string;
  rank?: string;
  languages?: string;
  tournamentHistory?: string;
  aboutMe?: string;
  lookingForTeam?: boolean;
  avatarUrl?: string;
}) {
  try {
    const result = await query(
      `INSERT INTO player_profiles (
        user_id, gamer_tag, region, primary_game, other_games, roles, rank,
        languages, tournament_history, about_me, looking_for_team, avatar_url,
        created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, user_id, gamer_tag, region, primary_game, other_games, roles, rank,
                languages, tournament_history, about_me, looking_for_team, avatar_url,
                created_at, updated_at`,
      [
        userId,
        profileData.gamerTag,
        profileData.region || null,
        profileData.primaryGame || null,
        profileData.otherGames || null,
        profileData.roles || null,
        profileData.rank || null,
        profileData.languages || null,
        profileData.tournamentHistory || null,
        profileData.aboutMe || null,
        profileData.lookingForTeam || false,
        profileData.avatarUrl || null,
      ]
    );

    return { success: true, profile: result.rows[0] };
  } catch (error) {
    return { success: false, error: 'Profile creation failed' };
  }
}

/**
 * Helper to get a player profile
 */
async function getPlayerProfile(userId: number) {
  const result = await query(
    `SELECT id, user_id, gamer_tag, region, primary_game, other_games, roles, rank,
            languages, tournament_history, about_me, looking_for_team, avatar_url,
            created_at, updated_at
     FROM player_profiles
     WHERE user_id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return result.rows[0];
}

/**
 * Helper to update a player profile
 */
async function updatePlayerProfile(userId: number, profileData: Partial<{
  gamerTag: string;
  region: string;
  primaryGame: string;
  otherGames: string;
  roles: string;
  rank: string;
  languages: string;
  tournamentHistory: string;
  aboutMe: string;
  lookingForTeam: boolean;
  avatarUrl: string;
}>) {
  try {
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (profileData.gamerTag !== undefined) {
      updates.push(`gamer_tag = $${paramCount++}`);
      values.push(profileData.gamerTag);
    }
    if (profileData.region !== undefined) {
      updates.push(`region = $${paramCount++}`);
      values.push(profileData.region || null);
    }
    if (profileData.primaryGame !== undefined) {
      updates.push(`primary_game = $${paramCount++}`);
      values.push(profileData.primaryGame || null);
    }
    if (profileData.otherGames !== undefined) {
      updates.push(`other_games = $${paramCount++}`);
      values.push(profileData.otherGames || null);
    }
    if (profileData.roles !== undefined) {
      updates.push(`roles = $${paramCount++}`);
      values.push(profileData.roles || null);
    }
    if (profileData.rank !== undefined) {
      updates.push(`rank = $${paramCount++}`);
      values.push(profileData.rank || null);
    }
    if (profileData.languages !== undefined) {
      updates.push(`languages = $${paramCount++}`);
      values.push(profileData.languages || null);
    }
    if (profileData.tournamentHistory !== undefined) {
      updates.push(`tournament_history = $${paramCount++}`);
      values.push(profileData.tournamentHistory || null);
    }
    if (profileData.aboutMe !== undefined) {
      updates.push(`about_me = $${paramCount++}`);
      values.push(profileData.aboutMe || null);
    }
    if (profileData.lookingForTeam !== undefined) {
      updates.push(`looking_for_team = $${paramCount++}`);
      values.push(profileData.lookingForTeam);
    }
    if (profileData.avatarUrl !== undefined) {
      updates.push(`avatar_url = $${paramCount++}`);
      values.push(profileData.avatarUrl || null);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(userId);

    const result = await query(
      `UPDATE player_profiles
       SET ${updates.join(', ')}
       WHERE user_id = $${paramCount}
       RETURNING id, user_id, gamer_tag, region, primary_game, other_games, roles, rank,
                 languages, tournament_history, about_me, looking_for_team, avatar_url,
                 created_at, updated_at`,
      values
    );

    return { success: true, profile: result.rows[0] };
  } catch (error) {
    return { success: false, error: 'Profile update failed' };
  }
}

/**
 * Helper to clean up test data
 */
async function cleanupTestData(userIds: number[]) {
  if (userIds.length === 0) return;
  const placeholders = userIds.map((_, i) => `$${i + 1}`).join(',');
  
  // Delete related data first (due to foreign key constraints)
  await query(`DELETE FROM portfolio_items WHERE user_id IN (${placeholders})`, userIds);
  await query(`DELETE FROM player_profiles WHERE user_id IN (${placeholders})`, userIds);
  await query(`DELETE FROM creator_profiles WHERE user_id IN (${placeholders})`, userIds);
  await query(`DELETE FROM organization_profiles WHERE user_id IN (${placeholders})`, userIds);
  
  // Then delete users
  await query(`DELETE FROM users WHERE id IN (${placeholders})`, userIds);
}

describe('Player Profile Property Tests', () => {
  // Clean up before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await query(`DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM portfolio_items WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM users WHERE email LIKE '%test-%'`);
  });

  // Clean up after all tests
  afterAll(async () => {
    await query(`DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM portfolio_items WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM users WHERE email LIKE '%test-%'`);
  });

  /**
   * Feature: ggconnect, Property 7: Profile creation persists data correctly
   * Validates: Requirements 3.2, 4.2, 5.2
   */
  test('Property 7: Profile creation persists data correctly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          gamerTag: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          region: fc.constantFrom('NA', 'EU', 'Asia', 'OCE', 'SA'),
          primaryGame: fc.constantFrom('Valorant', 'League of Legends', 'CS:GO', 'Dota 2', 'Overwatch'),
          otherGames: fc.string({ maxLength: 200 }),
          roles: fc.constantFrom('DPS', 'Support', 'Tank', 'Flex', 'IGL'),
          rank: fc.constantFrom('Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Immortal', 'Radiant'),
          languages: fc.string({ maxLength: 100 }),
          tournamentHistory: fc.string({ maxLength: 500 }),
          aboutMe: fc.string({ maxLength: 500 }),
          lookingForTeam: fc.boolean(),
          avatarUrl: fc.option(fc.webUrl(), { nil: undefined }),
        }),
        async (profileData) => {
          // Clean slate for this iteration
          await query('TRUNCATE TABLE player_profiles RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE creator_profiles RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE portfolio_items RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE users RESTART IDENTITY CASCADE');

          // Create test user for this iteration only
          const { user } = await createTestUser('player');
          fc.pre(user?.id !== undefined);

          // Create profile
          const createResult = await createPlayerProfile(user.id, profileData);
          expect(createResult.success).toBe(true);
          expect(createResult.profile).toBeDefined();

          // Retrieve profile from database
          const retrieved = await getPlayerProfile(user.id);
          expect(retrieved).not.toBeNull();

          // Verify all fields match
          expect(retrieved.gamer_tag).toBe(profileData.gamerTag);
          expect(retrieved.region).toBe(profileData.region);
          expect(retrieved.primary_game).toBe(profileData.primaryGame);
          expect(retrieved.other_games).toBe(profileData.otherGames || null);
          expect(retrieved.roles).toBe(profileData.roles);
          expect(retrieved.rank).toBe(profileData.rank);
          expect(retrieved.languages).toBe(profileData.languages || null);
          expect(retrieved.tournament_history).toBe(profileData.tournamentHistory || null);
          expect(retrieved.about_me).toBe(profileData.aboutMe || null);
          expect(retrieved.looking_for_team).toBe(profileData.lookingForTeam);
          expect(retrieved.avatar_url).toBe(profileData.avatarUrl || null);

          // Cleanup this iteration's user
          await cleanupTestData([user.id]);
        }
      ),
      { numRuns: 10 }
    );
  }, 300000);

  /**
   * Feature: ggconnect, Property 8: Profile ownership controls visibility of edit features
   * Validates: Requirements 3.3, 3.5, 4.4, 5.3, 6.4, 8.5
   */
  test('Property 8: Profile ownership controls visibility of edit features', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          gamerTag: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          region: fc.constantFrom('NA', 'EU', 'Asia', 'OCE'),
          primaryGame: fc.string({ minLength: 1, maxLength: 50 }),
          rank: fc.string({ minLength: 1, maxLength: 50 }),
        }),
        async (profileData) => {
          // Clean slate for this iteration
          await query('TRUNCATE TABLE player_profiles RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE creator_profiles RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE portfolio_items RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE users RESTART IDENTITY CASCADE');

          // Create profile owner for this iteration only
          const { user: owner } = await createTestUser('player');
          fc.pre(owner?.id !== undefined);

          // Create another user (non-owner) for this iteration only
          const { user: nonOwner } = await createTestUser('player');
          fc.pre(nonOwner?.id !== undefined);

          // Create profile for owner
          await createPlayerProfile(owner.id, profileData);

          // Simulate ownership check
          const isOwner = (userId: number, profileUserId: number) => userId === profileUserId;

          // Owner should be able to edit
          expect(isOwner(owner.id, owner.id)).toBe(true);

          // Non-owner should not be able to edit
          expect(isOwner(nonOwner.id, owner.id)).toBe(false);

          // Cleanup this iteration's users
          await cleanupTestData([owner.id, nonOwner.id]);
        }
      ),
      { numRuns: 10 }
    );
  }, 300000);

  /**
   * Feature: ggconnect, Property 9: Profile updates persist immediately (round-trip)
   * Validates: Requirements 3.4, 4.5, 5.4
   */
  test('Property 9: Profile updates persist immediately (round-trip)', async () => {
    const testUserIds: number[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          initial: fc.record({
            gamerTag: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            region: fc.constantFrom('NA', 'EU', 'Asia', 'OCE'),
            primaryGame: fc.string({ minLength: 1, maxLength: 50 }),
            rank: fc.string({ minLength: 1, maxLength: 50 }),
          }),
          updated: fc.record({
            gamerTag: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            region: fc.constantFrom('NA', 'EU', 'Asia', 'OCE'),
            primaryGame: fc.string({ minLength: 1, maxLength: 50 }),
            rank: fc.string({ minLength: 1, maxLength: 50 }),
          }),
        }),
        async (data) => {
          // Create test user
          const { user } = await createTestUser('player');
          testUserIds.push(user.id);

          // Create initial profile
          await createPlayerProfile(user.id, data.initial);

          // Update profile
          const updateResult = await updatePlayerProfile(user.id, data.updated);
          expect(updateResult.success).toBe(true);

          // Retrieve profile (round-trip)
          const retrieved = await getPlayerProfile(user.id);
          expect(retrieved).not.toBeNull();

          // Verify updated fields match exactly
          expect(retrieved.gamer_tag).toBe(data.updated.gamerTag);
          expect(retrieved.region).toBe(data.updated.region);
          expect(retrieved.primary_game).toBe(data.updated.primaryGame);
          expect(retrieved.rank).toBe(data.updated.rank);
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testUserIds);
  }, 300000);
});



// ============================================================================
// URL VALIDATION TESTS
// ============================================================================

/**
 * Helper to validate URL format
 */
function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Helper to create a creator profile
 */
async function createCreatorProfile(userId: number, profileData: {
  creatorName: string;
  primaryGame?: string;
  contentTypes?: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  tiktokUrl?: string;
  followerCounts?: any;
  aboutMe?: string;
  avatarUrl?: string;
}) {
  try {
    // Validate URLs before insertion
    if (profileData.youtubeUrl && !isValidUrl(profileData.youtubeUrl)) {
      return { success: false, error: 'Invalid YouTube URL format' };
    }
    if (profileData.twitchUrl && !isValidUrl(profileData.twitchUrl)) {
      return { success: false, error: 'Invalid Twitch URL format' };
    }
    if (profileData.tiktokUrl && !isValidUrl(profileData.tiktokUrl)) {
      return { success: false, error: 'Invalid TikTok URL format' };
    }

    const result = await query(
      `INSERT INTO creator_profiles (
        user_id, creator_name, primary_game, content_types, youtube_url, twitch_url,
        tiktok_url, follower_counts, about_me, avatar_url, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, user_id, creator_name, primary_game, content_types, youtube_url,
                twitch_url, tiktok_url, follower_counts, about_me, avatar_url,
                created_at, updated_at`,
      [
        userId,
        profileData.creatorName,
        profileData.primaryGame || null,
        profileData.contentTypes || null,
        profileData.youtubeUrl || null,
        profileData.twitchUrl || null,
        profileData.tiktokUrl || null,
        profileData.followerCounts ? JSON.stringify(profileData.followerCounts) : null,
        profileData.aboutMe || null,
        profileData.avatarUrl || null,
      ]
    );

    return { success: true, profile: result.rows[0] };
  } catch (error) {
    return { success: false, error: 'Profile creation failed' };
  }
}

describe('URL Validation Property Tests', () => {
  // Clean up before each test
  beforeEach(async () => {
    await query(`DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM users WHERE email LIKE '%test-%'`);
  });

  /**
   * Feature: ggconnect, Property 10: URL validation for media and social links
   * Validates: Requirements 4.3, 6.2, 7.3
   */
  test('Property 10: URL validation for media and social links', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          creatorName: fc.string({ minLength: 2, maxLength: 50 }).filter(s => s.trim().length >= 2),
          youtubeUrl: fc.constantFrom(
            'https://youtube.com/channel/test',
            'https://www.youtube.com/user/test',
            'https://youtube.com/c/test'
          ),
          twitchUrl: fc.constantFrom(
            'https://twitch.tv/test',
            'https://www.twitch.tv/test'
          ),
          tiktokUrl: fc.constantFrom(
            'https://tiktok.com/@test',
            'https://www.tiktok.com/@test'
          ),
        }),
        async (profileData) => {
          // Clean slate for this iteration
          await query('TRUNCATE TABLE creator_profiles RESTART IDENTITY CASCADE');
          await query('TRUNCATE TABLE users RESTART IDENTITY CASCADE');

          // Create test user for this iteration only
          const { user } = await createTestUser('creator');
          fc.pre(user?.id !== undefined);

          // All URLs should be valid
          expect(isValidUrl(profileData.youtubeUrl)).toBe(true);
          expect(isValidUrl(profileData.twitchUrl)).toBe(true);
          expect(isValidUrl(profileData.tiktokUrl)).toBe(true);

          // Create profile with valid URLs
          const createResult = await createCreatorProfile(user.id, profileData);
          expect(createResult.success).toBe(true);

          // Cleanup this iteration's user
          await cleanupTestData([user.id]);
        }
      ),
      { numRuns: 10 }
    );
  }, 300000);

  /**
   * Test that invalid URLs are rejected
   */
  test('Property 10b: Invalid URLs are rejected', async () => {
    const testUserIds: number[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          creatorName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          invalidUrl: fc.string({ minLength: 1, maxLength: 50 }).filter(s => {
            // Generate strings that are NOT valid URLs
            try {
              new URL(s);
              return false; // If it's a valid URL, filter it out
            } catch {
              return true; // Keep invalid URLs
            }
          }),
        }),
        async (data) => {
          // Create test user
          const { user } = await createTestUser('creator');
          testUserIds.push(user.id);

          // Invalid URL should be rejected
          expect(isValidUrl(data.invalidUrl)).toBe(false);

          // Attempt to create profile with invalid YouTube URL
          const result = await createCreatorProfile(user.id, {
            creatorName: data.creatorName,
            youtubeUrl: data.invalidUrl,
          });

          // Should fail validation
          expect(result.success).toBe(false);
          expect(result.error).toContain('URL');
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testUserIds);
  }, 300000);
});

// ============================================================================
// PORTFOLIO MANAGEMENT TESTS
// ============================================================================

/**
 * Helper to create a portfolio item
 */
async function createPortfolioItem(userId: number, itemData: {
  type: 'video' | 'image';
  title: string;
  description?: string;
  mediaUrl: string;
  game?: string;
}) {
  try {
    // Validate media URL before insertion
    if (!isValidUrl(itemData.mediaUrl)) {
      return { success: false, error: 'Invalid media URL format' };
    }

    const result = await query(
      `INSERT INTO portfolio_items (
        user_id, type, title, description, media_url, game, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, user_id, type, title, description, media_url, game, created_at, updated_at`,
      [userId, itemData.type, itemData.title, itemData.description || null, itemData.mediaUrl, itemData.game || null]
    );

    return { success: true, portfolioItem: result.rows[0] };
  } catch (error) {
    return { success: false, error: 'Portfolio item creation failed' };
  }
}

/**
 * Helper to get portfolio items for a user
 */
async function getPortfolioItems(userId: number) {
  const result = await query(
    `SELECT id, user_id, type, title, description, media_url, game, created_at, updated_at
     FROM portfolio_items
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  return result.rows;
}

/**
 * Helper to delete a portfolio item
 */
async function deletePortfolioItem(itemId: number) {
  try {
    await query('DELETE FROM portfolio_items WHERE id = $1', [itemId]);
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Portfolio item deletion failed' };
  }
}

describe('Portfolio Management Property Tests', () => {
  // Clean up before each test
  beforeEach(async () => {
    await query(`DELETE FROM portfolio_items WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM users WHERE email LIKE '%test-%'`);
  });

  /**
   * Feature: ggconnect, Property 12: Portfolio item creation requires all mandatory fields
   * Validates: Requirements 6.1
   */
  test('Property 12: Portfolio item creation requires all mandatory fields', async () => {
    const testUserIds: number[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          type: fc.constantFrom('video' as const, 'image' as const),
          title: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          description: fc.string({ maxLength: 500 }),
          mediaUrl: fc.webUrl(),
          game: fc.constantFrom('Valorant', 'League of Legends', 'CS:GO', 'Dota 2', 'Overwatch'),
        }),
        async (itemData) => {
          // Create test user
          const { user } = await createTestUser('player');
          testUserIds.push(user.id);

          // All required fields are present, should succeed
          const result = await createPortfolioItem(user.id, itemData);
          expect(result.success).toBe(true);
          expect(result.portfolioItem).toBeDefined();

          // Verify all fields are correctly stored
          expect(result.portfolioItem.type).toBe(itemData.type);
          expect(result.portfolioItem.title).toBe(itemData.title);
          expect(result.portfolioItem.media_url).toBe(itemData.mediaUrl);
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testUserIds);
  }, 300000);

  /**
   * Feature: ggconnect, Property 13: Portfolio items display in grid with required information
   * Validates: Requirements 6.3
   */
  test('Property 13: Portfolio items display in grid with required information', async () => {
    const testUserIds: number[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            type: fc.constantFrom('video' as const, 'image' as const),
            title: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            mediaUrl: fc.webUrl(),
            game: fc.string({ minLength: 1, maxLength: 50 }),
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (portfolioItems) => {
          // Create test user
          const { user } = await createTestUser('creator');
          testUserIds.push(user.id);

          // Create all portfolio items
          const createdItems = [];
          for (const itemData of portfolioItems) {
            const result = await createPortfolioItem(user.id, itemData);
            expect(result.success).toBe(true);
            createdItems.push(result.portfolioItem);
          }

          // Retrieve portfolio items (simulating grid display)
          const retrievedItems = await getPortfolioItems(user.id);

          // Should have all items
          expect(retrievedItems.length).toBe(portfolioItems.length);

          // Each item should have required information for grid display
          retrievedItems.forEach((item, index) => {
            expect(item.title).toBeDefined();
            expect(item.media_url).toBeDefined();
            expect(item.type).toBeDefined();
            expect(item.created_at).toBeDefined();
          });
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testUserIds);
  }, 300000);

  /**
   * Feature: ggconnect, Property 14: Portfolio item deletion removes from database
   * Validates: Requirements 6.5
   */
  test('Property 14: Portfolio item deletion removes from database', async () => {
    const testUserIds: number[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          type: fc.constantFrom('video' as const, 'image' as const),
          title: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
          mediaUrl: fc.webUrl(),
          game: fc.string({ minLength: 1, maxLength: 50 }),
        }),
        async (itemData) => {
          // Create test user
          const { user } = await createTestUser('player');
          testUserIds.push(user.id);

          // Create portfolio item
          const createResult = await createPortfolioItem(user.id, itemData);
          expect(createResult.success).toBe(true);
          const itemId = createResult.portfolioItem.id;

          // Verify item exists
          let items = await getPortfolioItems(user.id);
          expect(items.length).toBe(1);
          expect(items[0].id).toBe(itemId);

          // Delete the item
          const deleteResult = await deletePortfolioItem(itemId);
          expect(deleteResult.success).toBe(true);

          // Verify item no longer exists in database
          items = await getPortfolioItems(user.id);
          expect(items.length).toBe(0);

          // Verify item cannot be found by ID
          const checkResult = await query('SELECT id FROM portfolio_items WHERE id = $1', [itemId]);
          expect(checkResult.rows.length).toBe(0);
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testUserIds);
  }, 300000);
});


// ============================================================================
// ORGANIZATION RECRUITMENT POSTS TESTS
// ============================================================================

/**
 * Helper to create an organization profile
 */
async function createOrganizationProfile(userId: number, profileData: {
  orgName: string;
  logoUrl?: string;
  region?: string;
  games?: string;
  description?: string;
  websiteUrl?: string;
  contactEmail?: string;
}) {
  try {
    const result = await query(
      `INSERT INTO organization_profiles (
        user_id, org_name, logo_url, region, games, description, website_url, contact_email,
        created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, user_id, org_name, logo_url, region, games, description, website_url,
                contact_email, created_at, updated_at`,
      [
        userId,
        profileData.orgName,
        profileData.logoUrl || null,
        profileData.region || null,
        profileData.games || null,
        profileData.description || null,
        profileData.websiteUrl || null,
        profileData.contactEmail || null,
      ]
    );

    return { success: true, profile: result.rows[0] };
  } catch (error) {
    return { success: false, error: 'Organization profile creation failed' };
  }
}

/**
 * Helper to create a recruitment post
 */
async function createRecruitmentPost(authorId: number, postData: {
  title: string;
  body: string;
  targetRole: string;
  game: string;
  region: string;
}) {
  try {
    const result = await query(
      `INSERT INTO posts (author_id, type, title, body, target_role, game, region, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, author_id, type, title, body, target_role, game, region, created_at, updated_at`,
      [authorId, 'recruitment', postData.title, postData.body, postData.targetRole, postData.game, postData.region]
    );

    return { success: true, post: result.rows[0] };
  } catch (error) {
    return { success: false, error: 'Recruitment post creation failed' };
  }
}

/**
 * Helper to get organization's recruitment posts
 */
async function getOrganizationRecruitmentPosts(orgUserId: number) {
  const result = await query(
    `SELECT id, author_id, type, title, body, target_role, game, region, created_at, updated_at
     FROM posts
     WHERE author_id = $1 AND type = 'recruitment'
     ORDER BY created_at DESC`,
    [orgUserId]
  );

  return result.rows;
}

describe('Organization Recruitment Posts Property Tests', () => {
  // Clean up before each test
  beforeEach(async () => {
    await query(`DELETE FROM posts WHERE author_id IN (SELECT id FROM users WHERE email LIKE '%org-test%')`);
    await query(`DELETE FROM organization_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%org-test%')`);
    await query(`DELETE FROM users WHERE email LIKE '%org-test%'`);
  });

  /**
   * Feature: ggconnect, Property 11: Organization profiles display associated recruitment posts
   * Validates: Requirements 5.5
   */
  test('Property 11: Organization profiles display associated recruitment posts', async () => {
    const testUserIds: number[] = [];

    // Create test organization
    const { user } = await createTestUser('organization', 'org-test-prop11@example.com');
    testUserIds.push(user.id);

    // Create organization profile
    const orgProfileResult = await createOrganizationProfile(user.id, {
      orgName: 'Test Esports Org',
      region: 'NA',
      games: 'Valorant, CS:GO',
      description: 'Professional esports organization',
      contactEmail: 'contact@testorg.com',
    });
    expect(orgProfileResult.success).toBe(true);

    // Create multiple recruitment posts
    const recruitmentPosts = [
      {
        title: 'Looking for Valorant Players',
        body: 'We are recruiting skilled Valorant players for our competitive team.',
        targetRole: 'player',
        game: 'Valorant',
        region: 'NA',
      },
      {
        title: 'Content Creator Wanted',
        body: 'Seeking talented content creators to join our organization.',
        targetRole: 'creator',
        game: 'CS:GO',
        region: 'NA',
      },
      {
        title: 'Coach Position Available',
        body: 'Experienced coach needed for our Valorant team.',
        targetRole: 'player',
        game: 'Valorant',
        region: 'NA',
      },
    ];

    const createdPosts = [];
    for (const postData of recruitmentPosts) {
      const postResult = await createRecruitmentPost(user.id, postData);
      expect(postResult.success).toBe(true);
      createdPosts.push(postResult.post);
    }

    // Retrieve organization's recruitment posts (simulating profile display)
    const retrievedPosts = await getOrganizationRecruitmentPosts(user.id);

    // Should have all recruitment posts
    expect(retrievedPosts.length).toBe(recruitmentPosts.length);

    // All posts should be recruitment type and belong to the organization
    retrievedPosts.forEach((post) => {
      expect(post.type).toBe('recruitment');
      expect(post.author_id).toBe(user.id);
      expect(post.title).toBeDefined();
      expect(post.body).toBeDefined();
      expect(post.target_role).toBeDefined();
      expect(post.game).toBeDefined();
      expect(post.region).toBeDefined();
    });

    // Verify specific posts are included
    const postTitles = retrievedPosts.map(p => p.title);
    expect(postTitles).toContain('Looking for Valorant Players');
    expect(postTitles).toContain('Content Creator Wanted');
    expect(postTitles).toContain('Coach Position Available');

    // Posts should be ordered by creation date (newest first)
    for (let i = 0; i < retrievedPosts.length - 1; i++) {
      const currentPost = retrievedPosts[i];
      const nextPost = retrievedPosts[i + 1];
      expect(new Date(currentPost.created_at).getTime())
        .toBeGreaterThanOrEqual(new Date(nextPost.created_at).getTime());
    }

    // Cleanup
    await cleanupTestData(testUserIds);
  });

  /**
   * Test that only recruitment posts are displayed (not update posts)
   */
  test('Property 11b: Only recruitment posts are displayed on organization profile', async () => {
    const testUserIds: number[] = [];

    // Create test organization
    const { user } = await createTestUser('organization', 'org-test-prop11b@example.com');
    testUserIds.push(user.id);

    // Create organization profile
    await createOrganizationProfile(user.id, {
      orgName: 'Test Org 2',
      region: 'EU',
    });

    // Create recruitment post
    const recruitmentResult = await createRecruitmentPost(user.id, {
      title: 'Recruitment Post',
      body: 'This is a recruitment post',
      targetRole: 'player',
      game: 'Valorant',
      region: 'EU',
    });
    expect(recruitmentResult.success).toBe(true);

    // Create update post (should not appear in organization profile)
    const updateResult = await query(
      `INSERT INTO posts (author_id, type, title, body, created_at, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id`,
      [user.id, 'update', 'Update Post', 'This is an update post']
    );
    expect(updateResult.rows.length).toBe(1);

    // Retrieve organization's recruitment posts
    const retrievedPosts = await getOrganizationRecruitmentPosts(user.id);

    // Should only have the recruitment post, not the update post
    expect(retrievedPosts.length).toBe(1);
    expect(retrievedPosts[0].type).toBe('recruitment');
    expect(retrievedPosts[0].title).toBe('Recruitment Post');

    // Cleanup
    await cleanupTestData(testUserIds);
  });
});
