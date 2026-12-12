import { reports } from './stats.ts';
import type { CatalogPage } from './catalog';
import type { Home, Work } from './config';

export const menu = { ...reports, home: '홈 편성', ad: '재생 광고', media: '이미지 보관함', release: 'APK 배포', status: '서버 연결' };
export type PageName = keyof typeof menu;
export type Target = 'featured' | 'rankings' | 'recommendations' | number;
export const enabled = (home: Home) => Boolean(home.featuredItems?.length || home.featured || home.rankings.length || home.recommendations.length || home.rows.length);
export const featuredWorks = (home: Home) => home.featuredItems ?? (home.featured ? [home.featured] : []);
export const hero = (home: Home) => featuredWorks(home)[0] ?? home.rankings[0] ?? home.recommendations[0] ?? home.rows[0]?.items[0];
export const maximum = (target: Target) => typeof target === 'number' ? 30 : { featured: 10, rankings: 10, recommendations: 20 }[target];
export const titleFor = (home: Home, target: Target) => typeof target === 'number' ? home.rows[target].title :
    { featured: '대표 영상', rankings: '인기 순위', recommendations: home.recommendationsTitle || '추천 영상' }[target];
export const works = (home: Home, target: Target) => typeof target === 'number' ? home.rows[target].items :
    target === 'featured' ? featuredWorks(home) : home[target];

export function move<T>(items: T[], index: number, by: number) {
    const next = index + by;
    if (index < 0 || index >= items.length || next < 0 || next >= items.length || next === index) return;
    const [item] = items.splice(index, 1);
    items.splice(next, 0, item);
}

export async function catalog(query: string, board: string, page: number, signal: AbortSignal): Promise<CatalogPage> {
    const params = new URLSearchParams({ q: query, board, page: String(page) });
    const response = await fetch(location.pathname + '/catalog?' + params, { signal, redirect: 'error' });
    const body = await response.json();
    if (!response.ok) throw new Error(body.message ?? '목록을 불러오지 못했어요.');
    return body;
}

export const blankWork = (): Work => ({ title: '', sourcePath: '', imagePath: '', description: '', category: '', year: '' });
