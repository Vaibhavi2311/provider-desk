import { existsSync, readFileSync } from 'node:fs';
if (existsSync('.env')) process.loadEnvFile('.env');
const { pool } = await import('../lib/db.js');
try {
  await pool.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  console.log('Schema and seed data are ready.');
} finally { await pool.end(); }
