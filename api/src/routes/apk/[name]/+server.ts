import { bestEffort, record } from '$lib/server/stats';
import { error } from '@sveltejs/kit';
import { fileResponse, objectIdPattern } from '$lib/server/assets';
import { isPublishedMedia } from '$lib/server/publication';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request, setHeaders }) => {
    const id = params.name.slice(0, -4);
    if (!params.name.endsWith('.apk') || !objectIdPattern.test(id)) error(404, 'APK 파일이 없습니다.');
    const unavailable = () => error(503, 'APK를 내려받을 수 없습니다.');
    if (!await isPublishedMedia(`/apk/${params.name}`).catch(unavailable)) {
        setHeaders({ 'Cache-Control': 'no-store' });
        error(404, 'APK 파일이 없습니다.');
    }
    const result = await fileResponse(id, 'apk', request).catch(unavailable);
    if (request.method === 'GET' && result?.status === 200) {
        await bestEffort(record({ table:'hourly', key:'download', values:{downloads:1} }));
    }
    return result ?? error(404, '등록된 APK가 없습니다.');
};
export const HEAD = GET;
