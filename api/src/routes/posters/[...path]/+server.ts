import { error } from '@sveltejs/kit';
import { posterUrl } from '$lib/catalog';
import { limitedBytes } from '$lib/server/catalog';
import { isPublishedMedia } from '$lib/server/publication';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
    const path = '/posters/' + params.path;
    const url = posterUrl(path);
    if (!url || !await isPublishedMedia(path)) error(404, '게시된 포스터가 없습니다.');
    try {
        const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(6500) });
        const type = response.headers.get('content-type')?.split(';')[0];
        if (!type || !['image/jpeg', 'image/webp', 'image/png'].includes(type)) throw new Error();
        const bytes = await limitedBytes(response, 4 * 1024 * 1024);
        return new Response(bytes, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400, s-maxage=86400' } });
    } catch { error(502, '포스터를 불러올 수 없습니다.'); }
};
