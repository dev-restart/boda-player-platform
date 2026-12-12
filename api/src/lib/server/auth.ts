import { env } from '$env/dynamic/private';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { database } from './db';

const derive = promisify(scrypt);
const maxAgeSeconds = 8 * 60 * 60;
const windowMs = 10 * 60 * 1000;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const adminCookie = 'boda_admin_session';
type Session = { _id: string; expiresAt: Date };
type Attempts = { _id: string; count: number; expiresAt: Date };
let indexes: Promise<unknown> | undefined;

async function collections() {
    const db = await database();
    const sessions = db.collection<Session>('boda_admin_sessions');
    const attempts = db.collection<Attempts>('boda_login_attempts');
    indexes ??= Promise.all([
        sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    ]).catch((error) => { indexes = undefined; throw error; });
    await indexes;
    return { sessions, attempts };
}

export async function login(username: string, password: string, address: string) {
    if (!env.BODA_ADMIN_LOGIN || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(env.BODA_ADMIN_PASSWORD_HASH ?? '')) {
        throw new Error('관리자 계정 초기 설정이 필요합니다.');
    }
    const { sessions, attempts } = await collections();
    const now = Date.now();
    const bucket = Math.floor(now / windowMs);
    const key = digest(`${address}/${bucket}`);
    const res = await attempts.findOneAndUpdate({ _id: key }, {
        $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs) }
    }, { upsert: true, returnDocument: 'after' });
    if (!res || res.count > 8) return { status: 'limited' as const };
    if (!username || username.length > 80 || !password || Buffer.byteLength(password) > 256) return { status: 'invalid' as const };
    const [salt, hash] = env.BODA_ADMIN_PASSWORD_HASH!.split(':');
    const actual = await derive(password, salt, 64) as Buffer;
    if (!timingSafeEqual(actual, Buffer.from(hash, 'hex')) || username !== env.BODA_ADMIN_LOGIN) {
        return { status: 'invalid' as const };
    }
    const token = randomBytes(32).toString('base64url');
    await sessions.insertOne({ _id: digest(token), expiresAt: new Date(now + maxAgeSeconds * 1000) });
    await attempts.deleteOne({ _id: key });
    return { status: 'ok' as const, token, maxAge: maxAgeSeconds };
}

export async function validSession(token: string | undefined) {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
    const { sessions } = await collections();
    return Boolean(await sessions.findOne({ _id: digest(token), expiresAt: { $gt: new Date() } }, { projection: { _id: 1 } }));
}

export async function logout(token: string | undefined) {
    if (!token) return;
    const { sessions } = await collections();
    await sessions.deleteOne({ _id: digest(token) });
}
