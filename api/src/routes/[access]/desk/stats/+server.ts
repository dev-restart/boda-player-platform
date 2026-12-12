import { json } from '@sveltejs/kit';
import { dateRange } from '$lib/stats';
import { readPublication } from '$lib/server/publication';
import { report, workIndex } from '$lib/server/stats';
import { loadCatalog } from '$lib/server/catalog';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({locals,url}) => {
    if (!locals.isAdmin) return json({message:'로그인이 필요합니다.'},{status:401});
    const range = dateRange(url.searchParams.get('start') ?? '', url.searchParams.get('end') ?? '');
    if (!range) return json({message:'조회 기간을 90일 이내로 선택하세요.'},{status:400});
    try {
        const published = await readPublication();
        const source = await Promise.race([
            loadCatalog('','',1).then(page=>page.home).catch(()=>undefined),
            new Promise<undefined>(resolve=>setTimeout(resolve,1400))
        ]);
        return json(await report(range,workIndex(source,published.home),published));
    } catch { return json({message:'통계를 불러오지 못했습니다.'},{status:503}); }
};
