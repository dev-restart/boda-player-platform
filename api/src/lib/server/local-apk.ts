import { env } from '$env/dynamic/private';
import { execFile } from 'node:child_process';
import { mkdtemp, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

export function localImportEnabled(url: URL) {
    return !env.VERCEL && env.BODA_LOCAL_APK_IMPORT === '1' &&
        ['127.0.0.1', 'localhost'].includes(url.hostname) &&
        !!(env.ANDROID_HOME || env.ANDROID_SDK_ROOT || env.BODA_ANDROID_BUILD_TOOLS) &&
        !!env.MONGODB && /^[a-f0-9]{64}$/i.test(env.BODA_RELEASE_CERT_SHA256 ?? '');
}

// Only the authenticated, explicitly enabled local server can invoke the same verifier as release:import.
export async function importLocalApk(file: File, notes: string) {
    const directory = await mkdtemp(join(tmpdir(), 'boda-release-'));
    const path = join(directory, 'release.apk');
    try {
        await writeFile(path, new Uint8Array(await file.arrayBuffer()), { mode: 0o600, flag: 'wx' });
        await run(process.execPath, [resolve('scripts/import-apk.mjs'), path, notes], {
            timeout: 90000, env: {
                PATH: process.env.PATH, JAVA_HOME: env.JAVA_HOME, HOME: process.env.HOME,
                ANDROID_HOME: env.ANDROID_HOME, ANDROID_SDK_ROOT: env.ANDROID_SDK_ROOT,
                BODA_ANDROID_BUILD_TOOLS: env.BODA_ANDROID_BUILD_TOOLS,
                BODA_RELEASE_CERT_SHA256: env.BODA_RELEASE_CERT_SHA256,
                MONGODB: env.MONGODB, BODA_MONGODB_DB: env.BODA_MONGODB_DB
            }
        });
    } finally {
        await unlink(path).catch(() => {});
        await rmdir(directory);
    }
}
