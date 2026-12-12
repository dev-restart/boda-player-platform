import { bestEffort, observe } from '$lib/server/stats';
import { json } from '@sveltejs/kit';
import { sourceStatus } from '$lib/server/catalog';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
    if (!locals.isAdmin) return json({ message: '로그인이 필요합니다.' }, { status: 401 });
    const state = await sourceStatus(url.searchParams.has('refresh'));
    await bestEffort(observe(state));
    return json(state);
};
