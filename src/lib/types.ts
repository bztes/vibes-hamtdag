/** One hit from the address search. */
export type Address = {
	/** Affärsverken's building id ("Anl." number), e.g. `80001741`. */
	id: string;
	address: string;
	/** Several buildings share this address: show the id to tell them apart. */
	showBuildingId: boolean;
};

/** One pickup: a single day, or a whole working week ("vecka 38"). */
export type Pickup = {
	/** ISO date (YYYY-MM-DD) of the pickup, or the Monday of the week. */
	date: string;
	/** 1 for a fixed day, 5 for "some day this week" (Mon–Fri). */
	days: number;
	week?: number;
};

/** One waste service (bin) at a building. */
export type WasteService = {
	title: string;
	/** Affärsverken's service number ("Tjänst"), when known from the PDF. */
	serviceId: string | null;
	binSize: string | null;
	/** Human readable interval, e.g. "Måndag varannan vecka". */
	frequency: string | null;
	/** All scheduled pickups, sorted. From the PDF, or just the next pickup as fallback. */
	pickups: Pickup[];
};

export type Building = {
	/** Affärsverken's building id ("Anl." number). */
	id: string;
	address: string;
	services: WasteService[];
};
