import { describe, expect, it } from 'vitest';
import { isoWeekMonday, parseSchedulePdf, pickupFromIso } from './schedule.ts';
import { buildCalendar } from './ical.ts';

// Shape of the text unpdf extracts from Affärsverken's schema.pdf (incl. a page break
// in the middle of "Metallförp." and a week-based "Slam" pickup).
const PDF_TEXT = [
	'Fastighet EXEMPEL 1:1',
	'Anläggning Exempelvägen 1',
	'Restavfall',
	'Tjänst: 100001',
	'mån 07 dec 2026 mån 21 dec 2026 mån 11 jan 2027 mån 25 jan 2027',
	'Metallförp.',
	'Tjänst: 100002',
	'tor 24 dec 2026 tor 28 jan 2027',
	'Förändringar i hämtningstider',
	'Informationen baseras på ordinarie hämtningstider. Vid förändringar som kan uppstå i samband med helgdagar,',
	'väderförhållanden eller annan oförutsedd händelse besök www.affarsverken.se för aktuell information.',
	'Fastighet EXEMPEL 1:1',
	'Anläggning Exempelvägen 1',
	'tor 22 apr 2027 tor 20 maj 2027',
	'Slam',
	'Tjänst: 100003',
	'vecka 38 2027'
].join('\n');

describe('parseSchedulePdf', () => {
	const sections = parseSchedulePdf(PDF_TEXT);

	it('finds every service section', () => {
		expect(sections.map((s) => [s.title, s.serviceId])).toEqual([
			['Restavfall', '100001'],
			['Metallförp.', '100002'],
			['Slam', '100003']
		]);
	});

	it('reads all dates of a section', () => {
		expect(sections[0].pickups.map((p) => p.date)).toEqual([
			'2026-12-07',
			'2026-12-21',
			'2027-01-11',
			'2027-01-25'
		]);
	});

	it('continues a section across a page break', () => {
		expect(sections[1].pickups.map((p) => p.date)).toEqual([
			'2026-12-24',
			'2027-01-28',
			'2027-04-22',
			'2027-05-20'
		]);
	});

	it('turns "vecka 38 2027" into Monday–Friday of that ISO week', () => {
		expect(sections[2].pickups).toEqual([{ date: '2027-09-20', days: 5, week: 38 }]);
	});
});

describe('isoWeekMonday', () => {
	it.each([
		[2027, 38, '2027-09-20'],
		[2026, 1, '2025-12-29'],
		[2026, 53, '2026-12-28']
	])('%i v%i → %s', (y, w, expected) => expect(isoWeekMonday(y, w)).toBe(expected));
});

describe('pickupFromIso', () => {
	it.each([
		['2026-12-07', { date: '2026-12-07', days: 1 }],
		['', null],
		[null, null],
		['2026-02-30', null]
	])('%s', (input, expected) => expect(pickupFromIso(input)).toEqual(expected));
});

describe('buildCalendar', () => {
	const ics = buildCalendar(
		{
			id: '80000001',
			address: 'Exempelvägen 1, Karlskrona',
			services: [
				{
					title: 'Restavfall',
					serviceId: '100001',
					binSize: '190 L',
					frequency: 'Måndag varannan vecka',
					pickups: [
						{ date: '2026-12-07', days: 1 },
						{ date: '2026-12-21', days: 1 }
					]
				},
				{
					title: 'Slam',
					serviceId: '100003',
					binSize: null,
					frequency: null,
					pickups: [{ date: '2027-09-20', days: 5, week: 38 }]
				},
				{ title: 'Fyrfack 1', serviceId: null, binSize: null, frequency: null, pickups: [] }
			]
		},
		{ reminderHour: 18, now: new Date('2026-12-05T00:00:00Z') }
	);

	it('produces one event per pickup', () => {
		expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
		expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
		expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
		expect(ics).not.toContain('Fyrfack');
	});

	it('writes all-day and week events', () => {
		expect(ics).toContain('SUMMARY:Restavfall (190 L)');
		expect(ics).toContain('DTSTART;VALUE=DATE:20261207\r\nDTEND;VALUE=DATE:20261208');
		expect(ics).toContain('SUMMARY:Slam – vecka 38');
		expect(ics).toContain('DTSTART;VALUE=DATE:20270920\r\nDTEND;VALUE=DATE:20270925');
		expect(ics).toContain('UID:80000001-100001-20261207@hamtdag');
	});

	it('escapes text and adds the reminder', () => {
		expect(ics).toContain('LOCATION:Exempelvägen 1\\, Karlskrona');
		expect(ics).toContain('TRIGGER:-PT6H');
	});

	it('folds long lines to 75 octets', () => {
		for (const line of ics.split('\r\n'))
			expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
	});
});
