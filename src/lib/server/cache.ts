import { and, eq, lt, sql } from 'drizzle-orm';
import type { LibSQLDatabase } from 'drizzle-orm/libsql';
import { cache } from './db/schema.ts';

export type CacheOptions = {
	/** Younger than this: served straight from the cache. */
	fresh: number;
	/**
	 * Younger than this (but not fresh): served from the cache while a background refresh runs.
	 * Older entries are refreshed before answering, and deleted eventually.
	 * Whatever is stored is also served when a refresh fails.
	 */
	maxAge: number;
};

type Db = LibSQLDatabase<Record<string, unknown>>;

const PRUNE_EVERY = 60 * 60_000;

/**
 * Persistent stale-while-revalidate cache in the Drizzle `cache` table.
 * Values must be JSON-serialisable. Concurrent loads of the same key share one promise.
 * Database errors are logged and treated as cache misses, so a broken DB never breaks the app.
 */
export function createCacheStore(db: Db, now = () => Date.now()) {
	const inflight = new Map<string, Promise<unknown>>();
	const lastPrune = new Map<string, number>();

	const warn = (what: string) => (e: unknown) => console.error(`cache: ${what} failed`, e);

	return function createCache<T>(ns: string, { fresh, maxAge }: CacheOptions) {
		async function prune() {
			if (now() - (lastPrune.get(ns) ?? -Infinity) < PRUNE_EVERY) return;
			lastPrune.set(ns, now());
			await db.delete(cache).where(and(eq(cache.ns, ns), lt(cache.fetchedAt, now() - maxAge)));
		}

		async function read(key: string) {
			const [row] = await db
				.select({ value: cache.value, fetchedAt: cache.fetchedAt })
				.from(cache)
				.where(and(eq(cache.ns, ns), eq(cache.key, key)))
				.catch((e: unknown) => (warn('read')(e), []));
			return row;
		}

		/** One upsert for all entries. Never rejects. */
		async function write(entries: [key: string, value: T][]) {
			if (!entries.length) return;
			const fetchedAt = now();
			await db
				.insert(cache)
				.values(entries.map(([key, value]) => ({ ns, key, value, fetchedAt })))
				.onConflictDoUpdate({
					target: [cache.ns, cache.key],
					set: { value: sql`excluded.value`, fetchedAt: sql`excluded.fetched_at` }
				})
				.catch(warn('write'));
		}

		function refresh(key: string, load: () => Promise<T>): Promise<T> {
			const id = `${ns}\0${key}`;
			let p = inflight.get(id) as Promise<T> | undefined;
			if (!p) {
				p = load().then(async (value) => {
					await write([[key, value]]);
					return value;
				});
				p.finally(() => inflight.delete(id)).catch(() => {});
				inflight.set(id, p);
			}
			return p;
		}

		async function cached(key: string, load: () => Promise<T>): Promise<T> {
			void prune().catch(warn('prune'));

			const row = await read(key);
			const age = row ? now() - row.fetchedAt : Infinity;

			if (row && age < fresh) return row.value as T;

			if (row && age < maxAge) {
				refresh(key, load).catch(warn(`refresh (${ns})`));
				return row.value as T;
			}

			try {
				return await refresh(key, load);
			} catch (e) {
				if (row) return row.value as T; // upstream down: better old than nothing
				throw e;
			}
		}

		return Object.assign(cached, {
			/** Stored value regardless of age, without loading. */
			async get(key: string): Promise<T | undefined> {
				void prune().catch(warn('prune'));
				return (await read(key))?.value as T | undefined;
			},
			/** Stores values directly, e.g. ones that came along with another response. */
			set(entries: [key: string, value: T][]): Promise<void> {
				void prune().catch(warn('prune'));
				return write(entries);
			}
		});
	};
}
