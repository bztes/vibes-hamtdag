import type { Building } from './types.ts';
import { addDays } from './schedule.ts';

export type CalendarOptions = {
	/** Reminder hour on the evening before (1-23), or null for no reminder. */
	reminderHour?: number | null;
	now?: Date;
};

/** Escape TEXT values (RFC 5545 §3.3.11). */
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');

const encoder = new TextEncoder();

/** Fold lines longer than 75 octets (RFC 5545 §3.1). */
function fold(line: string) {
	if (encoder.encode(line).length <= 75) return line;
	const parts: string[] = [];
	let current = '';
	let size = 0;
	for (const ch of line) {
		const n = encoder.encode(ch).length;
		if (size + n > (parts.length ? 74 : 75)) {
			parts.push(current);
			current = '';
			size = 0;
		}
		current += ch;
		size += n;
	}
	parts.push(current);
	return parts.join('\r\n ');
}

const compact = (iso: string) => iso.replace(/-/g, '');
const slug = (s: string) =>
	s
		.toLowerCase()
		.normalize('NFD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');

export function buildCalendar(building: Building, opts: CalendarOptions = {}): string {
	const dtstamp = `DTSTAMP:${stamp(opts.now ?? new Date())}`;
	const location = building.address && `LOCATION:${esc(building.address)}`;
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//hamtdag//SV',
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		`X-WR-CALNAME:${esc(`Sophämtning ${building.address}`.trim())}`,
		'X-WR-TIMEZONE:Europe/Stockholm',
		'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
		'X-PUBLISHED-TTL:PT12H'
	];

	for (const service of building.services) {
		const name = service.binSize ? `${service.title} (${service.binSize})` : service.title;
		const uidBase = `${building.id}-${service.serviceId ?? slug(service.title)}`;
		const description = [
			service.frequency && `Intervall: ${service.frequency}`,
			service.serviceId && `Tjänst: ${service.serviceId}`,
			'Källa: affarsverken.se'
		]
			.filter(Boolean)
			.join('\n');
		const descriptionLine = `DESCRIPTION:${esc(description)}`;

		for (const pickup of service.pickups) {
			const summary = pickup.week ? `${name} – vecka ${pickup.week}` : name;
			lines.push(
				'BEGIN:VEVENT',
				`UID:${uidBase}-${compact(pickup.date)}@hamtdag`,
				dtstamp,
				`DTSTART;VALUE=DATE:${compact(pickup.date)}`,
				`DTEND;VALUE=DATE:${compact(addDays(pickup.date, pickup.days))}`,
				`SUMMARY:${esc(summary)}`,
				descriptionLine
			);
			if (location) lines.push(location);
			lines.push('TRANSP:TRANSPARENT');
			if (opts.reminderHour != null) {
				// all-day event starts 00:00 → evening before = -(24 - hour) hours
				lines.push(
					'BEGIN:VALARM',
					'ACTION:DISPLAY',
					`DESCRIPTION:${esc(`Ställ ut kärlet: ${service.title}`)}`,
					`TRIGGER:-PT${24 - opts.reminderHour}H`,
					'END:VALARM'
				);
			}
			lines.push('END:VEVENT');
		}
	}

	lines.push('END:VCALENDAR');
	return lines.map(fold).join('\r\n') + '\r\n';
}
