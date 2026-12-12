import { env } from '$env/dynamic/private';
import { createHash, randomBytes } from 'node:crypto';
import { MongoServerError } from 'mongodb';
import { database } from './db';
import { hashPassword, matchesPassword, passwordProblem } from './password';

const maxAgeSeconds = 8 * 60 * 60;
const windowMs = 10 * 60 * 1000;
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const adminCookie = 'boda_admin_session';
type Session = { _id: string; expiresAt: Date };
type Attempts = { _id: string; count: number; expiresAt: Date };
type Credential = { _id: string; hash: string; changedAt: Date };
let indexes: Promise<unknown> | undefined;

async function collections() {
    const db = await database();
    const sessions = db.collection<Session>('boda_admin_sessions');
    const attempts = db.collection<Attempts>('boda_login_attempts');
    const credentials = db.collection<Credential>('boda_admin_credentials');
    indexes ??= Promise.all([
        sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
        attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    ]).catch((error) => { indexes = undefined; throw error; });
    await indexes;
    return { sessions, attempts, credentials };
}

type Collections = Awaited<ReturnType<typeof collections>>;

// The local console shares the production DB, but has its own bootstrap password.
function scope() {
    const host = new URL(env.BODA_ADMIN_URL!).hostname;
    return ['127.0.0.1', 'localhost', '[::1]'].includes(host) ? 'local' : 'production';
}

async function account({ credentials }: Collections) {
    const username = env.BODA_ADMIN_LOGIN;
    const id = scope();
    const stored = await credentials.findOne({ _id: id });
    const hash = stored ? stored.hash : env.BODA_ADMIN_PASSWORD_HASH;
    if (!username || !hash) throw new Error('관리자 계정 초기 설정이 필요합니다.');
    // Rotating the hash invalidates every previous session, including in-flight logins.
    const sessionId = (token: string) => digest(JSON.stringify([id, username, hash, token]));
    return { id, username, hash, stored, sessionId };
}

async function attempt({ attempts }: Collections, action: 'login' | 'password', address: string) {
    const bucket = Math.floor(Date.now() / windowMs);
    const key = digest(`${scope()}/${action}/${address}/${bucket}`);
    const res = await attempts.findOneAndUpdate({ _id: key }, {
        $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs) }
    }, { upsert: true, returnDocument: 'after' });
    return res && res.count <= 8 ? key : null;
}

export async function login(username: string, password: string, address: string) {
    const db = await collections();
    const key = await attempt(db, 'login', address);
    if (!key) return { status: 'limited' as const };
    if (!username || username.length > 80 || !password || Buffer.byteLength(password) > 256) return { status: 'invalid' as const };
    const admin = await account(db);
    if (!await matchesPassword(password, admin.hash) || username !== admin.username) {
        return { status: 'invalid' as const };
    }
    const token = randomBytes(32).toString('base64url');
    await db.sessions.insertOne({ _id: admin.sessionId(token), expiresAt: new Date(Date.now() + maxAgeSeconds * 1000) });
    await db.attempts.deleteOne({ _id: key });
    return { status: 'ok' as const, token, maxAge: maxAgeSeconds };
}

export async function validSession(token: string | undefined) {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return false;
    const db = await collections();
    const admin = await account(db);
    return Boolean(await db.sessions.findOne({ _id: admin.sessionId(token), expiresAt: { $gt: new Date() } }));
}

export async function logout(token: string | undefined) {
    if (!token) return;
    const db = await collections();
    const admin = await account(db);
    await db.sessions.deleteOne({ _id: admin.sessionId(token) });
}

export async function changePassword(token: string, current: string, next: string, confirmation: string, address: string) {
    const message = passwordProblem(current, next, confirmation);
    if (message) return { status: 400, message };
    const db = await collections();
    const admin = await account(db);
    const conflict = { status: 409, message: '로그인 정보가 변경됐습니다. 다시 로그인해 주세요.' };
    if (!await db.sessions.findOne({ _id: admin.sessionId(token), expiresAt: { $gt: new Date() } })) return conflict;
    const key = await attempt(db, 'password', address);
    if (!key) return { status: 429, message: '시도 횟수를 초과했습니다. 10분 후 다시 시도해 주세요.' };
    if (!await matchesPassword(current, admin.hash)) return { status: 400, message: '현재 비밀번호가 맞지 않습니다.' };
    const hash = await hashPassword(next);
    const changedAt = new Date();
    if (admin.stored) {
        const result = await db.credentials.updateOne({ _id: admin.id, hash: admin.hash }, { $set: { hash, changedAt } });
        if (!result.matchedCount) return conflict;
    } else {
        try { await db.credentials.insertOne({ _id: admin.id, hash, changedAt }); }
        catch (cause) {
            if (cause instanceof MongoServerError && cause.code === 11000) return conflict;
            throw cause;
        }
    }
    await db.attempts.deleteOne({ _id: key }).catch(() => {});
}
