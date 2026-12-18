import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

const isNeon = process.env.DATABASE_URL?.includes('sslmode=require');

let pool: Pool;
let db: NodePgDatabase<typeof schema>;

if (!process.env.DATABASE_URL) {
  throw new Error(
    'DATABASE_URL is not configured. Set DATABASE_URL environment variable before starting the application.'
  );
}

try {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ssl: isNeon
      ? { rejectUnauthorized: false }
      : undefined,
  });

  pool.on('error', (err) => {
    console.error('Unexpected database pool error:', err);
  });

  db = drizzle(pool, { schema });
} catch (error) {
  console.error('Failed to connect to database:', error);
  throw error;
}

export { pool, db };

export async function query(text: string, params?: unknown[]) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    if (duration > 1000) {
      console.log(`Slow query (${duration}ms): ${text.substring(0, 200)}`);
    }
    return result;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

export async function getClient() {
  const client = await pool.connect();
  const query = client.query.bind(client);
  const release = client.release.bind(client);
  client.release = () => {
    release();
  };
  return { client, query, release };
}

export default pool;
