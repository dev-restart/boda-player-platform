import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import { hashPassword, matchesPassword, passwordProblem } from '../src/lib/server/password.ts';

test('초기 환경변수의 기존 scrypt 형식을 검증한다', async () => {
    const initial = randomBytes(20).toString('base64url');
    const salt = randomBytes(16).toString('hex');
    const hash = salt + ':' + scryptSync(initial, salt, 64).toString('hex');
    assert.equal(await matchesPassword(initial, hash), true);
    assert.equal(await matchesPassword(initial + '!', hash), false);
    assert.equal(await matchesPassword(initial, hash.slice(1)), false);
});

test('새 비밀번호의 공백과 한글을 보존하고 매번 다른 salt를 사용한다', async () => {
    const value = ' 한글과 공백을 포함한 긴 비밀번호입니다 🔐 ';
    const hash = await hashPassword(value);
    assert.notEqual(hash, await hashPassword(value));
    assert.equal(hash.includes(value), false);
    assert.equal(await matchesPassword(value, hash), true);
    assert.equal(await matchesPassword(value.trim(), hash), false);
    assert.equal(await matchesPassword(value, hash.replace('v1', 'v2')), false);
});

test('새 비밀번호는 15~64자로 현재 비밀번호와 다르고 확인란과 같아야 한다', () => {
    const current = 'a'.repeat(15);
    const valid = '가'.repeat(15);
    for (const value of ['', '한'.repeat(14), ' '.repeat(15), current, 'a'.repeat(65), valid + '\n']) {
        assert.ok(passwordProblem(current, value, value));
    }
    assert.ok(passwordProblem('', valid, valid));
    assert.ok(passwordProblem(current, valid, valid + ' '));
    assert.equal(passwordProblem(current, valid, valid), undefined);
    const longest = '🔐'.repeat(64);
    assert.equal(passwordProblem(current, longest, longest), undefined);
});
