import { bestEffort, observe } from '$lib/server/stats';
import { json } from '@sveltejs/kit';
import { sourceStatus } from '$lib/server/catalog';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
    const state = await sourceStatus();
    await bestEffort(observe(state));
    return json(state, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=10' } });
};
