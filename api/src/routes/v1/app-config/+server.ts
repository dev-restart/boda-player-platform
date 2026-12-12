import { error } from '@sveltejs/kit';
import { publicationResponse } from '$lib/server/publication';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
    try { return await publicationResponse(request); }
    catch { error(503, '게시 설정을 불러올 수 없습니다.'); }
};

export const HEAD = GET;
