import type { Pickup } from './types.ts';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const DAY = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) =>
	`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
export const addDays = (iso: string, days: number) =>
	isoDate(new Date(Date.parse(iso + 'T00:00:00Z') + days * DAY));

function make(y: number, mo: number, d: number) {
	const date = new Date(Date.UTC(y, mo - 1, d));
	return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? isoDate(date) : null;
}

/** Monday of ISO week `week` in `year`. */
export function isoWeekMonday(year: number, week: number) {
	const jan4 = new Date(Date.UTC(year, 0, 4));
	const monday = Date.UTC(year, 0, 4) - ((jan4.getUTCDay() + 6) % 7) * DAY;
	return isoDate(new Date(monday + (week - 1) * 7 * DAY));
}

/** `YYYY-MM-DD` (as in the JSON `nextPickup`) → Pickup, empty string → null. */
export function pickupFromIso(value: unknown): Pickup | null {
	const m = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})/);
	const date = m && make(+m[1], +m[2], +m[3]);
	return date ? { date, days: 1 } : null;
}

const DATE_RE = new RegExp(`(\\d{1,2}) (${MONTHS.join('|')})[a-zåäö]* (\\d{4})`, 'gi');
const WEEK_RE = /vecka (\d{1,2}) (\d{4})/gi;

/** All pickups mentioned in one line of PDF text ("mån 07 dec 2026 …", "vecka 38 2027"). */
export function pickupsInLine(line: string): Pickup[] {
	const out: Pickup[] = [];
	for (const m of line.matchAll(DATE_RE)) {
		const date = make(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
		if (date) out.push({ date, days: 1 });
	}
	for (const m of line.matchAll(WEEK_RE)) {
		const week = +m[1];
		if (week >= 1 && week <= 53) out.push({ date: isoWeekMonday(+m[2], week), days: 5, week });
	}
	return out;
}

export type PdfSection = { title: string; serviceId: string; pickups: Pickup[] };

/**
 * Parses the text of Affärsverken's `schema.pdf`:
 *
 *   Restavfall
 *   Tjänst: 289656
 *   mån 07 dec 2026 mån 21 dec 2026 …
 *
 * Sections may continue across page breaks (after a repeated "Fastighet/Anläggning" header).
 */
export function parseSchedulePdf(text: string): PdfSection[] {
	const lines = text
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean);
	const sections: PdfSection[] = [];
	let current: PdfSection | null = null;

	for (let i = 0; i < lines.length; i++) {
		const service = lines[i + 1]?.match(/^Tjänst:\s*(\S+)/i);
		if (service) {
			current = { title: lines[i], serviceId: service[1], pickups: [] };
			sections.push(current);
			i++;
		} else if (current) {
			current.pickups.push(...pickupsInLine(lines[i]));
		}
	}

	for (const s of sections) {
		s.pickups.sort((a, b) => a.date.localeCompare(b.date));
		s.pickups = s.pickups.filter((p, i, all) => i === 0 || all[i - 1].date !== p.date);
	}
	return sections;
}
