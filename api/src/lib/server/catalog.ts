import { parse, type HTMLElement } from 'node-html-parser';
import { boards, posterPath, configuredOrigin, sourcePath, type SourceStatus, type Board, type CatalogPage } from '../catalog.ts';
import { emptyDraft, type Work } from '../config.ts';

export const sourceOrigin = configuredOrigin(process.env.BODA_SOURCE_ORIGIN);
export const maintenance = process.env.BODA_SOURCE_MAINTENANCE === '1';

const tidy = (text: string, max: number) => text.replace(/\s+/g, ' ').trim().slice(0, max);
const plain = (value: unknown, max: number) => typeof value === 'string' ? tidy(parse(value.slice(0, 4000)).text, max) : '';
const unique = (works: Work[]) => [...new Map(works.map((work) => [work.sourcePath, work])).values()];

function list(scope: HTMLElement) {
    const items: Work[] = [];
    for (const node of scope.querySelectorAll('div.item, div.mov_list ul li')) {
        const link = node.querySelector('a.img[href]');
        const path = sourcePath(link?.getAttribute('href') ?? '', sourceOrigin);
        const title = tidy(node.querySelector('a.title')?.text ?? '', 150);
        if (!path || !title) continue;
        const img = link?.querySelector('img');
        const board = path.split('/')[1] as Board;
        const imagePath = posterPath(img?.getAttribute('data-src') || img?.getAttribute('src') || '');
        items.push({ title, sourcePath: path, imagePath, category: Object.hasOwn(boards, board) ? boards[board] : board.slice(0, 40) });
    }
    return unique(items);
}

export function parseHome(html: string): CatalogPage {
    const home = emptyDraft().home;
    for (const section of parse(html).querySelectorAll('section')) {
        const title = tidy((section.querySelector('h2')?.text ?? '').replace(/전체보기\s*$/, ''), 60);
        if (!title) continue;
        const items = list(section);
        if (!items.length) continue;
        if (title.includes('순위')) home.rankings = items.slice(0, 10);
        else if (home.rows.length < 12 && !home.rows.some((row) => row.title === title)) {
            home.rows.push({ title, items: items.slice(0, 30) });
        }
    }
    const items = unique([...home.rankings, ...home.rows.flatMap((row) => row.items)]);
    if (!items.length) throw new Error('Missing home');
    return { home, items, more: false };
}

export function parseBoard(html: string, board: Board, page: number): CatalogPage {
    const root = parse(html, { parseNoneClosedTags: true }).querySelector('#bo_list');
    if (!root) throw new Error('Missing board');
    const current = root.querySelector('input[name=page]')?.getAttribute('value');
    const name = root.querySelector('input[name=bo_table]')?.getAttribute('value');
    if ((current && Number(current) !== page) || (name && name !== board)) throw new Error('Wrong board');
    const more = root.querySelectorAll('.pg_wrap a[href]').some((link) => {
        const next = URL.parse(link.getAttribute('href') ?? '', sourceOrigin);
        return next?.pathname === '/' + board && Number(next.searchParams.get('page')) === page + 1;
    });
    return { items: list(root), more: more && page < 500 };
}

export function parseSearch(text: string): CatalogPage {
    const data = JSON.parse(text);
    if (data?.success === false || data.error || !data.list || typeof data.list !== 'object') throw new Error('Invalid search');
    const items: Work[] = [];
    for (const row of Object.values(data.list).slice(0, 100)) {
        if (!row || typeof row !== 'object') continue;
        const fields = row as Record<string, unknown>;
        const path = typeof fields.href === 'string' && sourcePath(fields.href, sourceOrigin);
        const title = plain(fields.wr_subject, 150);
        if (!path || !title) continue;
        items.push({ sourcePath: path, title, category: plain(fields.board_name, 40),
            imagePath: posterPath(String(fields.wr_4 ?? '')), year: plain(fields.wr_6, 10).match(/\d{4}/)?.[0] ?? '',
            description: plain(fields.sub_content || fields.wr_content, 400) });
    }
    return { items: unique(items), more: false };
}

export async function limitedBytes(response: Response, limit: number) {
    if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
        await response.body?.cancel();
        throw new Error('Unavailable');
    }
    const chunks: Uint8Array[] = [];
    let length = 0;
    for await (const chunk of response.body) {
        length += chunk.byteLength;
        if (length > limit) throw new Error('Oversized response');
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

class MaintenanceError extends Error {}
let recentHome: { until: number; data: CatalogPage } | undefined;
let inFlight: Promise<CatalogPage> | undefined;
let lastStatus: SourceStatus | undefined;

async function checkHome() {
    try {
        if (maintenance) throw new MaintenanceError();
        const data = await fetchCatalog('', '', 1);
        recentHome = { until: Date.now() + 30000, data };
        lastStatus = { origin: sourceOrigin, status: 'online', checkedAt: new Date().toISOString() };
        return data;
    } catch (error) {
        recentHome = undefined;
        lastStatus = { origin: sourceOrigin, status: error instanceof MaintenanceError ? 'maintenance' : 'unstable',
            checkedAt: new Date().toISOString() };
        throw error;
    }
}
export async function sourceStatus(force = false): Promise<SourceStatus> {
    if (!lastStatus || force || Date.now() - Date.parse(lastStatus.checkedAt) >= (lastStatus.status === 'online' ? 30000 : 10000)) {
        await homeRequest().catch(() => undefined);
    }
    return lastStatus!;
}
function homeRequest() {
    return inFlight ??= checkHome().finally(() => { inFlight = undefined; });
}

export async function loadCatalog(query: string, board: Board | '', page: number): Promise<CatalogPage> {
    if (!query && !board) return recentHome && recentHome.until > Date.now() ? recentHome.data : homeRequest();
    return fetchCatalog(query, board, page);
}

async function fetchCatalog(query: string, board: Board | '', page: number): Promise<CatalogPage> {
    if (maintenance || !sourceOrigin) throw new Error('Unavailable');
    const url = new URL(query ? '/bbs/ajax.searchList.php' : '/' + board, sourceOrigin);
    if (query) url.search = new URLSearchParams({ sfl: 'wr_subject', stx: query, srows: '100' }).toString();
    else if (page > 1) url.search = new URLSearchParams({ sst: 'subidx', page: String(page) }).toString();
    const response = await fetch(url, {
        redirect: 'error', signal: AbortSignal.timeout(query || board ? 8500 : 4500),
        headers: { 'X-Requested-With': 'XMLHttpRequest', Accept: 'application/json, text/html',
            Origin: sourceOrigin, Referer: sourceOrigin + '/' + board }
    });
    if (response.status === 503) {
        await response.body?.cancel();
        throw new MaintenanceError();
    }
    const text = (await limitedBytes(response, 2_000_000)).toString('utf8');
    if (query) return parseSearch(text);
    if (board) return parseBoard(text, board, page);
    if (/<(?:title|h1)\b[^>]*>[^<]*(?:점검\s*중|서버\s*점검|maintenance)/i.test(text)) throw new MaintenanceError();
    return parseHome(text);
}
