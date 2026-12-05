/**
 * Page URLs: `/<building id>`, e.g. `/80001741`.
 * The building id is Affärsverken's "Anl." number; it is unique, unlike the address.
 */

/** Building id as Affärsverken uses it, e.g. `80001741` or `0613101`. */
export const BUILDING_ID_RE = /^\d{1,15}$/;

/** Shorter address searches are not sent to Affärsverken. */
export const MIN_QUERY_LENGTH = 3;

export const isBuildingId = (s: string | null | undefined): s is string =>
	!!s && BUILDING_ID_RE.test(s);

/** Building key for Affärsverken's API: base64 JSON, of which only `BuildingId` matters. */
export const buildingKey = (id: string) =>
	btoa(JSON.stringify({ Address: '', BuildingId: id, ShowBuildingId: false, Query: null }));

/**
 * Building id from an old-style id (`?b=…`, `/kalender/<id>.ics`): Affärsverken's building key
 * as URL-safe base64, e.g. `eyJBZGRyZXNzIjoi…`. Null if it can't be read.
 */
export function idFromLegacyKey(key: string): string | null {
	if (key.length > 600) return null;
	try {
		// atob accepts base64 without `=` padding
		const v: unknown = JSON.parse(atob(key.replace(/-/g, '+').replace(/_/g, '/')));
		if (v && typeof v === 'object' && 'BuildingId' in v && typeof v.BuildingId === 'string') {
			return isBuildingId(v.BuildingId) ? v.BuildingId : null;
		}
	} catch {
		// not base64 JSON
	}
	return null;
}

/** Cookie with the building id of the last chosen address; the start page redirects there. */
export const LAST_ADDRESS_COOKIE = 'hamtdag-last-address';

/** Remembers the building id in the browser for one year. */
export function rememberAddress(id: string) {
	const secure = location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `${LAST_ADDRESS_COOKIE}=${id}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}

/** Forgets the remembered building id, if it is this one. */
export function forgetAddress(id: string) {
	if (document.cookie.split('; ').includes(`${LAST_ADDRESS_COOKIE}=${id}`)) {
		document.cookie = `${LAST_ADDRESS_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
	}
}
