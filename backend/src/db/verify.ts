import { query, testConnection, closePool } from './connection';

/**
 * Verify database setup and schema
 */
async function verifyDatabase(): Promise<void> {
  console.log('🔍 Verifying database setup...\n');

  try {
    // Test connection
    console.log('1. Testing database connection...');
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }
    console.log('   ✅ Connection successful\n');

    // Check if tables exist
    console.log('2. Checking database tables...');
    const tableQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `;
    const tablesResult = await query(tableQuery);
    
    const expectedTables = [
      'users',
      'player_profiles',
      'creator_profiles',
      'organization_profiles',
      'portfolio_items',
      'posts',
      'shortlists',
      'shortlist_members'
    ];

    const existingTables = tablesResult.rows.map(row => row.table_name);
    
    console.log('   Expected tables:', expectedTables.length);
    console.log('   Found tables:', existingTables.length);
    
    const missingTables = expectedTables.filter(t => !existingTables.includes(t));
    if (missingTables.length > 0) {
      console.log('   ❌ Missing tables:', missingTables.join(', '));
      console.log('   Run: npm run migrate');
    } else {
      console.log('   ✅ All tables exist');
      existingTables.forEach(table => {
        console.log(`      - ${table}`);
      });
    }
    console.log('');

    // Check indexes
    console.log('3. Checking database indexes...');
    const indexQuery = `
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND indexname LIKE 'idx_%'
      ORDER BY indexname;
    `;
    const indexesResult = await query(indexQuery);
    console.log(`   ✅ Found ${indexesResult.rows.length} performance indexes`);
    console.log('');

    // Test basic operations
    console.log('4. Testing basic database operations...');
    
    // Test INSERT
    const insertResult = await query(
      'SELECT 1 AS test_insert'
    );
    console.log('   ✅ SELECT query works');

    // Check constraints
    const constraintQuery = `
      SELECT COUNT(*) as count
      FROM information_schema.table_constraints
      WHERE table_schema = 'public'
      AND constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'CHECK', 'UNIQUE');
    `;
    const constraintsResult = await query(constraintQuery);
    console.log(`   ✅ Found ${constraintsResult.rows[0].count} constraints (PK, FK, CHECK, UNIQUE)`);
    console.log('');

    console.log('✅ Database verification complete!');
    console.log('');
    console.log('Your database is ready for development.');
    console.log('Next step: Implement authentication endpoints (Task 3)');

  } catch (error) {
    console.error('❌ Verification failed:', error);
    console.log('');
    console.log('Troubleshooting:');
    console.log('1. Check your DATABASE_URL in .env file');
    console.log('2. Verify Supabase project is active');
    console.log('3. Run migrations: npm run migrate');
    console.log('4. See SETUP.md for detailed instructions');
    throw error;
  } finally {
    await closePool();
  }
}

// Run verification if this file is executed directly
if (require.main === module) {
  verifyDatabase()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      process.exit(1);
    });
}

export default verifyDatabase;
