import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { createClient } from '@libsql/client';
import { building } from '$app/env';
import { dbFile } from './location.ts';
import * as schema from './schema.ts';
import { DATA_DIR } from '$app/env/private';

const dataDir = path.resolve(DATA_DIR);
// `vite build` imports this to analyse the app: don't touch the real database then.
if (!building) mkdirSync(dataDir, { recursive: true });

const client = createClient({
	url: building ? ':memory:' : `file:${dbFile(dataDir)}`
});

export const db = drizzle(client, { schema });

let migrated: Promise<void> | undefined;

/** Creates/updates all tables. */
export function ensureDb() {
	migrated ??= (async () => {
		await client.execute('PRAGMA journal_mode = WAL');
		await client.execute('PRAGMA synchronous = NORMAL');
		await client.execute('PRAGMA busy_timeout = 5000');
		await migrate(db, { migrationsFolder: path.resolve('drizzle') });
	})();
	return migrated;
}
