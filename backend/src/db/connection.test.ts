import { query, testConnection, closePool } from './connection';

describe('Database Connection', () => {
  afterAll(async () => {
    await closePool();
  });

  test('should connect to database successfully', async () => {
    const isConnected = await testConnection();
    expect(isConnected).toBe(true);
  });

  test('should execute a simple query', async () => {
    const result = await query('SELECT 1 + 1 AS result');
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].result).toBe(2);
  });

  test('should handle query with parameters', async () => {
    const result = await query('SELECT $1::text AS value', ['test']);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].value).toBe('test');
  });
});
