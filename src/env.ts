import { defineEnvVars } from '@sveltejs/kit/env';
import { dataDirFrom } from './lib/server/db/location.ts';

export const variables = defineEnvVars({
	DATA_DIR: {
		description:
			'Directory for the sqlite database (app.db) with the cached addresses and pickup schedules.',
		schema: dataDirFrom
	},
	CALENDAR_CACHE_DAYS: {
		description:
			'How long browsers and calendar apps may cache the calendar feed, in days. Default 7.',
		schema: (value) => {
			if (!value?.trim()) return 7;
			const days = Number(value);
			if (!Number.isFinite(days) || days < 0)
				throw new Error('CALENDAR_CACHE_DAYS must be a number of days, 0 or more');
			return days;
		}
	}
});
