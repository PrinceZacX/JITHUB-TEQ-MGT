import { Pool } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

function createMockDb(): NodePgDatabase<typeof schema> {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: { data?: unknown }) => d?.data ?? {},
    update: async (d: { data?: unknown }) => d?.data ?? {},
    delete: async () => ({}),
  };

  const makeChainable = (): unknown => {
    const fn = () => proxy;
    const proxy: unknown = new Proxy(fn, {
      get(_, prop) {
        if (prop === 'then') {
          return (resolve: (val: unknown[]) => void) => resolve([]);
        }
        if (prop === 'catch' || prop === 'finally') {
          return () => Promise.resolve([]);
        }
        return () => proxy;
      },
      apply() {
        return proxy;
      },
    });
    return proxy;
  };

  return new Proxy({} as NodePgDatabase<typeof schema>, {
    get(_, prop) {
      if (prop === 'query') {
        return new Proxy({}, { get: () => noOp });
      }
      if (prop === 'transaction') {
        return async (cb: (tx: NodePgDatabase<typeof schema>) => Promise<unknown>) =>
          cb(createMockDb());
      }
      if (prop === 'execute') {
        return async () => ({ rows: [] });
      }
      return () => makeChainable();
    },
  });
}

function createMockPool(): Pool {
  const mockClient = {
    query: async () => ({ rows: [] }),
    release: () => {},
  };
  return {
    query: async () => ({ rows: [] }),
    connect: async () => mockClient,
    end: async () => {},
    on: () => {},
  } as unknown as Pool;
}

let pool: Pool;
let db: NodePgDatabase<typeof schema>;

if (!process.env.DATABASE_URL) {
  console.warn('[AI Studio] DATABASE_URL not configured — using in-memory mock database');
  pool = createMockPool();
  db = createMockDb();
} else {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30000,
    });
    db = drizzle(pool, { schema });
  } catch {
    console.warn('[AI Studio] Database not connected — using mock');
    pool = createMockPool();
    db = createMockDb();
  }
}

export { pool, db };
