import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/postgres';
import { migrate } from 'drizzle-orm/postgres/migrator';

const migrationsFolder = fileURLToPath(new URL('../drizzle', import.meta.url));

/*
 * Applies the checked-in migrations through the app's own driver. `drizzle-kit migrate` would
 * pick Bun.SQL when run under Bun; this keeps migrations, tests and the app on one driver.
 */
export async function migrateDatabase(url: string) {
    const db = drizzle(url);
    try {
        await migrate(db, { migrationsFolder });
    } finally {
        await db.$client.end();
    }
}

if (import.meta.main) {
    const { dbEnv } = await import('@repo/env/db');
    await migrateDatabase(dbEnv.MIGRATION_DATABASE_URL ?? dbEnv.DATABASE_URL);
}
