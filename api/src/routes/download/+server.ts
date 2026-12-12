import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { readPublication } from '$lib/server/publication';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
    const publication = await readPublication().catch(() => {
        if (!dev) error(503, '다운로드 정보를 불러올 수 없습니다.');
        return null;
    });
    if (publication?.update) return new Response(null, {
        status: 302, headers: { Location: publication.update.apkPath, 'Cache-Control': 'no-store' }
    });
    if (dev) {
        const file = resolve('../android/app/build/outputs/apk/debug/Boda-debug.apk');
        const info = await stat(file).catch(() => null);
        if (info?.isFile()) {
            return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>, {
                headers: {
                    'Content-Type': 'application/vnd.android.package-archive',
                    'Content-Disposition': 'attachment; filename="Boda-development.apk"',
                    'Content-Length': String(info.size), 'Cache-Control': 'no-store'
                }
            });
        }
    }
    error(404, '아직 게시된 Boda APK가 없습니다.');
};
export const HEAD = GET;
