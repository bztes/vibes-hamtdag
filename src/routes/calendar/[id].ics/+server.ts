import { error } from '@sveltejs/kit';
import { CALENDAR_CACHE_DAYS } from '$app/env/private';
import { getBuilding } from '#lib/server/affarsverken.ts';
import { buildCalendar } from '#lib/ical.ts';
import { idFromLegacyKey, isBuildingId } from '#lib/address-url.ts';
import type { RequestHandler } from './$types';

const cacheControl = `public, max-age=${Math.round(CALENDAR_CACHE_DAYS * 24 * 60 * 60)}, stale-while-revalidate=86400`;

/**
 * GET /calendar/<building id>.ics?reminder=18
 * Old feed URLs keep working: Affärsverken's base64 building key instead of the id,
 * `/kalender/…` (see that route) and `?paminnelse=` instead of `?reminder=`.
 * Plain GET so calendar apps can subscribe (webcal://) and CDNs/browsers can cache it.
 */
export const GET: RequestHandler = async ({ params, url, setHeaders }) => {
	const id = isBuildingId(params.id) ? params.id : idFromLegacyKey(params.id);
	if (!id) error(400, 'Ogiltigt id');

	const building = await getBuilding(id);
	if (!building) error(404, 'Adressen hittades inte');

	const reminder = url.searchParams.get('reminder') ?? url.searchParams.get('paminnelse');
	const hour = Number(reminder);
	const reminderHour =
		reminder !== null && Number.isInteger(hour) && hour >= 1 && hour <= 23 ? hour : null;

	setHeaders({
		'Content-Type': 'text/calendar; charset=utf-8',
		'Content-Disposition': `inline; filename="sophamtning.ics"`,
		'Cache-Control': cacheControl
	});
	return new Response(buildCalendar(building, { reminderHour }));
};
