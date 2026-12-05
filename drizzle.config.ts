import { defineConfig } from 'drizzle-kit';
import { dataDirFrom, dbFile } from './src/lib/server/db/location.ts';

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	dialect: 'sqlite',
	dbCredentials: { url: `file:${dbFile(dataDirFrom(process.env.DATA_DIR))}` },
	verbose: true,
	strict: true
});
