import { fail, redirect } from '@sveltejs/kit';
import { adminCookie, login } from '$lib/server/auth';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
    if (locals.isAdmin) redirect(303, `/${params.access}/desk`);
};

export const actions: Actions = {
    default: async ({ request, cookies, url, params, getClientAddress }) => {
        const fields = await request.formData();
        const username = String(fields.get('username') ?? '').trim().slice(0, 81);
        const password = String(fields.get('password') ?? '');
        let result;
        try { result = await login(username, password, getClientAddress()); }
        catch { return fail(503, { username, message: '관리 서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.' }); }
        if (result.status !== 'ok') return fail(result.status === 'limited' ? 429 : 400, {
            username,
            message: result.status === 'limited' ? '로그인 시도가 많습니다. 잠시 후 다시 시도해주세요.' : '아이디와 비밀번호를 확인해주세요.'
        });
        cookies.set(adminCookie, result.token, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: result.maxAge });
        redirect(303, `/${params.access}/desk`);
    }
};
