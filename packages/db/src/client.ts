import { dbEnv } from '@repo/env/db';
import { drizzle } from 'drizzle-orm/postgres';
import { relations } from './schema';

// Drizzle's own Postgres driver. Its pool replaces a connection that dies while idle (Postgres
// restart, pooler timeout, network blip) by itself, and rejects a checkout after 30 seconds
// rather than hanging when every connection is busy.
export const db = drizzle(dbEnv.DATABASE_URL, { relations });
