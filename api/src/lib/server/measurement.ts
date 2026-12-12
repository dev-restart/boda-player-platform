import { problems, type Counts } from '../stats.ts';

export type Measurement = {
    table: 'hourly'|'content'|'ads'|'errors'; key: string; values: Partial<Counts>;
    language?: string; version?: string; issue?: keyof typeof problems;
};
export const validPath = /^\/[A-Za-z0-9_]{1,64}\/[1-9]\d{0,19}$/;
const versionPattern = /^[0-9][0-9A-Za-z.+_-]{0,39}$/;
const languagePattern = /^(ko|en|ja|es|zh)$/;
export function measurement(input: unknown): (Measurement & { nonce: string }) | null {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const record = input as Record<string,unknown>;
    const { type, nonce, language, version, path, episode, slot, code, action, ms, issue } = record;
    if (typeof nonce !== 'string' || !/^[0-9a-f]{32}$/.test(nonce) || typeof type !== 'string') return null;
    const allowed = (...names: string[]) => Object.keys(record).every(k => k === 'type' || k === 'nonce' || names.includes(k));
    const flag = (name: string) => record[name] === true || record[name] === false;
    const duration = (limit: number) => typeof ms === 'number' && Number.isSafeInteger(ms) && ms >= 0 && ms <= limit;
    const validVersion = typeof version === 'string' && versionPattern.test(version);
    if (type === 'web' && allowed('first') && flag('first')) {
        return { nonce, table: 'hourly', key: 'web', values: { visits: 1, visitors: Number(record.first) } };
    }
    if (type === 'app' && allowed('language','version','first','install','launch') && validVersion &&
        typeof language === 'string' && languagePattern.test(language) && flag('first') && flag('install') && flag('launch') &&
        (record.first || record.launch) && (!record.install || record.first)) {
        return { nonce, table: 'hourly', key: 'app', version, language,
            values: { installs: Number(record.install), launches: Number(record.launch), devices: Number(record.first) } };
    }
    if (type === 'error' && allowed('issue','version') && validVersion &&
        (issue === 'source' || issue === 'maintenance' || issue === 'catalog')) {
        return { nonce, table: 'errors', key: issue + '|' + version, values: { errors: 1 } };
    }
    if (type === 'ad' && (slot === 'home' || slot === 'play') && typeof code === 'string' &&
        /^(default|[a-f0-9]{16})$/.test(code) && allowed('slot','code','action','ms')) {
        const key = slot + '|' + code;
        if (action === 'time' && duration(3600000)) return { nonce, table:'ads', key, values: { adMs: Number(ms) } };
        if (ms != null || (action !== 'show' && action !== 'click' && !(slot === 'play' && action === 'played'))) return null;
        return { nonce, table: 'ads', key, values: action === 'show' ? { impressions:1 } : action === 'click' ? { clicks:1 } : { followed:1 } };
    }
    if (typeof path !== 'string' || !validPath.test(path)) return null;
    if (type === 'detail' && allowed('path')) return { nonce, table: 'content', key: path + '|detail', values: {details:1} };
    if (typeof episode !== 'number' || !Number.isSafeInteger(episode) || episode < 0 || episode > 999999) return null;
    const base = { nonce, table: 'content' as const, key: path + '|' + episode };
    switch (type) {
        case 'request':
            if (allowed('path','episode')) return { ...base, values: {requests:1} };
            break;
        case 'start':
            if (allowed('path','episode','ms','known') && duration(3600000) && flag('known'))
                return { ...base, values: {starts:1, loadMs:Number(ms), measured:Number(record.known)} };
            break;
        case 'watch':
            if (allowed('path','episode','ms','valid','complete') && duration(120000) && flag('valid') && flag('complete'))
                return { ...base, values: {watchMs:Number(ms), valid:Number(record.valid), complete:Number(record.complete)} };
            break;
        case 'fail':
            if (allowed('path','episode','issue','version') && validVersion &&
                (issue === 'player' || issue === 'network' || issue === 'missing'))
                return { ...base, values: { failures: 1 }, version, issue };
            break;
    }
    return null;
}
