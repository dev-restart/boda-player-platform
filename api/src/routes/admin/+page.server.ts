import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { adminCookie, logout } from '$lib/server/auth';
import { listImages, listReleases, uploadImage } from '$lib/server/assets';
import { parseDraft, readWorkspace, saveWorkspace, ValidationError } from '$lib/server/publication';

function requireAdmin(locals: App.Locals) {
    if (!locals.isAdmin) redirect(303, '/login');
}

export const load: PageServerLoad = async ({ locals }) => {
    requireAdmin(locals);
    try {
        const [workspace, images, releases] = await Promise.all([readWorkspace(), listImages(), listReleases()]);
        return { draft: workspace.draft, draftVersion: workspace.draftVersion,
            publishedAt: workspace.publishedAt?.toISOString() ?? null, images, releases };
    } catch { error(503, '운영 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해주세요.'); }
};

export const actions: Actions = {
    save: async ({ locals, request }) => {
        requireAdmin(locals);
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
    image: async ({ locals, request }) => {
        requireAdmin(locals);
        const image = (await request.formData()).get('image');
        if (!(image instanceof File) || image.size === 0 || image.size > 8 * 1024 * 1024) {
            return fail(400, { message: '8MB 이하의 PNG, JPEG, WebP 이미지를 선택해주세요.' });
        }
        try {
            const asset = await uploadImage(image);
            return { message: `이미지를 등록했습니다. ${asset.name}` };
        } catch (cause) {
            if (cause instanceof Error && cause.message === 'PNG, JPEG, WebP 이미지를 선택해주세요.') {
                return fail(400, { message: cause.message });
            }
            return fail(503, { message: '이미지를 등록할 수 없습니다. 잠시 후 다시 시도해주세요.' });
        }
    },
    logout: async ({ locals, cookies }) => {
        requireAdmin(locals);
        try { await logout(cookies.get(adminCookie)); }
        finally { cookies.delete(adminCookie, { path: '/' }); }
        redirect(303, '/login');
    }
};
