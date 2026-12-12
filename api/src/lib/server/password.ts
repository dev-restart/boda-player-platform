import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const storedPattern = /^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{128})$/;
const bootstrapPattern = /^([a-f0-9]{32}):([a-f0-9]{128})$/;

function derive(password: string, salt: string, bootstrap = false) {
    const options = bootstrap ? {} : { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 ** 2 };
    return new Promise<Buffer>((resolve, reject) => {
        scrypt(password, salt, 64, options, (err, key) => err ? reject(err) : resolve(key));
    });
}

export async function hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const key = await derive(password, salt);
    return `scrypt-v1:${salt}:${key.toString('hex')}`;
}

export async function matchesPassword(password: string, hash: string) {
    if (!password || Buffer.byteLength(password) > 256) return false;
    const bootstrap = bootstrapPattern.exec(hash);
    const parts = bootstrap ?? storedPattern.exec(hash);
    if (!parts) return false;
    const key = await derive(password, parts[1], Boolean(bootstrap));
    return timingSafeEqual(key, Buffer.from(parts[2], 'hex'));
}

export function passwordProblem(current: string, next: string, confirmation: string) {
    if (!current || !next || !confirmation) return '비밀번호를 모두 입력해 주세요.';
    if (Buffer.byteLength(next) > 256 || [...next].length < 15 || [...next].length > 64)
        return '새 비밀번호는 15~64자로 입력해 주세요.';
    if (!next.trim()) return '공백만으로는 비밀번호를 만들 수 없습니다.';
    if (/[\r\n]/.test(next)) return '새 비밀번호에서 줄바꿈을 제거해 주세요.';
    if (next !== confirmation) return '새 비밀번호가 일치하지 않습니다. 다시 확인해 주세요.';
    if (current === next) return '현재 비밀번호와 다른 비밀번호를 입력해 주세요.';
}
