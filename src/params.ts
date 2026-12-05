import { defineParams } from '@sveltejs/kit/params';
import { BUILDING_ID_RE } from '#lib/address-url.ts';

export const params = defineParams({
	/** Affärsverken building id ("Anl." number), e.g. `80001741`. */
	id: (param) => (BUILDING_ID_RE.test(param) ? param : undefined)
});
