import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { GridFSBucket, MongoClient } from 'mongodb';

const maxBytes = 256 * 1024 * 1024;
const path = process.argv[2] ? resolve(process.argv[2]) : null;
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
const buildTools = process.env.BODA_ANDROID_BUILD_TOOLS || (sdk && readdirSync(join(sdk, 'build-tools'))
    .filter((entry) => /^\d+\.\d+\.\d+$/.test(entry))
    .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
    .map((entry) => join(sdk, 'build-tools', entry))
    .find((entry) => existsSync(join(entry, 'aapt')) && existsSync(join(entry, 'apksigner'))));
if (!path || !buildTools || !process.env.MONGODB) {
    throw new Error('APK 파일 경로, Android SDK Build Tools, MongoDB 연결 설정이 필요합니다.');
}
const info = statSync(path);
if (!info.isFile() || info.size <= 0 || info.size > maxBytes) throw new Error('256MiB 이하의 APK 파일을 선택해주세요.');

const badging = execFileSync(join(buildTools, 'aapt'), ['dump', 'badging', path], { encoding: 'utf8' });
const infoLine = badging.match(/^package: name='([^']+)' versionCode='([0-9]+)' versionName='([^']+)'/m);
if (!infoLine || infoLine[1] !== 'app.boda.player' || !/^[0-9A-Za-z][0-9A-Za-z.\x2b_-]{0,39}$/.test(infoLine[3])) {
    throw new Error('app.boda.player 패키지의 버전 이름이 지정된 APK가 필요합니다.');
}
const versionCode = Number(infoLine[2]);
const versionName = infoLine[3];
if (!Number.isSafeInteger(versionCode) || versionCode <= 0) throw new Error('유효한 버전 코드가 필요합니다.');
const certificate = execFileSync(join(buildTools, 'apksigner'), ['verify', '--print-certs', path], { encoding: 'utf8' });
// Build Tools 37 labels signatures by scheme ("V2 Signer:") instead of "Signer #1".
const fingerprints = [...certificate.matchAll(/^(?:Signer #\d+|V[1-4](?:\.1)? Signer:) certificate SHA-256 digest: ([a-fA-F0-9]{64})$/gm)];
if (fingerprints.length !== 1 || /CN=Android Debug(?:,|$)/im.test(certificate)) throw new Error('배포 서명으로 서명한 APK가 필요합니다.');
const signer = fingerprints[0][1].toLowerCase();
const expectedSigner = process.env.BODA_RELEASE_CERT_SHA256?.trim().toLowerCase();
if (expectedSigner && signer !== expectedSigner) throw new Error('Boda 배포 인증서가 일치하지 않습니다.');

const client = new MongoClient(process.env.MONGODB, { serverSelectionTimeoutMS: 6500 });
try {
    const db = client.db(process.env.BODA_MONGODB_DB || 'boda');
    const files = db.collection('boda_media.files');
    await files.createIndex({ 'metadata.versionCode': 1 }, {
        unique: true, partialFilterExpression: { 'metadata.kind': 'apk' }
    });
    const last = await files.findOne({ 'metadata.kind': 'apk' }, { sort: { 'metadata.versionCode': -1 } });
    if (last && (last.metadata.signer !== signer || last.metadata.versionCode >= versionCode)) {
        throw new Error('마지막 등록 APK와 서명이 같고 버전 코드가 높은 APK가 필요합니다.');
    }
    const bucket = new GridFSBucket(db, { bucketName: 'boda_media' });
    const out = bucket.openUploadStream(`Boda-${versionName}.apk`, { metadata: { kind: 'staging' } });
    const hash = createHash('sha256');
    let seen = 0;
    const tap = new Transform({
        transform(chunk, _encoding, done) {
            seen += chunk.length;
            if (seen > maxBytes) return done(new Error('허용 크기를 초과했습니다.'));
            hash.update(chunk);
            done(null, chunk);
        }
    });
    try {
        await pipeline(createReadStream(path), tap, out);
        if (seen !== info.size || statSync(path).mtimeMs !== info.mtimeMs) throw new Error('등록 중에 APK 파일이 변경됐습니다.');
        await files.updateOne({ _id: out.id }, { $set: { metadata: {
            kind: 'apk', sha256: hash.digest('hex'), signer, versionCode, versionName,
            notes: process.argv.slice(3).join(' ').trim().slice(0, 1000)
        } } });
    } catch (error) {
        await bucket.delete(out.id).catch(() => {});
        throw error;
    }
    console.log(`Boda ${versionName} (${versionCode}) 등록 완료. 관리자 화면에서 선택하고 게시해주세요.`);
} finally { await client.close(); }
