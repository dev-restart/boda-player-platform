import { json } from '@sveltejs/kit';
import { boards, type Board } from '$lib/catalog';
import { loadCatalog } from '$lib/server/catalog';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
    if (!locals.isAdmin) return json({ message: '로그인 후 다시 시도해 주세요.' }, { status: 401 });
    const query = (url.searchParams.get('q') ?? '').trim();
    const board = url.searchParams.get('board') || '';
    const page = Number(url.searchParams.get('page') ?? '1');
    if (query.length > 100 || (board && !Object.hasOwn(boards, board)) || (query && board) ||
        !Number.isInteger(page) || page < 1 || page > 500 || (!board && page > 1)) {
        return json({ message: '검색어나 카테고리를 확인해 주세요.' }, { status: 400 });
    }
    try { return json(await loadCatalog(query, board as Board | '', page)); }
    catch { return json({ message: '작품 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 502 }); }
};
