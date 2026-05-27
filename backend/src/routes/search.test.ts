import request from 'supertest';
import jwt from 'jsonwebtoken';
import express from 'express';
import cors from 'cors';
import { query } from '../db';
import pool from '../db/connection';
import searchRoutes from './search';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Helper function to create a JWT token
const createToken = (userId: number, email: string, role: string) => {
  return jwt.sign({ userId, email, role }, JWT_SECRET);
};

// Set timeout for database operations
jest.setTimeout(60000);

// Create test app
const createTestApp = () => {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api/search', searchRoutes);
  return app;
};

describe('Search Routes', () => {
  let app: express.Application;
  let orgToken: string;
  let playerToken: string;
  let orgUserId: number;
  let playerUserId: number;
  let creatorUserId: number;

  beforeAll(async () => {
    // Create test app
    app = createTestApp();
    
    // Clean up existing test data
    await query('DELETE FROM users WHERE email LIKE $1', ['%test-search%']);

    // Create test organization user
    const orgResult = await query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      ['Test Org', 'org-test-search@example.com', 'hashedpassword', 'organization']
    );
    orgUserId = orgResult.rows[0].id;
    orgToken = createToken(orgUserId, 'org-test-search@example.com', 'organization');

    // Create test player user
    const playerResult = await query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      ['Test Player', 'player-test-search@example.com', 'hashedpassword', 'player']
    );
    playerUserId = playerResult.rows[0].id;
    playerToken = createToken(playerUserId, 'player-test-search@example.com', 'player');

    // Create test creator user
    const creatorResult = await query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
      ['Test Creator', 'creator-test-search@example.com', 'hashedpassword', 'creator']
    );
    creatorUserId = creatorResult.rows[0].id;

    // Create test profiles
    await query(
      `INSERT INTO player_profiles (user_id, gamer_tag, region, primary_game, rank, looking_for_team, about_me) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [playerUserId, 'TestGamer', 'NA', 'Valorant', 'Immortal', true, 'Competitive player looking for team']
    );

    await query(
      `INSERT INTO creator_profiles (user_id, creator_name, primary_game, about_me) 
       VALUES ($1, $2, $3, $4)`,
      [creatorUserId, 'TestCreator', 'Valorant', 'Content creator specializing in gameplay guides']
    );
  });

  afterAll(async () => {
    // Clean up test data
    await query('DELETE FROM users WHERE email LIKE $1', ['%test-search%']);
    // Close database pool
    await pool.end();
  });

  describe('GET /api/search/talent', () => {
    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/search/talent');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Authentication required');
    });

    it('should restrict access to organization role only', async () => {
      const response = await request(app)
        .get('/api/search/talent')
        .set('Authorization', `Bearer ${playerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('Access denied. Only organizations can access talent search.');
    });

    it('should return all players and creators when no filters applied', async () => {
      const response = await request(app)
        .get('/api/search/talent')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      expect(Array.isArray(response.body.results)).toBe(true);
      expect(response.body.results.length).toBeGreaterThanOrEqual(2);
    });

    it('should filter by role type', async () => {
      const response = await request(app)
        .get('/api/search/talent?roleType=player')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      
      response.body.results.forEach((result: any) => {
        expect(result.role).toBe('player');
      });
    });

    it('should filter by game', async () => {
      const response = await request(app)
        .get('/api/search/talent?game=Valorant')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      
      response.body.results.forEach((result: any) => {
        expect(result.mainGame).toContain('Valorant');
      });
    });

    it('should filter by region for players', async () => {
      const response = await request(app)
        .get('/api/search/talent?roleType=player&region=NA')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      
      response.body.results.forEach((result: any) => {
        expect(result.role).toBe('player');
        expect(result.region).toBe('NA');
      });
    });

    it('should filter by looking for team status', async () => {
      const response = await request(app)
        .get('/api/search/talent?roleType=player&lookingForTeam=true')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      
      response.body.results.forEach((result: any) => {
        expect(result.role).toBe('player');
        expect(result.lookingForTeam).toBe(true);
      });
    });

    it('should include required profile information in results', async () => {
      const response = await request(app)
        .get('/api/search/talent')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      
      response.body.results.forEach((result: any) => {
        expect(result).toHaveProperty('userId');
        expect(result).toHaveProperty('name');
        expect(result).toHaveProperty('role');
        expect(result).toHaveProperty('displayName');
        expect(result).toHaveProperty('mainGame');
        expect(result).toHaveProperty('summary');
        
        if (result.role === 'player') {
          expect(result).toHaveProperty('region');
          expect(result).toHaveProperty('rank');
          expect(result).toHaveProperty('lookingForTeam');
        }
      });
    });

    it('should handle multiple filters combined', async () => {
      const response = await request(app)
        .get('/api/search/talent?roleType=player&game=Valorant&region=NA&lookingForTeam=true')
        .set('Authorization', `Bearer ${orgToken}`);

      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();
      
      // All results should match all filters
      response.body.results.forEach((result: any) => {
        expect(result.role).toBe('player');
        expect(result.mainGame).toContain('Valorant');
        expect(result.region).toBe('NA');
        expect(result.lookingForTeam).toBe(true);
      });
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: ggconnect, Property 20: Talent search filters return matching profiles
     * Validates: Requirements 9.2
     */
    test('Property 20: Talent search filters return matching profiles', async () => {
      // Clean up before test
      await query('DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop20-test%']);
      await query('DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop20-test%']);
      await query('DELETE FROM users WHERE email LIKE $1', ['%prop20-test%']);

      // Create test users with specific attributes
      const testData = [
        {
          role: 'player',
          email: 'prop20-test-player1@example.com',
          profile: { gamerTag: 'Player1', region: 'NA', primaryGame: 'Valorant', rank: 'Diamond', lookingForTeam: true }
        },
        {
          role: 'player',
          email: 'prop20-test-player2@example.com',
          profile: { gamerTag: 'Player2', region: 'EU', primaryGame: 'CS:GO', rank: 'Gold', lookingForTeam: false }
        },
        {
          role: 'creator',
          email: 'prop20-test-creator1@example.com',
          profile: { creatorName: 'Creator1', primaryGame: 'Valorant' }
        },
      ];

      for (const data of testData) {
        const userResult = await query(
          'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
          [`Test ${data.role}`, data.email, 'hashedpassword', data.role]
        );
        const userId = userResult.rows[0].id;

        if (data.role === 'player') {
          await query(
            `INSERT INTO player_profiles (user_id, gamer_tag, region, primary_game, rank, looking_for_team) 
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [userId, data.profile.gamerTag, data.profile.region, data.profile.primaryGame, data.profile.rank, data.profile.lookingForTeam]
          );
        } else if (data.role === 'creator') {
          await query(
            `INSERT INTO creator_profiles (user_id, creator_name, primary_game) 
             VALUES ($1, $2, $3)`,
            [userId, data.profile.creatorName, data.profile.primaryGame]
          );
        }
      }

      // Test filter: roleType=player
      const playerResponse = await request(app)
        .get('/api/search/talent?roleType=player')
        .set('Authorization', `Bearer ${orgToken}`);
      
      expect(playerResponse.status).toBe(200);
      const playerResults = playerResponse.body.results.filter((r: any) => r.displayName.includes('Player'));
      expect(playerResults.length).toBeGreaterThanOrEqual(2);
      playerResults.forEach((result: any) => {
        expect(result.role).toBe('player');
      });

      // Test filter: game=Valorant
      const valorantResponse = await request(app)
        .get('/api/search/talent?game=Valorant')
        .set('Authorization', `Bearer ${orgToken}`);
      
      expect(valorantResponse.status).toBe(200);
      const valorantResults = valorantResponse.body.results.filter((r: any) => 
        r.displayName.includes('Player1') || r.displayName.includes('Creator1')
      );
      expect(valorantResults.length).toBeGreaterThanOrEqual(2);
      valorantResults.forEach((result: any) => {
        expect(result.mainGame).toContain('Valorant');
      });

      // Test filter: region=NA (player only)
      const naResponse = await request(app)
        .get('/api/search/talent?roleType=player&region=NA')
        .set('Authorization', `Bearer ${orgToken}`);
      
      expect(naResponse.status).toBe(200);
      const naResults = naResponse.body.results.filter((r: any) => r.displayName.includes('Player1'));
      expect(naResults.length).toBeGreaterThanOrEqual(1);
      naResults.forEach((result: any) => {
        expect(result.region).toBe('NA');
      });

      // Test filter: lookingForTeam=true
      const lftResponse = await request(app)
        .get('/api/search/talent?roleType=player&lookingForTeam=true')
        .set('Authorization', `Bearer ${orgToken}`);
      
      expect(lftResponse.status).toBe(200);
      const lftResults = lftResponse.body.results.filter((r: any) => r.displayName.includes('Player1'));
      expect(lftResults.length).toBeGreaterThanOrEqual(1);
      lftResults.forEach((result: any) => {
        expect(result.lookingForTeam).toBe(true);
      });

      // Clean up
      await query('DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop20-test%']);
      await query('DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop20-test%']);
      await query('DELETE FROM users WHERE email LIKE $1', ['%prop20-test%']);
    });

    /**
     * Feature: ggconnect, Property 21: Search results include required profile information
     * Validates: Requirements 9.3
     */
    test('Property 21: Search results include required profile information', async () => {
      // Clean up before test
      await query('DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop21-test%']);
      await query('DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop21-test%']);
      await query('DELETE FROM users WHERE email LIKE $1', ['%prop21-test%']);

      // Create test player
      const playerResult = await query(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
        ['Test Player Prop21', 'prop21-test-player@example.com', 'hashedpassword', 'player']
      );
      const playerId = playerResult.rows[0].id;

      await query(
        `INSERT INTO player_profiles (user_id, gamer_tag, region, primary_game, rank, looking_for_team, about_me) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [playerId, 'Prop21Player', 'NA', 'Valorant', 'Immortal', true, 'Test player for property 21']
      );

      // Create test creator
      const creatorResult = await query(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
        ['Test Creator Prop21', 'prop21-test-creator@example.com', 'hashedpassword', 'creator']
      );
      const creatorId = creatorResult.rows[0].id;

      await query(
        `INSERT INTO creator_profiles (user_id, creator_name, primary_game, about_me) 
         VALUES ($1, $2, $3, $4)`,
        [creatorId, 'Prop21Creator', 'League of Legends', 'Test creator for property 21']
      );

      // Search for all talent
      const response = await request(app)
        .get('/api/search/talent')
        .set('Authorization', `Bearer ${orgToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.results).toBeDefined();

      // Find our test results
      const testResults = response.body.results.filter((r: any) => 
        r.displayName.includes('Prop21Player') || r.displayName.includes('Prop21Creator')
      );

      expect(testResults.length).toBeGreaterThanOrEqual(2);

      // Verify each result has required information
      testResults.forEach((result: any) => {
        // Common fields for all results
        expect(result).toHaveProperty('userId');
        expect(result.userId).toBeDefined();
        
        expect(result).toHaveProperty('name');
        expect(result.name).toBeDefined();
        
        expect(result).toHaveProperty('role');
        expect(result.role).toBeDefined();
        
        expect(result).toHaveProperty('displayName');
        expect(result.displayName).toBeDefined();
        
        expect(result).toHaveProperty('mainGame');
        expect(result.mainGame).toBeDefined();
        
        expect(result).toHaveProperty('summary');
        expect(result.summary).toBeDefined();

        // Player-specific fields
        if (result.role === 'player') {
          expect(result).toHaveProperty('region');
          expect(result.region).toBeDefined();
          
          expect(result).toHaveProperty('rank');
          expect(result.rank).toBeDefined();
          
          expect(result).toHaveProperty('lookingForTeam');
          expect(typeof result.lookingForTeam).toBe('boolean');
        }
      });

      // Clean up
      await query('DELETE FROM player_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop21-test%']);
      await query('DELETE FROM creator_profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%prop21-test%']);
      await query('DELETE FROM users WHERE email LIKE $1', ['%prop21-test%']);
    });
  });
});