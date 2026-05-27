// Global timeout for all tests
jest.setTimeout(300000);

// Global test setup and teardown
beforeAll(async () => {
  // Ensure clean database state before all tests
  console.log('🧹 Setting up test environment...');
});

afterAll(async () => {
  // Clean up after all tests
  console.log('🧹 Cleaning up test environment...');
  
  // Close database connections
  const { closePool } = require('./src/db/connection');
  await closePool();
});