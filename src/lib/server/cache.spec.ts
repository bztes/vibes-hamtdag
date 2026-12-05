import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createCacheStore } from './cache.ts';
import * as schema from './db/schema.ts';

const opts = { fresh: 1000, maxAge: 10_000 };

async function setup(url = ':memory:') {
	const db = drizzle(createClient({ url }), { schema });
	await migrate(db, { migrationsFolder: 'drizzle' });
	let time = 0;
	const createCache = createCacheStore(db, () => time);
	return {
		cache: createCache<string>('test', opts),
		tick: (ms: number) => (time += ms)
	};
}

describe('createCacheStore', () => {
	it('serves fresh entries without loading again', async () => {
		const { cache, tick } = await setup();
		const load = vi.fn(() => Promise.resolve('a'));
		expect(await cache('k', load)).toBe('a');
		tick(500);
		expect(await cache('k', load)).toBe('a');
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('serves stale entries immediately and refreshes in the background', async () => {
		const { cache, tick } = await setup();
		await cache('k', () => Promise.resolve('old'));
		tick(2000);
		const load = vi.fn(() => Promise.resolve('new'));
		expect(await cache('k', load)).toBe('old');
		await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
		await new Promise((r) => setTimeout(r));
		expect(await cache('k', load)).toBe('new');
	});

	it('reloads expired entries before answering, but falls back to them on failure', async () => {
		const { cache, tick } = await setup();
		await cache('k', () => Promise.resolve('old'));
		tick(20_000);
		expect(await cache('k', () => Promise.resolve('new'))).toBe('new');
		tick(20_000);
		expect(await cache('k', () => Promise.reject(new Error('down')))).toBe('new');
	});

	it('throws when there is nothing cached and loading fails', async () => {
		const { cache } = await setup();
		await expect(cache('k', () => Promise.reject(new Error('down')))).rejects.toThrow('down');
	});

	it('shares one in-flight load between concurrent callers', async () => {
		const { cache } = await setup();
		const load = vi.fn(() => new Promise<string>((r) => setTimeout(() => r('a'), 10)));
		const results = await Promise.all([cache('k', load), cache('k', load), cache('k', load)]);
		expect(results).toEqual(['a', 'a', 'a']);
		expect(load).toHaveBeenCalledTimes(1);
	});

	it('stores and reads values directly with set/get', async () => {
		const { cache } = await setup();
		expect(await cache.get('a')).toBeUndefined();
		await cache.set([
			['a', '1'],
			['b', '2']
		]);
		await cache.set([['a', '3']]);
		expect([await cache.get('a'), await cache.get('b')]).toEqual(['3', '2']);
		expect(await cache('a', () => Promise.resolve('loaded'))).toBe('3');
	});

	describe('in a database file', () => {
		const dir = mkdtempSync(join(tmpdir(), 'cache-test-'));
		afterAll(() => rmSync(dir, { recursive: true, force: true }));

		it('survives a restart (new store, same file)', async () => {
			const url = `file:${join(dir, 'cache.db')}`;
			await (await setup(url)).cache('k', () => Promise.resolve('persisted'));
			const load = vi.fn(() => Promise.resolve('reloaded'));
			expect(await (await setup(url)).cache('k', load)).toBe('persisted');
			expect(load).not.toHaveBeenCalled();
		});
	});
});
