import * as v from 'valibot';
import { query } from '$app/server';
import { BUILDING_ID_RE, MIN_QUERY_LENGTH } from '#lib/address-url.ts';
import { getBuilding, searchAddresses } from '#lib/server/affarsverken.ts';
import type { Building } from '#lib/types.ts';

/** Address autocomplete. Cached on the server for 24 h per normalised query. */
export const search = query(v.pipe(v.string(), v.trim(), v.maxLength(100)), async (q) => {
	if (q.length < MIN_QUERY_LENGTH) return [];
	return searchAddresses(q);
});

/**
 * Waste services for one building. Cached on the server for 6 h.
 * Never throws: the page awaits it during server rendering, where an error would fail the whole page.
 */
export const building = query(
	v.pipe(v.string(), v.regex(BUILDING_ID_RE)),
	async (id): Promise<{ building: Building | null; failed: boolean }> => {
		try {
			return { building: await getBuilding(id), failed: false };
		} catch (e) {
			console.error('building could not be loaded', e);
			return { building: null, failed: true };
		}
	}
);
