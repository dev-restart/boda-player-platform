import { rankedHome, withTrackingCodes } from './stats';
import { createHash } from 'node:crypto';
import { posterUrl } from '$lib/catalog';
import { emptyDraft, languages, type Language, type Banner, type Ad, type Draft, type Publication, type Work } from '$lib/config';
import { findRelease, knownImagePaths, objectIdPattern } from './assets';
import { database } from './db';

type Workspace = {
    _id: string; draftVersion: number; draft: Draft; published: Publication | null;
    publishedAt: Date | null;
    publishedPaths?: string[];
};
const singleton = 'app-config';
const store = async () => (await database()).collection<Workspace>('boda_publications');
const imagePath = /^\/assets\/[a-f0-9]{24}$/;

type Fields = Record<string, unknown>;
export class ValidationError extends Error {}

function object(value: unknown): Fields {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ValidationError('설정 형식이 올바르지 않습니다.');
    return value as Fields;
}
function text(value: unknown, limit: number, label: string, required = false) {
    if (value != null && typeof value !== 'string') throw new ValidationError(`${label}을 확인해주세요.`);
    const data = typeof value === 'string' ? value.trim() : '';
    if (data.length > limit || (required && !data)) throw new ValidationError(`${label}을 확인해주세요.`);
    return data;
}
function array(value: unknown, max: number, label: string) {
    if (!Array.isArray(value) || value.length > max) throw new ValidationError(`${label}은 최대 ${max}개까지 등록할 수 있습니다.`);
    return value as unknown[];
}
function artwork(value: unknown) {
    const data = text(value, 1024, '이미지 경로');
    if (data && !imagePath.test(data)) throw new ValidationError('등록된 이미지를 선택해주세요.');
    return data;
}
function work(value: unknown): Work {
    const raw = object(value);
    const sourcePath = text(raw.sourcePath, 90, '작품 경로', true);
    if (!/^\/[A-Za-z0-9_]{1,64}\/[1-9][0-9]{0,19}$/.test(sourcePath)) {
        throw new ValidationError('작품 경로는 /ent/988처럼 게시판과 작품 번호로 입력해주세요.');
    }
    return {
        sourcePath, title: text(raw.title, 150, '작품 제목', true), description: text(raw.description, 400, '소개'),
        imagePath: typeof raw.imagePath === 'string' && posterUrl(raw.imagePath) ? raw.imagePath : artwork(raw.imagePath),
        category: text(raw.category, 40, '분류'), year: text(raw.year, 10, '연도')
    };
}

function banner(value: unknown): Banner {
    const raw = object(value);
    const imagePath = artwork(raw.imagePath);
    const caption = text(raw.caption, 80, '광고 문구');
    const linkUrl = text(raw.linkUrl, 1024, '이동 주소');
    if (!imagePath && !caption) throw new ValidationError('광고 이미지 또는 문구를 넣어주세요.');
    if (linkUrl) {
        const url = URL.parse(linkUrl);
        if (!url || !linkUrl.startsWith('https://') || !url.hostname.includes('.') || /^(?:[0-9.]+)$/.test(url.hostname) ||
            /\.(?:local|localhost|internal)$/.test(url.hostname) || url.username || url.password ||
            /[\s\\]/.test(linkUrl) || url.port) throw new ValidationError('로그인 정보나 포트가 없는 HTTPS 주소를 입력해주세요.');
    }
    const translations: Banner['translations'] = {};
    const variants = object(raw.translations ?? {});
    for (const language of Object.keys(languages) as Language[]) {
        if (variants[language] == null) continue;
        const variant = object(variants[language]);
        const imagePath = artwork(variant.imagePath);
        const caption = text(variant.caption, 80, '언어별 광고 문구');
        if (imagePath || caption) translations[language] = { imagePath, caption };
    }
    return { active: raw.active === true, imagePath, caption, linkUrl, translations };
}

function adImages(ad?: Ad) {
    return [ad?.imagePath, ...(ad?.banners ?? []).flatMap((item) => [
        item.imagePath, ...Object.values(item.translations).map((variant) => variant.imagePath)
    ])];
}

export function parseDraft(value: unknown): Draft {
    const raw = object(value);
    const home = object(raw.home);
    const ad = object(raw.ad);
    const mode = text(ad.mode, 20, '광고 모드', true);
    if (mode !== 'off' && mode !== 'always' && mode !== 'cover_provider') throw new ValidationError('광고 표시 방식을 선택해주세요.');
    const featuredItems = home.featuredItems == null ? (home.featured == null ? [] : [work(home.featured)]) :
        array(home.featuredItems, 10, '대표 영상').map(work);
    if (new Set(featuredItems.map(item => item.sourcePath)).size !== featuredItems.length) {
        throw new ValidationError('대표 영상에 같은 작품이 두 번 들어 있습니다.');
    }
    const featuredAd = home.featuredAd == null ? undefined : banner(home.featuredAd);
    if (featuredAd && !featuredAd.linkUrl) throw new ValidationError('홈 광고의 이동 주소를 입력해 주세요.');
    const rankings = array(home.rankings ?? [], 10, '순위 영상').map(work);
    if (new Set(rankings.map((item) => item.sourcePath)).size !== rankings.length) {
        throw new ValidationError('순위에 같은 작품이 두 번 들어 있습니다.');
    }
    const rows = array(home.rows, 12, '홈 섹션').map((value) => {
        const row = object(value);
        const items = array(row.items, 30, '섹션의 작품').map(work);
        if (!items.length) throw new ValidationError('각 섹션에는 작품이 한 개 이상 필요합니다.');
        return { title: text(row.title, 60, '섹션 이름', true), items };
    });
    if (new Set(rows.map((row) => row.title)).size !== rows.length) throw new ValidationError('섹션 이름이 중복됩니다.');
    const recommendations = array(home.recommendations, 20, '추천 작품').map(work);
    if (featuredAd?.active && !featuredItems.length && !rankings.length && !recommendations.length && !rows.length) {
        throw new ValidationError('홈 광고를 사용하려면 작품을 한 편 이상 추가하세요.');
    }
    const releaseId = text(raw.releaseId, 24, 'APK');
    if (releaseId && !objectIdPattern.test(releaseId)) throw new ValidationError('등록된 APK를 선택해주세요.');
    return {
        home: {
            featured: featuredItems[0] ?? null,
            featuredItems, featuredAd,
            featuredMode: home.featuredMode === 'shuffle' || home.featuredMode === 'ordered' ? home.featuredMode : 'fixed',
            rankings, rankingPeriod: home.rankingPeriod === 'day' || home.rankingPeriod === 'week' ? home.rankingPeriod : 'manual',
            recommendationsTitle: text(home.recommendationsTitle, 60, '추천 영역 이름') || 'Boda 추천',
            recommendations,
            rows
        },
        ad: {
            mode, imagePath: artwork(ad.imagePath), selection: ad.selection === 'first' ? 'first' : 'random',
            banners: array(ad.banners ?? [], 12, '광고').map(banner)
        },
        releaseId
    };
}

export async function readWorkspace() {
    const collection = await store();
    const initial: Workspace = { _id: singleton, draftVersion: 0, draft: emptyDraft(), published: null, publishedAt: null };
    await collection.updateOne({ _id: singleton }, { $setOnInsert: initial }, { upsert: true });
    const workspace = (await collection.findOne({ _id: singleton })) ?? initial;
    workspace.draft.home.rankings ??= [];
    if (workspace.published?.home) workspace.published.home.rankings ??= [];
    // An untouched workspace may still have the old, disabled default from its first visit.
    if (workspace.draftVersion === 0 && !workspace.published) workspace.draft.ad = initial.draft.ad;
    return workspace;
}

function homeImagePaths(home: Draft['home']) {
    return [home.featured?.imagePath, ...(home.featuredItems ?? []).map(item => item.imagePath),
        ...(home.featuredAd ? adImages({ mode: 'always', banners: [home.featuredAd] }) : []), ...(home.rankings ?? []).map((item) => item.imagePath),
        ...home.recommendations.map((item) => item.imagePath),
        ...home.rows.flatMap((row) => row.items.map((item) => item.imagePath))];
}

function mediaPaths(publication: Publication) {
    return [...(publication.home ? homeImagePaths(publication.home) : []),
        ...adImages(publication.playbackAd), publication.update?.apkPath].filter((path): path is string => !!path);
}

export async function saveWorkspace(draft: Draft, expected: number, publish: boolean) {
    const paths = [...homeImagePaths(draft.home), ...adImages(draft.ad)].filter((path): path is string => !!path);
    if (!await knownImagePaths(paths.filter((path) => !posterUrl(path)))) throw new ValidationError('등록된 이미지를 다시 선택해주세요.');
    const update = draft.releaseId ? await findRelease(draft.releaseId) : null;
    if (draft.releaseId && !update) throw new ValidationError('등록된 APK를 다시 선택해주세요.');
    const ad: Ad = { mode: draft.ad.mode };
    if (ad.mode !== 'off') {
        if (draft.ad.imagePath) ad.imagePath = draft.ad.imagePath;
        const active = draft.ad.banners?.filter((item) => item.active);
        if (active?.length) {
            ad.selection = draft.ad.selection;
            ad.banners = active;
        }
    }
    const publication: Publication = { schemaVersion: 1, playbackAd: ad };
    if (draft.home.featured || draft.home.rankings.length || draft.home.recommendations.length || draft.home.rows.length) {
        const { featuredAd, ...home } = draft.home;
        publication.home = featuredAd?.active ? { ...home, featuredAd } : home;
    }
    if (update) {
        const { id: _id, ...metadata } = update;
        publication.update = metadata;
    }
    if (publish && Buffer.byteLength(JSON.stringify(publication)) > 256 * 1024) {
        throw new ValidationError('게시 용량이 256 KiB를 넘습니다. 작품 수나 소개 길이를 줄여주세요.');
    }
    const result = await (await store()).updateOne({ _id: singleton, draftVersion: expected }, {
        $set: { draft, ...(publish ? { published: publication, publishedAt: new Date() } : {}) },
        $inc: { draftVersion: 1 },
        ...(publish ? { $addToSet: { publishedPaths: { $each: mediaPaths(publication) } } } : {})
    });
    return result.matchedCount === 1;
}

export async function isPublishedMedia(path: string) {
    const workspace = await (await store()).findOne({ _id: singleton }, { projection: { publishedPaths: 1, published: 1 } });
    return !!(workspace?.publishedPaths?.includes(path) || (workspace?.published && mediaPaths(workspace.published).includes(path)));
}

export async function readPublication() {
    const data = await (await store()).findOne({ _id: singleton }, { projection: { published: 1 } });
    return data?.published ?? { schemaVersion: 1 as const, playbackAd: { mode: 'always' as const } };
}

export async function publicationResponse(request: Request) {
    const publication = await readPublication();
    if (publication.home) publication.home = await rankedHome(publication.home).catch(() => publication.home);
    const tracked = { ...withTrackingCodes(publication), stats: true };
    let body = JSON.stringify(tracked);
    if (Buffer.byteLength(body) > 256 * 1024) body = JSON.stringify(await readPublication());
    const etag = `"${createHash('sha256').update(body).digest('hex')}"`;
    const headers = { ETag: etag, 'Cache-Control': 'public, no-cache', 'Content-Type': 'application/json; charset=utf-8' };
    const tags = request.headers.get('If-None-Match')?.split(',').map((tag) => tag.trim().replace(/^W\//, ''));
    if (tags?.some((tag) => tag === etag || tag === '*')) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers });
}
