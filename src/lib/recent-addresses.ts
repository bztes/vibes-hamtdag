/** Recently viewed addresses, kept in the browser's localStorage, newest first. */

export type RecentAddress = { id: string; address: string };

const KEY = 'hamtdag-recent-addresses';
const MAX = 5;

const isRecent = (r: unknown): r is RecentAddress =>
	!!r &&
	typeof r === 'object' &&
	'id' in r &&
	typeof r.id === 'string' &&
	'address' in r &&
	typeof r.address === 'string';

export function loadRecent(): RecentAddress[] {
	try {
		const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		return Array.isArray(v) ? v.filter(isRecent) : [];
	} catch {
		return [];
	}
}

function save(list: RecentAddress[]) {
	try {
		localStorage.setItem(KEY, JSON.stringify(list));
	} catch {
		// storage full or blocked: recent addresses are a nicety
	}
}

/** Moves the address to the front of the list. */
export function addRecent(entry: RecentAddress) {
	save([entry, ...loadRecent().filter((r) => r.id !== entry.id)].slice(0, MAX));
}

export function removeRecent(id: string) {
	save(loadRecent().filter((r) => r.id !== id));
}
