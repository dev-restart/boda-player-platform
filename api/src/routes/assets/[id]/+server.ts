import { error } from '@sveltejs/kit';
import { fileResponse, objectIdPattern } from '$lib/server/assets';
import { adminCookie, validSession } from '$lib/server/auth';
import { isPublishedMedia } from '$lib/server/publication';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request, cookies, setHeaders }) => {
    if (!objectIdPattern.test(params.id)) error(404, '등록된 이미지가 없습니다.');
    const unavailable = () => error(503, '이미지를 불러올 수 없습니다.');
    const published = await isPublishedMedia(`/assets/${params.id}`).catch(unavailable);
    if (!published) {
        setHeaders({ Vary: 'Cookie' });
        if (!await validSession(cookies.get(adminCookie)).catch(unavailable)) {
            setHeaders({ 'Cache-Control': 'private, no-store' });
            error(404, '등록된 이미지가 없습니다.');
        }
    }
    const result = await fileResponse(params.id, 'image', request, published).catch(unavailable);
    return result ?? error(404, '등록된 이미지가 없습니다.');
};
export const HEAD = GET;
