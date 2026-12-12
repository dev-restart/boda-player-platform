import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit';
import { adminCookie, validSession } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
    event.locals.isAdmin = false;
    const protectedRoute = event.route.id === '/admin' || event.route.id === '/login';
    if (protectedRoute) {
        try { event.locals.isAdmin = await validSession(event.cookies.get(adminCookie)); }
        catch { error(503, '관리 서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.'); }
    }
    const response = await resolve(event);
    if (protectedRoute) response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    return response;
};
