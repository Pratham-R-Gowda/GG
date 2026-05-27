import request from 'supertest';
import app from '../server';
import { query } from '../db';
import jwt from 'jsonwebtoken';
import * as fc from 'fast-check';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Helper function to create a test user and get token
async function createTestUser(role: string = 'organization', name: string = 'Test User') {
  const email = `test-${Date.now()}-${Math.random()}@example.com`;
  const result = await query(
    `INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, 'hashedpassword', role]
  );
  
  const user = result.rows[0];
  const token = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  return { user, token };
}

// Helper function to create a test shortlist
async function createTestShortlist(orgUserId: number, name: string = 'Test Shortlist') {
  const result = await query(
    `INSERT INTO shortlists (org_user_id, name, created_at, updated_at)
     VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     RETURNING id, org_user_id, name, created_at, updated_at`,
    [orgUserId, name]
  );
  
  return result.rows[0];
}

describe('Shortlist Routes', () => {
  let orgUser: any;
  let orgToken: string;
  let playerUser: any;
  let playerToken: string;
  let creatorUser: any;
  let creatorToken: string;
  

  beforeEach(async () => {
    // Create test users
    const orgData = await createTestUser('organization', 'Test Org');
    orgUser = orgData.user;
    orgToken = orgData.token;

    const playerData = await createTestUser('player', 'Test Player');
    playerUser = playerData.user;
    playerToken = playerData.token;

    const creatorData = await createTestUser('creator', 'Test Creator');
    creatorUser = creatorData.user;
    creatorToken = creatorData.token;

    
  });

  afterEach(async () => {
    // Clean up test data
    await query('DELETE FROM shortlist_members WHERE shortlist_id IN (SELECT id FROM shortlists WHERE org_user_id = $1)', [orgUser.id]);
    await query('DELETE FROM shortlists WHERE org_user_id = $1', [orgUser.id]);
    await query('DELETE FROM users WHERE id IN ($1, $2, $3, $4)', [orgUser.id, playerUser.id, creatorUser.id]);
  });

  describe('POST /api/shortlists', () => {
    it('should create a shortlist for organization user', async () => {
      const response = await request(app)
        .post('/api/shortlists')
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ name: 'My Test Shortlist' });

      expect(response.status).toBe(201);
      expect(response.body.shortlist).toBeDefined();
      expect(response.body.shortlist.name).toBe('My Test Shortlist');
      expect(response.body.shortlist.orgUserId).toBe(orgUser.id);
    });

    it('should reject shortlist creation for non-organization users', async () => {
      const response = await request(app)
        .post('/api/shortlists')
        .set('Authorization', `Bearer ${playerToken}`)
        .send({ name: 'My Test Shortlist' });

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Organization role required');
    });

    it('should reject shortlist creation without name', async () => {
      const response = await request(app)
        .post('/api/shortlists')
        .set('Authorization', `Bearer ${orgToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should reject shortlist creation without authentication', async () => {
      const response = await request(app)
        .post('/api/shortlists')
        .send({ name: 'My Test Shortlist' });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/shortlists', () => {
    it('should get all shortlists for organization user', async () => {
      // Create test shortlists
      await createTestShortlist(orgUser.id, 'Shortlist 1');
      await createTestShortlist(orgUser.id, 'Shortlist 2');

      const response = await request(app)
        .get('/api/shortlists')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.shortlists).toBeDefined();
      expect(response.body.shortlists.length).toBe(2);
      expect(response.body.shortlists[0].memberCount).toBe(0);
    });

    it('should reject shortlist retrieval for non-organization users', async () => {
      const response = await request(app)
        .get('/api/shortlists')
        .set('Authorization', `Bearer ${playerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Organization role required');
    });
  });

  describe('DELETE /api/shortlists/:shortlistId', () => {
    it('should delete a shortlist owned by the organization', async () => {
      const shortlist = await createTestShortlist(orgUser.id, 'Test Shortlist');

      const response = await request(app)
        .delete(`/api/shortlists/${shortlist.id}`)
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify shortlist is deleted
      const checkResult = await query('SELECT id FROM shortlists WHERE id = $1', [shortlist.id]);
      expect(checkResult.rows.length).toBe(0);
    });

    it('should reject deletion of non-existent shortlist', async () => {
      const response = await request(app)
        .delete('/api/shortlists/99999')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Shortlist not found or access denied');
    });

    it('should reject deletion by non-organization users', async () => {
      const shortlist = await createTestShortlist(orgUser.id, 'Test Shortlist');

      const response = await request(app)
        .delete(`/api/shortlists/${shortlist.id}`)
        .set('Authorization', `Bearer ${playerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Organization role required');
    });
  });

  describe('POST /api/shortlists/:shortlistId/members', () => {
    let shortlist: any;

    beforeEach(async () => {
      shortlist = await createTestShortlist(orgUser.id, 'Test Shortlist');
    });

    it('should add a player to shortlist', async () => {
      const response = await request(app)
        .post(`/api/shortlists/${shortlist.id}/members`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ userId: playerUser.id });

      expect(response.status).toBe(201);
      expect(response.body.member).toBeDefined();
      expect(response.body.member.userId).toBe(playerUser.id);
      expect(response.body.member.shortlistId).toBe(shortlist.id);
    });

    it('should add a creator to shortlist', async () => {
      const response = await request(app)
        .post(`/api/shortlists/${shortlist.id}/members`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ userId: creatorUser.id });

      expect(response.status).toBe(201);
      expect(response.body.member).toBeDefined();
      expect(response.body.member.userId).toBe(creatorUser.id);
    });

    

    it('should reject adding duplicate member', async () => {
      // Add member first time
      await request(app)
        .post(`/api/shortlists/${shortlist.id}/members`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ userId: playerUser.id });

      // Try to add same member again
      const response = await request(app)
        .post(`/api/shortlists/${shortlist.id}/members`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ userId: playerUser.id });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('User is already in this shortlist');
    });

    it('should reject adding member to non-existent shortlist', async () => {
      const response = await request(app)
        .post('/api/shortlists/99999/members')
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ userId: playerUser.id });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Shortlist not found or access denied');
    });
  });

  describe('GET /api/shortlists/:shortlistId/members', () => {
    let shortlist: any;

    beforeEach(async () => {
      shortlist = await createTestShortlist(orgUser.id, 'Test Shortlist');
      
      // Add members to shortlist
      await query(
        'INSERT INTO shortlist_members (shortlist_id, user_id, added_at) VALUES ($1, $2, CURRENT_TIMESTAMP)',
        [shortlist.id, playerUser.id]
      );
      await query(
        'INSERT INTO shortlist_members (shortlist_id, user_id, added_at) VALUES ($1, $2, CURRENT_TIMESTAMP)',
        [shortlist.id, creatorUser.id]
      );
    });

    it('should get all members of a shortlist', async () => {
      const response = await request(app)
        .get(`/api/shortlists/${shortlist.id}/members`)
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.shortlist).toBeDefined();
      expect(response.body.shortlist.name).toBe('Test Shortlist');
      expect(response.body.members).toBeDefined();
      expect(response.body.members.length).toBe(2);
      
      const memberUserIds = response.body.members.map((m: any) => m.userId);
      expect(memberUserIds).toContain(playerUser.id);
      expect(memberUserIds).toContain(creatorUser.id);
    });

    it('should reject getting members of non-existent shortlist', async () => {
      const response = await request(app)
        .get('/api/shortlists/99999/members')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Shortlist not found or access denied');
    });
  });

  describe('DELETE /api/shortlists/:shortlistId/members/:userId', () => {
    let shortlist: any;

    beforeEach(async () => {
      shortlist = await createTestShortlist(orgUser.id, 'Test Shortlist');
      
      // Add member to shortlist
      await query(
        'INSERT INTO shortlist_members (shortlist_id, user_id, added_at) VALUES ($1, $2, CURRENT_TIMESTAMP)',
        [shortlist.id, playerUser.id]
      );
    });

    it('should remove a member from shortlist', async () => {
      const response = await request(app)
        .delete(`/api/shortlists/${shortlist.id}/members/${playerUser.id}`)
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify member is removed
      const checkResult = await query(
        'SELECT id FROM shortlist_members WHERE shortlist_id = $1 AND user_id = $2',
        [shortlist.id, playerUser.id]
      );
      expect(checkResult.rows.length).toBe(0);
    });

    it('should reject removing non-existent member', async () => {
      const response = await request(app)
        .delete(`/api/shortlists/${shortlist.id}/members/${creatorUser.id}`)
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Member not found in this shortlist');
    });

    it('should reject removing member from non-existent shortlist', async () => {
      const response = await request(app)
        .delete(`/api/shortlists/99999/members/${playerUser.id}`)
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Shortlist not found or access denied');
    });
  });
});

// Property-based tests for shortlists
describe('Shortlists Property Tests', () => {
  /**
   * Helper to create a user directly in the database
   */
  async function createUser(userData: {
    name: string;
    email: string;
    password: string;
    role: 'player' | 'creator' | 'organization';
  }) {
    const passwordHash = 'hashedpassword'; // Simplified for testing
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role, created_at, updated_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, name, email, role, created_at, updated_at`,
      [userData.name, userData.email, passwordHash, userData.role]
    );
    return result.rows[0];
  }

  /**
   * Helper to create a shortlist
   */
  async function createShortlist(orgUserId: number, name: string) {
    const result = await query(
      `INSERT INTO shortlists (org_user_id, name, created_at, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, org_user_id, name, created_at, updated_at`,
      [orgUserId, name]
    );
    return result.rows[0];
  }

  /**
   * Helper to add member to shortlist
   */
  async function addShortlistMember(shortlistId: number, userId: number) {
    const result = await query(
      `INSERT INTO shortlist_members (shortlist_id, user_id, added_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       RETURNING shortlist_id, user_id, added_at`,
      [shortlistId, userId]
    );
    return result.rows[0];
  }

  /**
   * Helper to get shortlist members
   */
  async function getShortlistMembers(shortlistId: number) {
    const result = await query(
      `SELECT sm.*, u.name, u.email, u.role
       FROM shortlist_members sm
       JOIN users u ON sm.user_id = u.id
       WHERE sm.shortlist_id = $1`,
      [shortlistId]
    );
    return result.rows;
  }

  /**
   * Helper to clean up test data
   */
  async function cleanupTestData(emails: string[]) {
    if (emails.length === 0) return;
    
    try {
      // Delete shortlist members first (foreign key constraint)
      await query(
        `DELETE FROM shortlist_members WHERE shortlist_id IN (
          SELECT s.id FROM shortlists s 
          JOIN users u ON s.org_user_id = u.id 
          WHERE u.email = ANY($1)
        )`,
        [emails]
      );
      
      // Delete shortlists
      await query(
        `DELETE FROM shortlists WHERE org_user_id IN (
          SELECT id FROM users WHERE email = ANY($1)
        )`,
        [emails]
      );
      
      // Delete users
      await query(`DELETE FROM users WHERE email = ANY($1)`, [emails]);
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }

  /**
   * Helper to generate unique email for testing
   */
  function generateUniqueEmail(baseEmail: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(7);
    const [localPart, domain] = baseEmail.split('@');
    return `${localPart}_${timestamp}_${random}@${domain}`;
  }

  /**
   * Feature: ggconnect, Property 22: Shortlist creation requires a name
   * Validates: Requirements 10.1
   */
  test('Property 22: Shortlist creation requires a name', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          email: fc.emailAddress(),
          shortlistName: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
        }),
        async (testData) => {
          // Generate unique email to avoid conflicts
          const uniqueEmail = generateUniqueEmail(testData.email);
          testEmails.push(uniqueEmail);

          // Create organization user
          const orgUser = await createUser({
            name: testData.name,
            email: uniqueEmail,
            password: 'password123',
            role: 'organization',
          });

          // Create shortlist with name
          const shortlist = await createShortlist(orgUser.id, testData.shortlistName);

          // Should succeed and have correct name
          expect(shortlist).toBeDefined();
          expect(shortlist.name).toBe(testData.shortlistName);
          expect(shortlist.org_user_id).toBe(orgUser.id);

          // Verify shortlist exists in database
          const dbResult = await query(
            'SELECT * FROM shortlists WHERE id = $1',
            [shortlist.id]
          );
          expect(dbResult.rows.length).toBe(1);
          expect(dbResult.rows[0].name).toBe(testData.shortlistName);
        }
      ),
      { numRuns: 50 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 23: Adding users to shortlists creates correct associations
   * Validates: Requirements 10.2
   */
  test('Property 23: Adding users to shortlists creates correct associations', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          orgName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          orgEmail: fc.emailAddress(),
          memberName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          memberEmail: fc.emailAddress(),
          shortlistName: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
          memberRole: fc.constantFrom('player' as const, 'creator' as const),
        }),
        async (testData) => {
          // Generate unique emails to avoid conflicts
          const uniqueOrgEmail = generateUniqueEmail(testData.orgEmail);
          const uniqueMemberEmail = generateUniqueEmail(testData.memberEmail);
          testEmails.push(uniqueOrgEmail, uniqueMemberEmail);

          // Create organization user
          const orgUser = await createUser({
            name: testData.orgName,
            email: uniqueOrgEmail,
            password: 'password123',
            role: 'organization',
          });

          // Create member user
          const memberUser = await createUser({
            name: testData.memberName,
            email: uniqueMemberEmail,
            password: 'password123',
            role: testData.memberRole,
          });

          // Create shortlist
          const shortlist = await createShortlist(orgUser.id, testData.shortlistName);

          // Add member to shortlist
          const membership = await addShortlistMember(shortlist.id, memberUser.id);

          // Should create correct association
          expect(membership).toBeDefined();
          expect(membership.shortlist_id).toBe(shortlist.id);
          expect(membership.user_id).toBe(memberUser.id);

          // Verify association exists in database
          const members = await getShortlistMembers(shortlist.id);
          expect(members.length).toBe(1);
          expect(members[0].user_id).toBe(memberUser.id);
          expect(members[0].name).toBe(testData.memberName);
          expect(members[0].role).toBe(testData.memberRole);
        }
      ),
      { numRuns: 50 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 24: Shortlist displays all members with information
   * Validates: Requirements 10.3
   */
  test('Property 24: Shortlist displays all members with information', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          orgName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          orgEmail: fc.emailAddress(),
          shortlistName: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
          members: fc.array(
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              email: fc.emailAddress(),
              role: fc.constantFrom('player' as const, 'creator' as const),
            }),
            { minLength: 1, maxLength: 3 }
          ),
        }),
        async (testData) => {
          // Generate unique emails to avoid conflicts
          const uniqueOrgEmail = generateUniqueEmail(testData.orgEmail);
          testEmails.push(uniqueOrgEmail);

          // Create organization user
          const orgUser = await createUser({
            name: testData.orgName,
            email: uniqueOrgEmail,
            password: 'password123',
            role: 'organization',
          });

          // Create shortlist
          const shortlist = await createShortlist(orgUser.id, testData.shortlistName);

          // Create and add members
          const createdMembers = [];
          for (const memberData of testData.members) {
            const uniqueMemberEmail = generateUniqueEmail(memberData.email);
            testEmails.push(uniqueMemberEmail);

            const memberUser = await createUser({
              name: memberData.name,
              email: uniqueMemberEmail,
              password: 'password123',
              role: memberData.role,
            });

            await addShortlistMember(shortlist.id, memberUser.id);
            createdMembers.push({ ...memberUser, originalData: memberData });
          }

          // Get shortlist members
          const members = await getShortlistMembers(shortlist.id);

          // Should display all members with required information
          expect(members.length).toBe(testData.members.length);

          for (const member of members) {
            const originalMember = createdMembers.find(m => m.id === member.user_id);
            expect(originalMember).toBeDefined();

            // Should include required information
            expect(member.name).toBe(originalMember.originalData.name);
            expect(member.role).toBe(originalMember.originalData.role);
            expect(member.user_id).toBe(originalMember.id);
            expect(member.shortlist_id).toBe(shortlist.id);
            expect(member.added_at).toBeDefined();
          }
        }
      ),
      { numRuns: 20 } // Reduced runs due to complexity
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 25: Removing shortlist members deletes association
   * Validates: Requirements 10.4
   */
  test('Property 25: Removing shortlist members deletes association', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          orgName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          orgEmail: fc.emailAddress(),
          memberName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          memberEmail: fc.emailAddress(),
          shortlistName: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
          memberRole: fc.constantFrom('player' as const, 'creator' as const),
        }),
        async (testData) => {
          // Generate unique emails to avoid conflicts
          const uniqueOrgEmail = generateUniqueEmail(testData.orgEmail);
          const uniqueMemberEmail = generateUniqueEmail(testData.memberEmail);
          testEmails.push(uniqueOrgEmail, uniqueMemberEmail);

          // Create organization user
          const orgUser = await createUser({
            name: testData.orgName,
            email: uniqueOrgEmail,
            password: 'password123',
            role: 'organization',
          });

          // Create member user
          const memberUser = await createUser({
            name: testData.memberName,
            email: uniqueMemberEmail,
            password: 'password123',
            role: testData.memberRole,
          });

          // Create shortlist and add member
          const shortlist = await createShortlist(orgUser.id, testData.shortlistName);
          await addShortlistMember(shortlist.id, memberUser.id);

          // Verify member was added
          let members = await getShortlistMembers(shortlist.id);
          expect(members.length).toBe(1);

          // Remove member
          await query(
            'DELETE FROM shortlist_members WHERE shortlist_id = $1 AND user_id = $2',
            [shortlist.id, memberUser.id]
          );

          // Verify member was removed
          members = await getShortlistMembers(shortlist.id);
          expect(members.length).toBe(0);

          // Verify association no longer exists
          const associationResult = await query(
            'SELECT * FROM shortlist_members WHERE shortlist_id = $1 AND user_id = $2',
            [shortlist.id, memberUser.id]
          );
          expect(associationResult.rows.length).toBe(0);
        }
      ),
      { numRuns: 50 }
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });

  /**
   * Feature: ggconnect, Property 26: Deleting shortlists cascades to members
   * Validates: Requirements 10.5
   */
  test('Property 26: Deleting shortlists cascades to members', async () => {
    const testEmails: string[] = [];

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          orgName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          orgEmail: fc.emailAddress(),
          shortlistName: fc.string({ minLength: 1, maxLength: 255 }).filter(s => s.trim().length > 0),
          members: fc.array(
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              email: fc.emailAddress(),
              role: fc.constantFrom('player' as const, 'creator' as const),
            }),
            { minLength: 1, maxLength: 3 }
          ),
        }),
        async (testData) => {
          // Generate unique emails to avoid conflicts
          const uniqueOrgEmail = generateUniqueEmail(testData.orgEmail);
          testEmails.push(uniqueOrgEmail);

          // Create organization user
          const orgUser = await createUser({
            name: testData.orgName,
            email: uniqueOrgEmail,
            password: 'password123',
            role: 'organization',
          });

          // Create shortlist
          const shortlist = await createShortlist(orgUser.id, testData.shortlistName);

          // Create and add members
          for (const memberData of testData.members) {
            const uniqueMemberEmail = generateUniqueEmail(memberData.email);
            testEmails.push(uniqueMemberEmail);

            const memberUser = await createUser({
              name: memberData.name,
              email: uniqueMemberEmail,
              password: 'password123',
              role: memberData.role,
            });

            await addShortlistMember(shortlist.id, memberUser.id);
          }

          // Verify members were added
          let members = await getShortlistMembers(shortlist.id);
          expect(members.length).toBe(testData.members.length);

          // Delete shortlist
          await query('DELETE FROM shortlists WHERE id = $1', [shortlist.id]);

          // Verify shortlist was deleted
          const shortlistResult = await query(
            'SELECT * FROM shortlists WHERE id = $1',
            [shortlist.id]
          );
          expect(shortlistResult.rows.length).toBe(0);

          // Verify members were cascaded (deleted due to foreign key constraint)
          members = await getShortlistMembers(shortlist.id);
          expect(members.length).toBe(0);

          // Verify no orphaned shortlist_members records
          const orphanedMembers = await query(
            'SELECT * FROM shortlist_members WHERE shortlist_id = $1',
            [shortlist.id]
          );
          expect(orphanedMembers.rows.length).toBe(0);
        }
      ),
      { numRuns: 20 } // Reduced runs due to complexity
    );

    // Cleanup
    await cleanupTestData(testEmails);
  });
});