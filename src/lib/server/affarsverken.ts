import { error } from '@sveltejs/kit';
import { extractText, getDocumentProxy } from 'unpdf';
import { buildingKey, isBuildingId } from '#lib/address-url.ts';
import type { Address, Building, WasteService } from '#lib/types.ts';
import { parseSchedulePdf, pickupFromIso, type PdfSection } from '#lib/schedule.ts';
import { createCacheStore } from './cache.ts';
import { db } from './db/index.ts';

const HOST = 'https://kundapi.affarsverken.se';
const API = `${HOST}/api/v1`;
const TOKEN_TTL = 25 * 60_000; // the site itself renews after 30 min
const HOUR = 60 * 60_000;
/** Identifies this app to Affärsverken, so they know whom to contact. */
const USER_AGENT = 'Hamtdag (+https://github.com/bztes/vibes-hamtdag)';

const createCache = createCacheStore(db);

let token: { value: Promise<string>; expires: number } | null = null;

/** Anonymous token, the same one affarsverken.se fetches for every visitor (plain-text JWT). */
function getToken(force = false): Promise<string> {
	if (!force && token && token.expires > Date.now()) return token.value;

	const value = fetch(`${API}/open-api/login?BrandName=Affarsverken`, {
		method: 'POST',
		body: '',
		headers: { 'User-Agent': USER_AGENT }
	})
		.then(async (res) => {
			if (!res.ok) throw new Error(`login failed: ${res.status}`);
			const text = (await res.text()).trim().replace(/^"|"$/g, '');
			if (!text) throw new Error('login returned no token');
			return text;
		})
		.catch((e: unknown) => {
			token = null;
			throw e;
		});

	token = { value, expires: Date.now() + TOKEN_TTL };
	return value;
}

/** GET with bearer token; renews the token once on 401. Returns null on 404. */
async function get(url: string): Promise<Response | null> {
	for (const retry of [false, true]) {
		const res = await fetch(url, {
			headers: { Authorization: `Bearer ${await getToken(retry)}`, 'User-Agent': USER_AGENT }
		});
		if (res.status === 401 && !retry) continue;
		if (res.status === 404) return null;
		if (!res.ok) error(502, `Affärsverken svarade med ${res.status}`);
		return res;
	}
	error(502, 'Kunde inte autentisera mot Affärsverken');
}

async function getJson(path: string): Promise<unknown> {
	const res = await get(API + path);
	if (!res) return null;
	const text = await res.text();
	return text ? JSON.parse(text) : null;
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const norm = (s: string) => s.toLowerCase().replace(/[^a-zåäö0-9]/g, '');

const searchCache = createCache<Address[]>('search', { fresh: 24 * HOUR, maxAge: 7 * 24 * HOUR });

export function searchAddresses(q: string): Promise<Address[]> {
	const key = q.trim().toLowerCase().replace(/\s+/g, ' ');
	// `id:` prefix: entries from before building ids are never read again, and are pruned
	return searchCache(`id:${key}`, async () => {
		const data = await getJson(
			`/open-api/waste/buildings/search?address=${encodeURIComponent(key)}`
		);
		if (!Array.isArray(data)) return [];
		const found = data.flatMap((r: Record<string, unknown>): Address[] => {
			const id = str(r.buildingId);
			const address = str(r.address);
			if (!isBuildingId(id) || !address) return [];
			return [{ id, address, showBuildingId: r.showBuildingId === true }];
		});
		void addressCache.set(found.map((a) => [a.id, a.address]));
		return found;
	});
}

/*
 * Affärsverken's building data doesn't name the address (the PDF only has the street),
 * so the full address from search results is kept per building id.
 */
const addressCache = createCache<string>('address', {
	fresh: 365 * 24 * HOUR,
	maxAge: 365 * 24 * HOUR
});

/** Full address of a building, if it has turned up in a search. */
export async function knownAddress(id: string): Promise<string | null> {
	return str(await addressCache.get(id));
}

type PdfData = { sections: PdfSection[]; street: string | null };

/** Downloads and parses the schedule PDF. Failures are non-fatal (JSON data is used instead). */
async function getPdf(pdfPath: string | null): Promise<PdfData | null> {
	if (!pdfPath?.startsWith('/api/')) return null;
	try {
		const res = await get(HOST + pdfPath);
		if (!res) return null;
		const pdf = await getDocumentProxy(new Uint8Array(await res.arrayBuffer()), {
			verbosity: 0
		});
		const { text } = await extractText(pdf, { mergePages: true });
		// header line "Anläggning Ronnebygatan 1" (street without town)
		const street = str(text.match(/^[ \t]*Anläggning[ \t]+(.+)$/im)?.[1]);
		return { sections: parseSchedulePdf(text), street };
	} catch (e) {
		console.error('schema.pdf could not be parsed', e);
		return null;
	}
}

const buildingCache = createCache<Building | null>('building', {
	fresh: 6 * HOUR,
	maxAge: 30 * 24 * HOUR
});

/** Waste services of a building, by Affärsverken's building id (e.g. `80001741`). */
export async function getBuilding(id: string): Promise<Building | null> {
	const [building, known] = await Promise.all([loadBuilding(id), knownAddress(id)]);
	if (!building) return null;
	const address = known ?? building.address;
	// unknown ids are answered with an empty building, not a 404
	if (!address && building.services.every((s) => s.pickups.length === 0)) return null;
	return { ...building, address };
}

function loadBuilding(id: string): Promise<Building | null> {
	return buildingCache(id, async () => {
		const data = (await getJson(
			`/open-api/waste/buildings/${encodeURIComponent(buildingKey(id))}`
		)) as Record<string, unknown> | null;
		if (!data) return null;

		const pdf = await getPdf(str(data.pdf));
		const sections = pdf?.sections ?? [];
		const used = new Set<PdfSection>();
		const raw = Array.isArray(data.services) ? (data.services as Record<string, unknown>[]) : [];

		const services = raw.map((s): WasteService => {
			const title = str(s.title) ?? 'Avfall';
			const size = Number(s.binSize);
			// same title can appear more than once (e.g. two bins): match in order
			const section = sections.find((p) => !used.has(p) && norm(p.title) === norm(title));
			if (section) used.add(section);
			const next = pickupFromIso(s.nextPickup);
			return {
				title,
				serviceId: section?.serviceId ?? null,
				binSize: size ? `${size} ${str(s.binSizeUnit) ?? ''}`.trim() : null,
				frequency: str(s.pickupFrequencyDescription),
				pickups: section?.pickups.length ? section.pickups : next ? [next] : []
			};
		});

		// services only present in the PDF
		for (const p of sections)
			if (!used.has(p))
				services.push({
					title: p.title,
					serviceId: p.serviceId,
					binSize: null,
					frequency: null,
					pickups: p.pickups
				});

		// the full address is added by `getBuilding`, as it may turn up in a search later
		return { id, address: str(data.address) ?? pdf?.street ?? '', services };
	});
}
