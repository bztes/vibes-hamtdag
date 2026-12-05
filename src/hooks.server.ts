import type { ServerInit } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { ensureDb } from '#lib/server/db/index.ts';

export const init: ServerInit = async () => {
	if (building) return;
	await ensureDb();
};
