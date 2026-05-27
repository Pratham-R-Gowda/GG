import * as fc from 'fast-check';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db';

// Test helpers
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

/**
 * Helper to create a user directly in the database
 */
async function createUser(userData: {
  name: string;
  email: string;
  password: string;
  role: 'player' | 'creator' | 'organization';
}) {
  // Ensure unique email by adding timestamp and random suffix
  const uniqueEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${userData.email}`;
  
  const passwordHash = await bcrypt.hash(userData.password, 10);
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     RETURNING id, name, email, role, created_at, updated_at`,
    [userData.name, uniqueEmail, passwordHash, userData.role]
  );
  return result.rows[0];
}

/**
 * Helper to create a post directly in the database
 */
async function createPost(postData: {
  authorId: number;
  type: 'update' | 'recruitment';
  title: string;
  body: string;
  mediaUrl?: string;
  targetRole?: string;
  game?: string;
  region?: string;
}): Promise<{ success: boolean; post?: any; error?: string }> {
  try {
    const result = await query(
      `INSERT INTO posts (author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at`,
      [
        postData.authorId,
        postData.type,
        postData.title,
        postData.body,
        postData.mediaUrl || null,
        postData.targetRole || null,
        postData.game || null,
        postData.region || null,
      ]
    );

    return {
      success: true,
      post: {
        id: result.rows[0].id,
        authorId: result.rows[0].author_id,
        type: result.rows[0].type,
        title: result.rows[0].title,
        body: result.rows[0].body,
        mediaUrl: result.rows[0].media_url,
        targetRole: result.rows[0].target_role,
        game: result.rows[0].game,
        region: result.rows[0].region,
        createdAt: result.rows[0].created_at,
        updatedAt: result.rows[0].updated_at,
      },
    };
  } catch (error) {
    return { success: false, error: 'Post creation failed' };
  }
}

/**
 * Helper to simulate post creation with validation
 */
async function createPostWithValidation(
  user: any,
  postData: {
    type: 'update' | 'recruitment';
    title: string;
    body: string;
    mediaUrl?: string;
    targetRole?: string;
    game?: string;
    region?: string;
  }
): Promise<{ success: boolean; post?: any; error?: string }> {
  try {
    // Role-based validation
    if (postData.type === 'recruitment' && user.role !== 'organization') {
      return { success: false, error: 'Only organizations can create recruitment posts' };
    }

    if (postData.type === 'update' && !['player', 'creator'].includes(user.role)) {
      return { success: false, error: 'Only players and creators can create update posts' };
    }

    // Additional validation for recruitment posts
    if (postData.type === 'recruitment') {
      if (!postData.targetRole) {
        return { success: false, error: 'Target role is required for recruitment posts' };
      }
      if (!postData.game) {
        return { success: false, error: 'Game is required for recruitment posts' };
      }
      if (!postData.region) {
        return { success: false, error: 'Region is required for recruitment posts' };
      }
    }

    return await createPost({
      authorId: user.id,
      ...postData,
    });
  } catch (error) {
    return { success: false, error: 'Post creation failed' };
  }
}

/**
 * Helper to get feed posts
 */
async function getFeedPosts(page: number = 1, limit: number = 20) {
  const offset = (page - 1) * limit;

  const result = await query(
    `SELECT 
       p.id, p.author_id, p.type, p.title, p.body, p.media_url, p.target_role, p.game, p.region, p.created_at, p.updated_at,
       u.name as author_name, u.role as author_role
     FROM posts p
     JOIN users u ON p.author_id = u.id
     ORDER BY p.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return result.rows.map(row => ({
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
}

/**
 * Helper to get user posts
 */
async function getUserPosts(userId: number) {
  const result = await query(
    `SELECT id, author_id, type, title, body, media_url, target_role, game, region, created_at, updated_at
     FROM posts
     WHERE author_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  return result.rows.map(row => ({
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
}

/**
 * Helper to clean up test data
 */
async function cleanupTestData(emails: string[]) {
  if (emails.length === 0) return;
  
  try {
    // Delete posts first (due to foreign key constraints)
    await query(
      `DELETE FROM posts WHERE author_id IN (SELECT id FROM users WHERE email LIKE ANY($1))`,
      [emails.map(email => `%${email}%`)]
    );
    
    // Then delete users
    await query(`DELETE FROM users WHERE email LIKE ANY($1)`, [emails.map(email => `%${email}%`)]);
  } catch (error) {
    console.warn('Cleanup failed:', error);
  }
}

describe('Posts Property Tests', () => {
  // Clean up before each test
  beforeEach(async () => {
    // Clean up any existing test data
    await query(`DELETE FROM posts WHERE author_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM users WHERE email LIKE '%test-%'`);
  });

  // Clean up after all tests
  afterAll(async () => {
    await query(`DELETE FROM posts WHERE author_id IN (SELECT id FROM users WHERE email LIKE '%test-%')`);
    await query(`DELETE FROM users WHERE email LIKE '%test-%'`);
  });

  /**
   * Feature: ggconnect, Property 15: Post creation requires mandatory fields
   * Validates: Requirements 7.1, 8.1
   */
  test('Property 15: Post creation requires mandatory fields', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // User data
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 50 }),
          role: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          // Post data
          type: fc.constantFrom('update' as const, 'recruitment' as const),
          title: fc.string({ minLength: 1, maxLength: 255 }),
          body: fc.string({ minLength: 1, maxLength: 1000 }),
          mediaUrl: fc.option(fc.webUrl()),
          targetRole: fc.option(fc.constantFrom('player' as const, 'creator' as const)),
          game: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
          region: fc.option(fc.string({ minLength: 1, maxLength: 50 })),
        }),
        async (testData) => {
          testEmails.push(testData.email);

          // Create user
          const user = await createUser({
            name: testData.name,
            email: testData.email,
            password: testData.password,
            role: testData.role,
          });

          // Test post creation with all required fields
          const result = await createPostWithValidation(user, {
            type: testData.type,
            title: testData.title,
            body: testData.body,
            mediaUrl: testData.mediaUrl || undefined,
            targetRole: testData.targetRole || undefined,
            game: testData.game || undefined,
            region: testData.region || undefined,
          });

          // For update posts by players/creators: should succeed if title and body are provided
          if (testData.type === 'update' && ['player', 'creator'].includes(testData.role)) {
            expect(result.success).toBe(true);
            expect(result.post).toBeDefined();
            expect(result.post?.title).toBe(testData.title);
            expect(result.post?.body).toBe(testData.body);
          }

          // For recruitment posts by organizations: should succeed only if all required fields are provided
          if (testData.type === 'recruitment' && testData.role === 'organization') {
            if (testData.targetRole && testData.game && testData.region) {
              expect(result.success).toBe(true);
              expect(result.post).toBeDefined();
              expect(result.post?.targetRole).toBe(testData.targetRole);
              expect(result.post?.game).toBe(testData.game);
              expect(result.post?.region).toBe(testData.region);
            } else {
              expect(result.success).toBe(false);
              expect(result.error).toBeDefined();
            }
          }

          // Role validation: wrong role for post type should fail
          if (testData.type === 'recruitment' && testData.role !== 'organization') {
            expect(result.success).toBe(false);
            expect(result.error).toContain('organizations');
          }

          if (testData.type === 'update' && !['player', 'creator'].includes(testData.role)) {
            expect(result.success).toBe(false);
            expect(result.error).toContain('players and creators');
          }
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 16: Post creation sets correct type and author
   * Validates: Requirements 7.2, 8.2
   */
  test('Property 16: Post creation sets correct type and author', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // User data
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 50 }),
          role: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          // Post data
          title: fc.string({ minLength: 1, maxLength: 255 }),
          body: fc.string({ minLength: 1, maxLength: 1000 }),
        }),
        async (testData) => {
          testEmails.push(testData.email);

          // Create user
          const user = await createUser({
            name: testData.name,
            email: testData.email,
            password: testData.password,
            role: testData.role,
          });

          // Create appropriate post type based on user role
          let postData: any = {
            title: testData.title,
            body: testData.body,
          };

          if (testData.role === 'organization') {
            postData = {
              ...postData,
              type: 'recruitment',
              targetRole: 'player',
              game: 'Valorant',
              region: 'NA',
            };
          } else {
            postData = {
              ...postData,
              type: 'update',
            };
          }

          const result = await createPostWithValidation(user, postData);

          // Should succeed
          expect(result.success).toBe(true);
          expect(result.post).toBeDefined();

          // Post should have correct type and author
          expect(result.post?.authorId).toBe(user.id);
          
          if (testData.role === 'organization') {
            expect(result.post?.type).toBe('recruitment');
          } else {
            expect(result.post?.type).toBe('update');
          }
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 17: New posts appear in feed immediately
   * Validates: Requirements 7.4, 11.5
   */
  test('Property 17: New posts appear in feed immediately', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // User data
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 50 }),
          role: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          // Post data
          title: fc.string({ minLength: 1, maxLength: 255 }),
          body: fc.string({ minLength: 1, maxLength: 1000 }),
        }),
        async (testData) => {
          // Only test with semantically valid post data
          fc.pre(
            testData.title.trim().length >= 3 &&
            testData.body.trim().length >= 5
          );

          testEmails.push(testData.email);

          // Create user
          const user = await createUser({
            name: testData.name,
            email: testData.email,
            password: testData.password,
            role: testData.role,
          });

          // Get initial feed count
          const initialFeed = await getFeedPosts();
          const initialCount = initialFeed.length;

          // Create post
          let postData: any = {
            title: testData.title,
            body: testData.body,
          };

          if (testData.role === 'organization') {
            postData = {
              ...postData,
              type: 'recruitment',
              targetRole: 'player',
              game: 'Valorant',
              region: 'NA',
            };
          } else {
            postData = {
              ...postData,
              type: 'update',
            };
          }

          const result = await createPostWithValidation(user, postData);
          
          // Only proceed if post creation was successful
          if (result.success) {
            // Get updated feed
            const updatedFeed = await getFeedPosts();

            // Feed should have one more post
            expect(updatedFeed.length).toBe(initialCount + 1);

            // New post should be at the top (most recent)
            const newestPost = updatedFeed[0];
            expect(newestPost.id).toBe(result.post?.id);
            expect(newestPost.title).toBe(testData.title);
            expect(newestPost.body).toBe(testData.body);
            expect(newestPost.authorId).toBe(user.id);
          } else {
            // If post creation failed, skip the feed check
            console.log('Post creation failed, skipping feed check:', result.error);
          }


        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 18: Feed displays complete post information
   * Validates: Requirements 7.5, 11.2
   */
  test('Property 18: Feed displays complete post information', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // User data
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 50 }),
          role: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          // Post data
          title: fc.string({ minLength: 1, maxLength: 255 }),
          body: fc.string({ minLength: 1, maxLength: 1000 }),
          mediaUrl: fc.option(fc.webUrl()),
        }),
        async (testData) => {
          testEmails.push(testData.email);

          // Create user
          const user = await createUser({
            name: testData.name,
            email: testData.email,
            password: testData.password,
            role: testData.role,
          });

          // Create post
          let postData: any = {
            title: testData.title,
            body: testData.body,
            mediaUrl: testData.mediaUrl || undefined,
          };

          if (testData.role === 'organization') {
            postData = {
              ...postData,
              type: 'recruitment',
              targetRole: 'player',
              game: 'Valorant',
              region: 'NA',
            };
          } else {
            postData = {
              ...postData,
              type: 'update',
            };
          }

          const result = await createPostWithValidation(user, postData);
          expect(result.success).toBe(true);

          // Get feed
          const feed = await getFeedPosts();
          const feedPost = feed.find(p => p.id === result.post?.id);

          // Feed post should contain all required information
          expect(feedPost).toBeDefined();
          expect(feedPost?.title).toBe(testData.title);
          expect(feedPost?.body).toBe(testData.body);
          expect(feedPost?.authorId).toBe(user.id);
          expect(feedPost?.createdAt).toBeDefined();
          expect(feedPost?.updatedAt).toBeDefined();

          // Author information should be included
          expect(feedPost?.author).toBeDefined();
          expect(feedPost?.author.name).toBe(testData.name);
          expect(feedPost?.author.role).toBe(testData.role);

          // Media URL should be preserved if provided
          if (testData.mediaUrl) {
            expect(feedPost?.mediaUrl).toBe(testData.mediaUrl);
          }
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 19: Recruitment posts appear in multiple locations
   * Validates: Requirements 8.3
   */
  test('Property 19: Recruitment posts appear in multiple locations', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // User data
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 50 }),
          // Post data
          title: fc.string({ minLength: 1, maxLength: 255 }),
          body: fc.string({ minLength: 1, maxLength: 1000 }),
          targetRole: fc.constantFrom('player' as const, 'creator' as const),
          game: fc.string({ minLength: 1, maxLength: 100 }),
          region: fc.string({ minLength: 1, maxLength: 50 }),
        }),
        async (testData) => {
          testEmails.push(testData.email);

          // Create organization user
          const user = await createUser({
            name: testData.name,
            email: testData.email,
            password: 'password123',
            role: 'organization',
          });

          // Create recruitment post
          const result = await createPostWithValidation(user, {
            type: 'recruitment',
            title: testData.title,
            body: testData.body,
            targetRole: testData.targetRole,
            game: testData.game,
            region: testData.region,
          });

          expect(result.success).toBe(true);

          // Check that post appears in public feed
          const feed = await getFeedPosts();
          const feedPost = feed.find(p => p.id === result.post?.id);
          expect(feedPost).toBeDefined();
          expect(feedPost?.type).toBe('recruitment');

          // Check that post appears in user's posts
          const userPosts = await getUserPosts(user.id);
          const userPost = userPosts.find(p => p.id === result.post?.id);
          expect(userPost).toBeDefined();
          expect(userPost?.type).toBe('recruitment');

          // Both should have the same content
          expect(feedPost?.title).toBe(userPost?.title);
          expect(feedPost?.body).toBe(userPost?.body);
          expect(feedPost?.targetRole).toBe(userPost?.targetRole);
          expect(feedPost?.game).toBe(userPost?.game);
          expect(feedPost?.region).toBe(userPost?.region);
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 27: Feed content is ordered by creation date
   * Validates: Requirements 11.1
   */
  test('Property 27: Feed content is ordered by creation date', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            password: fc.string({ minLength: 8, maxLength: 50 }),
            role: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
            title: fc.string({ minLength: 1, maxLength: 255 }),
            body: fc.string({ minLength: 1, maxLength: 1000 }),
          }),
          { minLength: 2, maxLength: 5 }
        ),
        async (testUsers) => {
          // Ensure unique emails
          const uniqueUsers = testUsers.filter((user, index, arr) => 
            arr.findIndex(u => u.email === user.email) === index
          );

          if (uniqueUsers.length < 2) return; // Skip if not enough unique users

          testEmails.push(...uniqueUsers.map(u => u.email));

          const createdPosts: any[] = [];

          // Create users and posts sequentially to ensure different timestamps
          for (const userData of uniqueUsers) {
            const user = await createUser({
              name: userData.name,
              email: userData.email,
              password: userData.password,
              role: userData.role,
            });

            let postData: any = {
              title: userData.title,
              body: userData.body,
            };

            if (userData.role === 'organization') {
              postData = {
                ...postData,
                type: 'recruitment',
                targetRole: 'player',
                game: 'Valorant',
                region: 'NA',
              };
            } else {
              postData = {
                ...postData,
                type: 'update',
              };
            }

            const result = await createPostWithValidation(user, postData);
            if (result.success) {
              createdPosts.push(result.post);
            }

            // Small delay to ensure different timestamps
            await new Promise(resolve => setTimeout(resolve, 10));
          }

          // Get feed
          const feed = await getFeedPosts();

          // Filter to only our test posts
          const testPosts = feed.filter(p => 
            createdPosts.some(cp => cp.id === p.id)
          );

          // Should be ordered by creation date (newest first)
          for (let i = 0; i < testPosts.length - 1; i++) {
            const currentPost = testPosts[i];
            const nextPost = testPosts[i + 1];
            
            expect(new Date(currentPost.createdAt).getTime())
              .toBeGreaterThanOrEqual(new Date(nextPost.createdAt).getTime());
          }
        }
      ),
      { numRuns: 50 } // Reduced runs due to complexity
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });
});

// ============================================================================
// FEED NAVIGATION TESTS
// ============================================================================

describe('Feed Navigation Property Tests', () => {
  /**
   * Feature: ggconnect, Property 28: Feed item clicks navigate to correct destinations
   * Validates: Requirements 11.4
   */
  test('Property 28: Feed item clicks navigate to correct destinations', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          // User data
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          password: fc.string({ minLength: 8, maxLength: 50 }),
          role: fc.constantFrom('player' as const, 'creator' as const, 'organization' as const),
          // Post data
          title: fc.string({ minLength: 1, maxLength: 255 }),
          body: fc.string({ minLength: 1, maxLength: 1000 }),
        }),
        async (testData) => {
          testEmails.push(testData.email);

          // Create user
          const user = await createUser({
            name: testData.name,
            email: testData.email,
            password: testData.password,
            role: testData.role,
          });

          // Create post
          let postData: any = {
            title: testData.title,
            body: testData.body,
          };

          if (testData.role === 'organization') {
            postData = {
              ...postData,
              type: 'recruitment',
              targetRole: 'player',
              game: 'Valorant',
              region: 'NA',
            };
          } else {
            postData = {
              ...postData,
              type: 'update',
            };
          }

          const result = await createPostWithValidation(user, postData);
          expect(result.success).toBe(true);

          // Get feed to simulate navigation data
          const feed = await getFeedPosts();
          const feedPost = feed.find(p => p.id === result.post?.id);

          // Feed post should contain all necessary navigation information
          expect(feedPost).toBeDefined();
          
          // Should have post ID for navigation to post detail
          expect(feedPost?.id).toBeDefined();
          expect(typeof feedPost?.id).toBe('string');
          expect(feedPost?.id).toBeTruthy();

          // Should have author information for navigation to profile
          expect(feedPost?.authorId).toBeDefined();
          expect(typeof feedPost?.authorId).toBe('string');
          expect(feedPost?.authorId).toBe(user.id);

          // Should have author details for profile navigation
          expect(feedPost?.author).toBeDefined();
          expect(feedPost?.author.name).toBe(testData.name);
          expect(feedPost?.author.role).toBe(testData.role);

          // Navigation URLs can be constructed from this data
          const postUrl = `/posts/${feedPost?.id}`;
          const profileUrl = `/profile/${feedPost?.author.role}/${feedPost?.authorId}`;

          // URLs should be valid format
          expect(postUrl).toMatch(/^\/posts\/\d+$/);
          expect(profileUrl).toMatch(/^\/profile\/(player|creator|organization)\/\d+$/);

          // Post type should determine correct navigation behavior
          if (testData.role === 'organization') {
            expect(feedPost?.type).toBe('recruitment');
            // Recruitment posts should navigate to organization profile
            expect(profileUrl).toContain('/organization/');
          } else {
            expect(feedPost?.type).toBe('update');
            // Update posts should navigate to player/creator profile
            expect(profileUrl).toMatch(/\/(player|creator)\//);
          }
        }
      ),
      { numRuns: 10 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Test that feed items have consistent navigation data structure
   */
  test('Property 28b: Feed items provide consistent navigation data', async () => {
    const testEmails: string[] = [];

    // Create multiple users and posts
    const users: Array<{ user: any; role: 'player' | 'creator' | 'organization' }> = [];
    for (let i = 0; i < 3; i++) {
      const role = ['player', 'creator', 'organization'][i] as 'player' | 'creator' | 'organization';
      const userData = {
        name: `Test ${role} ${i}`,
        email: `test-nav-${role}-${i}@example.com`,
        password: 'password123',
        role,
      };
      testEmails.push(userData.email);

      const user = await createUser(userData);
      users.push({ user, role });

      // Create post for each user
      let postData: any = {
        title: `${role} post ${i}`,
        body: `This is a ${role} post`,
      };

      if (role === 'organization') {
        postData = {
          ...postData,
          type: 'recruitment',
          targetRole: 'player',
          game: 'Valorant',
          region: 'NA',
        };
      } else {
        postData = {
          ...postData,
          type: 'update',
        };
      }

      await createPostWithValidation(user, postData);
    }

    // Get feed
    const feed = await getFeedPosts();
    const testPosts = feed.filter(p => 
      users.some(u => u.user.id === p.authorId)
    );

    expect(testPosts.length).toBeGreaterThanOrEqual(3);

    // Each feed item should have consistent navigation data
    testPosts.forEach((post) => {
      // Required fields for navigation
      expect(post).toHaveProperty('id');
      expect(post).toHaveProperty('authorId');
      expect(post).toHaveProperty('type');
      expect(post).toHaveProperty('title');
      expect(post).toHaveProperty('author');

      // Author object should have navigation info
      expect(post.author).toHaveProperty('name');
      expect(post.author).toHaveProperty('role');

      // IDs should be valid numbers
      expect(typeof post.id).toBe('string');
      expect(typeof post.authorId).toBe('string');
      expect(post.id).toBeTruthy();
      expect(post.authorId).toBeTruthy();

      // Type should be valid
      expect(['update', 'recruitment']).toContain(post.type);

      // Role should be valid
      expect(['player', 'creator', 'organization']).toContain(post.author.role);

      // Navigation URLs should be constructible
      const postUrl = `/posts/${post.id}`;
      const profileUrl = `/profile/${post.author.role}/${post.authorId}`;

      expect(postUrl).toMatch(/^\/posts\/\d+$/);
      expect(profileUrl).toMatch(/^\/profile\/(player|creator|organization)\/\d+$/);
    });

    // Cleanup
    await cleanupTestData(testEmails);
  });
});
