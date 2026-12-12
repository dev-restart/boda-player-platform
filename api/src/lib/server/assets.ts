import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { GridFSBucket, ObjectId } from 'mongodb';
import type { AssetOption, ReleaseOption } from '$lib/config';
import { database } from './db';

const bucketName = 'boda_media';
export const objectIdPattern = /^[a-f0-9]{24}$/;
const maxImageBytes = 8 * 1024 * 1024;
type ReleaseMetadata = {
    kind: 'apk'; versionCode: number; versionName: string; sha256: string; signer: string; notes: string;
};
type ImageMetadata = { kind: 'image'; mime: string; sha256: string };
type Media = { _id: ObjectId; filename: string; length: number; metadata: ReleaseMetadata | ImageMetadata };

const media = async () => (await database()).collection<Media>(`${bucketName}.files`);
const bucket = async () => new GridFSBucket(await database(), { bucketName });

function imageMime(bytes: Buffer): string | null {
    if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
    if (bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
    if (bytes.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
}

export async function uploadImage(file: File): Promise<AssetOption> {
    if (file.size <= 0 || file.size > maxImageBytes) throw new Error('8MB 이하 이미지를 선택해주세요.');
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = imageMime(bytes);
    if (!mime) throw new Error('PNG, JPEG, WebP 이미지를 선택해주세요.');
    const metadata: ImageMetadata = { kind: 'image', mime, sha256: createHash('sha256').update(bytes).digest('hex') };
    const name = file.name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 100) || '광고 이미지';
    const stream = (await bucket()).openUploadStream(name, { metadata });
    await pipeline(Readable.from([bytes]), stream);
    return { path: `/assets/${stream.id.toHexString()}`, name };
}

export async function listImages(): Promise<AssetOption[]> {
    return (await (await media()).find({ 'metadata.kind': 'image' }).sort({ _id: -1 }).limit(250).toArray())
        .map((file) => ({ path: `/assets/${file._id.toHexString()}`, name: file.filename }));
}

function release(file: Media): ReleaseOption {
    if (file.metadata.kind !== 'apk') throw new Error('APK 파일을 확인할 수 없습니다.');
    return { id: file._id.toHexString(), apkPath: `/apk/${file._id.toHexString()}.apk`,
        versionCode: file.metadata.versionCode, versionName: file.metadata.versionName,
        sha256: file.metadata.sha256, sizeBytes: file.length, notes: file.metadata.notes };
}

export async function listReleases(): Promise<ReleaseOption[]> {
    return (await (await media()).find({ 'metadata.kind': 'apk' }).sort({ 'metadata.versionCode': -1 }).limit(40).toArray()).map(release);
}

export async function findRelease(id: string): Promise<ReleaseOption | null> {
    if (!objectIdPattern.test(id)) return null;
    const file = await (await media()).findOne({ _id: new ObjectId(id), 'metadata.kind': 'apk' });
    return file ? release(file) : null;
}

export async function knownImagePaths(paths: string[]) {
    if (paths.length === 0) return true;
    const ids = [...new Set(paths)].map((value) => new ObjectId(value.split('/').at(-1)));
    return await (await media()).countDocuments({ _id: { $in: ids }, 'metadata.kind': 'image' }) === ids.length;
}

export async function fileResponse(id: string, kind: 'image' | 'apk', request: Request, publicFile = true) {
    if (!objectIdPattern.test(id)) return null;
    const file = await (await media()).findOne({ _id: new ObjectId(id), 'metadata.kind': kind });
    if (!file) return null;
    const etag = `"${file.metadata.sha256}"`;
    const cacheControl = publicFile ? 'public, max-age=31536000, immutable' : 'private, no-store';
    const headers = new Headers({ ETag: etag, 'Cache-Control': cacheControl });
    if (request.headers.get('If-None-Match')?.split(',').some((tag) => tag.trim() === etag || tag.trim() === '*')) {
        return new Response(null, { status: 304, headers });
    }
    headers.set('Content-Length', String(file.length));
    if (file.metadata.kind === 'apk') {
        headers.set('Content-Type', 'application/vnd.android.package-archive');
        headers.set('Content-Disposition', `attachment; filename="Boda-${file.metadata.versionName}.apk"`);
    } else {
        headers.set('Content-Type', file.metadata.mime);
    }
    return new Response(request.method === 'HEAD' ? null :
        Readable.toWeb((await bucket()).openDownloadStream(file._id)) as ReadableStream<Uint8Array>, { headers });
}
