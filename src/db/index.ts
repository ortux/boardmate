import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import type { Pool as PgPool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import * as schema from './schema.ts';

const { Pool } = pg;

declare global {
  var _postgresPool: PgPool | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.SQL_HOST || process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

export const createPool = (): PgPool => {
  if (!global._postgresPool) {
    if (process.env.SQL_HOST) {
      global._postgresPool = new Pool({
        host: process.env.SQL_HOST,
        port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });
    } else {
      const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
      const isServerless = Boolean(process.env.VERCEL);
      global._postgresPool = new Pool({
        connectionString,
        ssl: connectionString && !connectionString.includes('localhost')
          ? { rejectUnauthorized: false }
          : undefined,
        max: isServerless ? 1 : 10,
        idleTimeoutMillis: isServerless ? 5000 : 30000,
        connectionTimeoutMillis: 15000,
        allowExitOnIdle: isServerless,
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });

function isTransientConnectionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  if (err.code === '53300' || err.code === '57P03') return true;
  const msg = (err.message || '').toLowerCase();
  return (
    msg.includes('too many clients') ||
    msg.includes('remaining connection slots') ||
    msg.includes('timeout exceeded when trying to connect') ||
    msg.includes('connection terminated unexpectedly')
  );
}

async function waitWithJitter(baseMs: number): Promise<void> {
  const jitter = Math.floor(Math.random() * 120);
  await new Promise((resolve) => setTimeout(resolve, baseMs + jitter));
}

async function connectWithRetry(): Promise<PoolClient> {
  const delays = [250, 600];
  let lastError: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await pool.connect();
    } catch (error) {
      lastError = error;
      if (attempt < delays.length && isTransientConnectionError(error)) {
        await waitWithJitter(delays[attempt]);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  const delays = [250, 600];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await pool.query<T>(text, params);
    } catch (error) {
      if (attempt < delays.length && isTransientConnectionError(error)) {
        await waitWithJitter(delays[attempt]);
        continue;
      }
      console.error('Database query failed:', error);
      throw new Error('A database error occurred. Please try again later.', { cause: error });
    }
  }
  throw new Error('A database error occurred. Please try again later.');
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  let client: PoolClient;
  try {
    client = await connectWithRetry();
  } catch (error) {
    console.error('Database connection failed for transaction:', error);
    throw new Error('Transaction failed. Please try again later.', { cause: error });
  }
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr) {
      console.error('Transaction rollback failed:', rollbackErr);
    }
    console.error('Database transaction failed:', error);
    throw new Error('Transaction failed. Please try again later.', { cause: error });
  } finally {
    client.release();
  }
}
