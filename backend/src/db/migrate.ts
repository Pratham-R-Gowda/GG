import fs from 'fs';
import path from 'path';
import { query, testConnection, closePool } from './connection';

/**
 * Run database migrations
 */
async function runMigrations(): Promise<void> {
  console.log('Starting database migration...');

  try {
    // Test database connection first
    const isConnected = await testConnection();
    if (!isConnected) {
      throw new Error('Failed to connect to database');
    }

    // Read the schema SQL file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

    console.log('Executing schema migration...');
    
    // Execute the schema SQL
    await query(schemaSql);

    console.log('Executing additional migrations...');
    const migrationsPath = path.join(__dirname, 'migrations');
    if (fs.existsSync(migrationsPath)) {
      const files = fs.readdirSync(migrationsPath).filter(file => file.endsWith('.sql')).sort();
      for (const file of files) {
        console.log(`Running migration: ${file}`);
        const filePath = path.join(migrationsPath, file);
        const fileSql = fs.readFileSync(filePath, 'utf-8');
        await query(fileSql);
      }
    }

    console.log('✅ Database migration completed successfully!');
    console.log('Tables created:');
    console.log('  - users');
    console.log('  - player_profiles');
    console.log('  - creator_profiles');
    console.log('  - organization_profiles');
    console.log('  - portfolio_items');
    console.log('  - posts');
    console.log('  - shortlists');
    console.log('  - shortlist_members');
    console.log('Indexes created for performance optimization');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await closePool();
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Migration process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration process failed:', error);
      process.exit(1);
    });
}

export default runMigrations;
