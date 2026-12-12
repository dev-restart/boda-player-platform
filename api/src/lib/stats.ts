import type { Work } from './config';

export const reports = {
    dashboard: '대시보드', audience: '방문 및 다운로드', viewing: '영상 시청 통계', campaigns: '광고 성과', incidents: '장애 및 오류'
};
export type Report = keyof typeof reports;
export const problems = {
    source: '작품 서버 연결 실패', maintenance: '서버 점검 감지', catalog: '목록·상세 조회 실패',
    network: '재생 서버 연결 실패', player: '재생 페이지 오류', missing: '플레이어 확인 실패'
};
export const dayMs = 86400000;
export function kst(time = Date.now()) {
    return new Date(time + 9 * 3600000).toISOString();
}
export function dayShift(day: string, by: number) {
    return new Date(Date.parse(day) + by * dayMs).toISOString().slice(0, 10);
}
export function dateRange(start: string, end: string, today = kst().slice(0,10)) {
    const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && dayShift(s,0) === s;
    if (!valid(start) || !valid(end) || start < '2020-01-01' || end > today || start > end) return null;
    const length = (Date.parse(end) - Date.parse(start)) / dayMs + 1;
    return length <= 90 ? { start, end, length, previous: dayShift(start, -length) } : null;
}

export const fields = {
    visits: '페이지 조회', visitors: '방문 브라우저', downloads: 'APK 요청', installs: '최초 실행', launches: '앱 실행',
    devices: '활성 기기', details: '상세 조회', requests: '재생 요청', starts: '재생 성공', valid: '30초 이상 시청',
    watchMs: '시청 시간(ms)', measured: '길이 확인', complete: '90% 이상 시청', failures: '재생 실패', loadMs: '재생 준비(ms)',
    impressions: '광고 노출', clicks: '광고 클릭', adMs: '광고 노출 시간(ms)', followed: '광고 후 재생', errors: '오류 보고'
};
export type Metric = keyof typeof fields;
export type Counts = Record<Metric, number>;
export function counts(): Counts {
    return Object.fromEntries(Object.keys(fields).map(key => [key, 0])) as Counts;
}
export function addCounts(dest: Counts, src: Partial<Counts>) {
    for (const name of Object.keys(fields) as Metric[]) dest[name] += src[name] ?? 0;
}
export type Series = { name: string; values: Counts };
export type Program = Series & { work: Work; episodes: Series[]; days: Series[]; previous: Counts; recent: number; week: number };
export type Stats = {
    current: Counts; previous: Counts; days: Series[]; hours: Series[]; versions: Series[]; languages: Series[];
    content: Program[]; ads: (Series & {slot: string; code: string})[]; errors: (Series & {version: string})[];
    incidents: {status: string; at: string}[]; asOf: string; start: string; end: string;
};
export function csvLine(values: (string|number)[]) {
    return values.map(value => {
        const s = String(value);
        return '"' + (/^\s*[=+\-@]/.test(s) ? "'" : '') + s.replaceAll('"','""') + '"';
    }).join(',');
}
