import { defineEnvVars } from '@sveltejs/kit/env';
import { dataDirFrom } from './lib/server/db/location.ts';

export const variables = defineEnvVars({
	DATA_DIR: {
		description:
			'Directory for the sqlite database (app.db) with the cached addresses and pickup schedules.',
		schema: dataDirFrom
	}
});
