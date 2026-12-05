/*
 * Where the sqlite database lives. Plain module without `$app` imports,
 * so `drizzle.config.ts` (run by drizzle-kit, outside of Vite) can use it too.
 */
import path from 'node:path';

/** `DATA_DIR`, trimmed; `./data` when unset or blank. */
export const dataDirFrom = (value: string | undefined) => value?.trim() || './data';

export const dbFile = (dataDir: string) => path.join(dataDir, 'app.db');
