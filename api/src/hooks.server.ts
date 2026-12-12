import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { adminCookie, validSession } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
    event.locals.isAdmin = false;
    const protectedRoute = event.route.id === '/[access]' || event.route.id?.startsWith('/[access]/');
    if (protectedRoute) {
        const access = event.params.access;
        if (!access || !/^[a-f0-9]{40}$/.test(access) || env.BODA_ADMIN_URL !== `${event.url.origin}/${access}`) {
            return new Response('Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
        }
        try { event.locals.isAdmin = await validSession(event.cookies.get(adminCookie)); }
        catch { error(503, '관리 서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.'); }
    }
    const response = await resolve(event);
    if (protectedRoute) {
        response.headers.set('Cache-Control', 'private, no-store');
        // Keep the Origin on form submissions without sending the private path as a referrer.
        response.headers.set('Referrer-Policy', 'strict-origin');
        response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    return response;
};
