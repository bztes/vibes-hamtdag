import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Responses from Affärsverken, see `src/lib/server/cache.ts`. */
export const cache = sqliteTable(
	'cache',
	{
		/** Kind of entry, e.g. "search" or "building". */
		ns: text('ns').notNull(),
		key: text('key').notNull(),
		value: text('value', { mode: 'json' }).notNull(),
		/** Unix time in ms. */
		fetchedAt: integer('fetched_at').notNull()
	},
	(t) => [primaryKey({ columns: [t.ns, t.key] }), index('cache_fetched_at_idx').on(t.fetchedAt)]
);
