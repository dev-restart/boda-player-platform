import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes, scryptSync } from 'node:crypto';

const source = process.argv[2];
if (!source) throw new Error('기존 Player의 서버 환경 파일 경로를 지정해주세요.');
if (existsSync('.env') || existsSync('.local/admin-credentials.txt')) {
    throw new Error('초기 설정이 이미 있습니다.');
}
process.loadEnvFile(source);
const mongo = process.env.MONGODB;
if (!mongo) throw new Error('기존 설정에 MongoDB 연결 정보가 없습니다.');

const username = 'boda-admin';
const adminUrl = 'http://127.0.0.1:4174/' + randomBytes(20).toString('hex');
const password = randomBytes(20).toString('base64url');
const salt = randomBytes(16).toString('hex');
const digest = scryptSync(password, salt, 64).toString('hex');
mkdirSync('.local', { recursive: true, mode: 0o700 });
writeFileSync('.local/admin-credentials.txt', `관리자 ID: ${username}\n초기 비밀번호: ${password}\n`, { flag: 'wx', mode: 0o600 });
writeFileSync('.env', [
    `MONGODB=${JSON.stringify(mongo)}`,
    'BODA_MONGODB_DB=boda',
    `BODA_ADMIN_URL=${adminUrl}`,
    `BODA_ADMIN_LOGIN=${username}`,
    `BODA_ADMIN_PASSWORD_HASH=${salt}:${digest}`,
    'ORIGIN=http://127.0.0.1:4174',
    'HOST=127.0.0.1',
    'PORT=4174',
    'BODY_SIZE_LIMIT=9M',
    ''
].join('\n'), { flag: 'wx', mode: 0o600 });
console.log('로컬 API 환경과 관리자 자격증명 파일을 생성했습니다.');
