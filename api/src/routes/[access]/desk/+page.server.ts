import { importLocalApk, localImportEnabled } from '$lib/server/local-apk';
import { sourceOrigin } from '$lib/server/catalog';
import { rankedHome } from '$lib/server/stats';
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { adminCookie, changePassword, logout } from '$lib/server/auth';
import { listImages, listReleases, uploadImage } from '$lib/server/assets';
import { parseDraft, readWorkspace, saveWorkspace, ValidationError } from '$lib/server/publication';

function requireAdmin(locals: App.Locals, access: string) {
    if (!locals.isAdmin) redirect(303, `/${access}`);
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
    requireAdmin(locals, params.access);
    try {
        const [workspace, images, releases] = await Promise.all([readWorkspace(), listImages(), listReleases()]);
        const home = workspace.published?.home;
        if (workspace.published && home) workspace.published.home = await rankedHome(home).catch(() => home);
        return { canImport: localImportEnabled(url), sourceOrigin, draft: workspace.draft, draftVersion: workspace.draftVersion, published: workspace.published,
            publishedAt: workspace.publishedAt?.toISOString() ?? null, images, releases };
    } catch { error(503, '운영 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해주세요.'); }
};

export const actions: Actions = {
    save: async ({ locals, request, params }) => {
        requireAdmin(locals, params.access);
        const form = await request.formData();
        const raw = String(form.get('config') ?? '');
        const version = Number(form.get('draftVersion'));
        const intent = form.get('intent');
        if (!raw || raw.length > 256_000 || !form.has('draftVersion') || !Number.isSafeInteger(version) ||
            version < 0 || (intent !== 'draft' && intent !== 'publish')) {
            return fail(400, { message: '저장할 설정을 확인해주세요.' });
        }
        try {
            const draft = parseDraft(JSON.parse(raw));
            const published = intent === 'publish';
            if (!await saveWorkspace(draft, version, published)) return fail(409, { message: '다른 편집에서 설정이 갱신됐습니다. 새로고침 후 다시 시도해주세요.' });
            return { message: published ? '현재 편성을 게시했습니다.' : '초안을 저장했습니다.' };
        } catch (cause) {
            if (cause instanceof ValidationError) return fail(400, { message: cause.message });
            if (cause instanceof SyntaxError) return fail(400, { message: '설정 형식이 올바르지 않습니다.' });
            return fail(503, { message: '편성을 저장할 수 없습니다. 잠시 후 다시 시도해주세요.' });
        }
    },
    apk: async ({ locals, request, params, url }) => {
        requireAdmin(locals, params.access);
        if (!localImportEnabled(url)) error(404, '등록할 수 없습니다.');
        const limit = 32 * 1024 * 1024;
        if (Number(request.headers.get('content-length')) > limit + 65536) return fail(413, { message: '32 MB 이하의 APK를 선택하세요.' });
        const form = await request.formData();
        const file = form.get('apk');
        const notes = String(form.get('notes') ?? '').trim();
        if (!(file instanceof File) || !/\.apk$/i.test(file.name) || !file.size || file.size > limit || notes.length > 1000) {
            return fail(400, { message: '32 MB 이하의 APK와 1,000자 이내의 업데이트 내용을 확인하세요.' });
        }
        try {
            await importLocalApk(file, notes);
            return { message: 'APK를 등록했습니다. 배포하려면 해당 버전을 선택하고 게시하세요.' };
        } catch {
            return fail(400, { message: '등록하지 못했습니다. Boda 배포 서명과 기존보다 높은 빌드 번호, Android SDK 설정을 확인하세요.' });
        }
    },
    image: async ({ locals, request, params }) => {
        requireAdmin(locals, params.access);
        const image = (await request.formData()).get('image');
        if (!(image instanceof File) || image.size === 0 || image.size > 4 * 1024 * 1024) {
            return fail(400, { message: '4MB 이하의 PNG, JPEG, WebP 이미지를 선택해주세요.' });
        }
        try {
            const asset = await uploadImage(image);
            return { message: `이미지를 등록했습니다. ${asset.name}`, asset };
        } catch (cause) {
            if (cause instanceof Error && cause.message === 'PNG, JPEG, WebP 이미지를 선택해주세요.') {
                return fail(400, { message: cause.message });
            }
            return fail(503, { message: '이미지를 등록할 수 없습니다. 잠시 후 다시 시도해주세요.' });
        }
    },
    password: async ({ locals, cookies, params, request, getClientAddress }) => {
        requireAdmin(locals, params.access);
        const token = cookies.get(adminCookie);
        if (!token) redirect(303, `/${params.access}`);
        const fields = await request.formData();
        const read = (name: string) => {
            const value = fields.get(name);
            return typeof value === 'string' ? value : '';
        };
        try {
            const problem = await changePassword(token, read('currentPassword'), read('newPassword'),
                read('confirmPassword'), getClientAddress());
            if (problem) return fail(problem.status, { message: problem.message });
        } catch {
            return fail(503, { message: '비밀번호 변경 결과를 확인하지 못했습니다. 다시 로그인해 주세요.' });
        }
        cookies.delete(adminCookie, { path: '/' });
        redirect(303, `/${params.access}?changed=1`);
    },
    logout: async ({ locals, cookies, params }) => {
        requireAdmin(locals, params.access);
        try { await logout(cookies.get(adminCookie)); }
        finally { cookies.delete(adminCookie, { path: '/' }); }
        redirect(303, `/${params.access}`);
    }
};
