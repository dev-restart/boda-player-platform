import test from 'node:test';
import assert from 'node:assert/strict';
import { configuredOrigin, defaultOrigin, sourcePath } from '../src/lib/catalog.ts';
import { featuredWorks, hero, move, works } from '../src/lib/editor.ts';

test('호스트 변경 시 새 출처만 작품 경로로 바꾸고 로컬 및 잘못된 주소를 거부한다', () => {
    const origin = configuredOrigin('https://MEDIA.example.com:443/');
    assert.equal(origin, 'https://media.example.com');
    assert.equal(sourcePath(origin + '/ent/225/54', origin), '/ent/225');
    assert.equal(sourcePath(defaultOrigin + '/ent/225', origin), '');
    for (const address of ['http://media.example.com','https://127.0.0.1','https://a.local',
        'https://media.example.com/a','https://user@media.example.com','https://a.b.internal',
        'https://a.b.com?foo', 'https://example.com:8000', 'https://example.com/../']) {
        assert.equal(configuredOrigin(address), '');
    }
});

test('대표 영상은 기존 1편 편성과 다중 편성을 모두 읽고 드래그한 위치에 삽입한다', () => {
    const original = { title: '하나' };
    assert.deepEqual(featuredWorks({ featured: original }), [original]);
    const home = { featured: original, featuredItems: [original, {title:'둘'}, {title:'셋'}, {title:'넷'}] };
    move(works(home, 'featured'), 0, 3);
    assert.deepEqual(home.featuredItems.map(x=>x.title), ['둘','셋','넷','하나']);
    assert.equal(hero(home).title, '둘');
    move(works(home, 'featured'), 3, -3);
    assert.equal(hero(home), original);
});

test('일시 장애, 점검 응답, 빈 HTML과 복구를 구분하고 동시 확인을 합친다', async t => {
    const original = process.env.BODA_SOURCE_ORIGIN;
    const flag = process.env.BODA_SOURCE_MAINTENANCE;
    t.after(() => {
        if (original == null) delete process.env.BODA_SOURCE_ORIGIN; else process.env.BODA_SOURCE_ORIGIN = original;
        if (flag == null) delete process.env.BODA_SOURCE_MAINTENANCE; else process.env.BODA_SOURCE_MAINTENANCE = flag;
    });
    const origin = 'https://service.example.org';
    process.env.BODA_SOURCE_ORIGIN = origin;
    process.env.BODA_SOURCE_MAINTENANCE = '0';
    const {sourceStatus} = await import('../src/lib/server/catalog.ts?auto');
    let reply;
    const requests = t.mock.method(globalThis, 'fetch', async (url, opts) => {
        assert.equal(url.href, origin+'/');
        assert.equal(opts.redirect,'error');
        return reply();
    });
    reply = () => { throw new Error('connection'); };
    const pair = await Promise.all([sourceStatus(),sourceStatus()]);
    assert.equal(requests.mock.callCount(),1);
    assert.equal(pair[0].status,'unstable');
    assert.equal(pair[1],pair[0]);
    reply = () => new Response('busy', {status:503});
    assert.equal((await sourceStatus(true)).status,'maintenance');
    reply = () => new Response('<title>점검 중</title>');
    assert.equal((await sourceStatus(true)).status,'maintenance');
    reply = () => new Response('<html>no listings here</html>');
    assert.equal((await sourceStatus(true)).status,'unstable');
    reply = () => new Response('<section><h2>작품</h2><div class="item"><a class="img" href="/drama/12"></a><a class="title">영상</a></div></section>');
    const ready = await sourceStatus(true);
    assert.equal(ready.status,'online');
    assert.equal(ready.origin,origin);
    assert.equal(await sourceStatus(),ready);
    const before = requests.mock.callCount();
    process.env.BODA_SOURCE_MAINTENANCE = '1';
    const planned = await import('../src/lib/server/catalog.ts?maintenance');
    assert.equal((await planned.sourceStatus()).status,'maintenance');
    assert.equal(requests.mock.callCount(),before);
});
