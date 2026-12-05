import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { idFromLegacyKey, isBuildingId, LAST_ADDRESS_COOKIE } from '#lib/address-url.ts';
import { knownAddress } from '#lib/server/affarsverken.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, cookies }) => {
	if (!params.id) {
		// old links: /?b=<base64 building key>&a=<address>
		const legacy = url.searchParams.get('b');
		const legacyId = legacy && idFromLegacyKey(legacy);
		if (legacyId) redirect(308, resolve('/[[id=id]]', { id: legacyId }));

		// start page: straight to the last chosen address, unless a new search was asked for (`/?new`)
		const last = cookies.get(LAST_ADDRESS_COOKIE);
		if (!url.searchParams.has('new') && isBuildingId(last))
			redirect(307, resolve('/[[id=id]]', { id: last }));

		return { address: null };
	}

	// for the search field and the page title; the schedule itself comes from the `building` query
	return { address: await knownAddress(params.id) };
};
