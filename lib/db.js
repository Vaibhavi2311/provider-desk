import pg from 'pg';

const globalDb = globalThis;
export const pool = globalDb.providerPool ?? new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10
});
if (process.env.NODE_ENV !== 'production') globalDb.providerPool = pool;

export async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize quota and rotation changes across application instances.
    await client.query('SELECT pg_advisory_xact_lock(741852)');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
