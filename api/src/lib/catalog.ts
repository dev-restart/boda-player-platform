import type { Home, Work } from './config';

export const boards = {
    drama: '드라마', movie: '영화', ent: '예능', world: '해외 드라마',
    animation: '애니메이션', ani_movie: '극장판 애니', sisa: '시사교양', old_drama: '추억의 드라마'
};
export type Board = keyof typeof boards;
export type CatalogPage = { items: Work[]; more: boolean; home?: Home };
export const defaultOrigin = 'https://tvmon1.com';
export type SourceStatus = {
    origin: string; status: 'online' | 'maintenance' | 'unstable'; checkedAt: string;
};

export function configuredOrigin(raw = '') {
    const value = raw.trim() || defaultOrigin;
    const url = URL.parse(value);
    if (!url || url.protocol !== 'https:' || url.username || url.password || url.port || url.pathname !== '/' ||
        url.search || url.hash || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) ||
        /\.(local|localhost|internal|lan|home|arpa)$/.test(url.hostname) ||
        !/^https:\/\/[a-z0-9.-]+(?::443)?\/?$/i.test(value)) return '';
    return url.origin;
}

export function sourcePath(input: string, sourceOrigin = defaultOrigin) {
    const url = URL.parse(input, sourceOrigin);
    if (!url || url.origin !== sourceOrigin || url.username || url.password) return '';
    const path = url.pathname === '/bbs/board.php'
        ? '/' + (url.searchParams.get('bo_table') ?? '') + '/' + (url.searchParams.get('wr_id') ?? '')
        : url.pathname;
    const match = /^\/([a-zA-Z0-9_]{1,64})\/([1-9]\d{0,19})(?:\/[1-9]\d{0,19})?\/?$/.exec(path);
    return match ? '/' + match[1] + '/' + match[2] : '';
}

// Android resolves artwork as a path on the Boda API. Only known poster directories are mapped.
const sources = [
    { prefix: '/posters/media', origin: 'https://api3.apisvc11.com', directory: /^\/(?:data\/(?:tv|peakl)\/thumb|data\/file\/[a-z_]{1,30}|img)$/ },
    { prefix: '/posters/film', origin: 'https://image.tmdb.org', directory: /^\/t\/p\/(?:w[0-9]{2,4}|original)$/ },
    { prefix: '/posters/ani', origin: 'https://thumbnail.laftel.net', directory: /^\/items\/home$/ }
];
export function posterUrl(path: string) {
    const source = sources.find((item) => path.startsWith(item.prefix + '/'));
    const last = path.lastIndexOf('/');
    if (!source || !source.directory.test(path.slice(source.prefix.length, last)) ||
        !/^[a-zA-Z0-9_-]{1,160}\.(?:jpe?g|webp|png)$/.test(path.slice(last+1))) return '';
    return source.origin + path.slice(source.prefix.length);
}
export function posterPath(input: string) {
    const url = URL.parse(input);
    if (!url || url.username || url.password || url.search || url.hash) return '';
    const source = sources.find((item) => item.origin === url.origin);
    if (!source) return '';
    const path = source.prefix + url.pathname;
    return posterUrl(path) ? path : '';
}
export function previewUrl(path?: string) {
    return path?.startsWith('/posters/') ? posterUrl(path) : path || '';
}
