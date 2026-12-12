import test from 'node:test';
import assert from 'node:assert/strict';
import { posterPath, posterUrl, sourcePath } from '../src/lib/catalog.ts';
import { parseBoard, parseHome, parseSearch, limitedBytes } from '../src/lib/server/catalog.ts';
import { hero, enabled, move, works } from '../src/lib/editor.ts';

const thumb = 'https://api3.apisvc11.com/data/peakl/thumb/cover-1.webp';
const card = (id) => `<div class="item"><a class="img" href="/drama/${id}/87"><img src="${thumb}"></a><a class="title">작품 ${id}</a></div>`;

test('작품 링크에서 회차와 매개변수를 제외하고 TV몬의 작품만 허용한다', () => {
    assert.equal(sourcePath('https://tvmon1.com/movie/72/2?foo=bar'), '/movie/72');
    assert.equal(sourcePath('/bbs/board.php?bo_table=ani_movie&wr_id=32&ep_idx=99'), '/ani_movie/32');
    for (const link of ['https://example.org/movie/72', '/movie/0', '/movie/12/3/x', '/movie/13.mp4']) assert.equal(sourcePath(link), '');
});

test('앱에서 읽을 수 있는 포스터 경로로 바꾸고 허용된 이미지 경로만 되돌린다', () => {
    for (const url of [thumb, 'https://image.tmdb.org/t/p/w500/img.jpg','https://api3.apisvc11.com/data/file/drama/cc.png',
        'https://thumbnail.laftel.net/items/home/cover.jpg']) {
        assert.equal(posterUrl(posterPath(url)),url);
    }
    for (const url of ['https://example.com/img/foo.png', thumb + '?other=1', thumb.replace('.webp','.mp4')]) assert.equal(posterPath(url),'');
    assert.equal(posterUrl('/posters/media/img/../banner/a.png'), '');
});

test('홈의 순위는 10개까지만 복사하고 실제로 보이는 섹션의 순서를 유지한다', () => {
    const html = `<section><h2>현재 순위</h2>${Array.from({length:12},(_,i)=>card(i+1)).join('')}</section>
        <section><h2>드라마<a>전체보기</a></h2>${card(3)}${card(3)}${card(11)}</section>
        <!--<section><h2>숨김</h2>${card(15)}</section>-->`;
    const {home,items} = parseHome(html);
    assert.equal(home.rankings.length,10);
    assert.equal(home.rows.length,1);
    assert.equal(home.rows[0].title,'드라마');
    assert.equal(works(home,0).length,2);
    assert.equal(items.length,11);
    assert.ok(enabled(home));
    assert.equal(hero(home).sourcePath,'/drama/1');
    move(home.rankings,0,1);
    assert.equal(hero(home).sourcePath,'/drama/2');
    assert.throws(()=>parseHome('<html></html>'));
});

test('게시판이 닫히지 않아도 다음 페이지를 찾고 다른 게시판의 응답을 거른다', () => {
    const html = `<div id="bo_list"><input name="page" value="2"><input name="bo_table" value="drama">
        ${card(20)}<nav class="pg_wrap"><a href="/drama?sst=subidx&amp;page=3">3</a></nav>`;
    const data = parseBoard(html,'drama',2);
    assert.equal(data.more,true);
    assert.equal(data.items[0].imagePath,posterPath(thumb));
    assert.throws(()=>parseBoard(html,'drama',3));
    assert.throws(()=>parseBoard(html,'movie',2));
});

test('검색 결과에서 중복과 HTML을 정리하고 재생 데이터는 넘기지 않는다', () => {
    const row = {href:'/ent/1',wr_subject:'<b>작품</b> &amp; 이야기',wr_4:thumb,wr_6:'2025-05-22',video:'omitted'};
    for (const list of [[row,row],{a:row,b:row}]) {
        const {items}=parseSearch(JSON.stringify({list}));
        assert.equal(items.length,1);
        assert.equal(items[0].title,'작품 & 이야기');
        assert.equal(items[0].year,'2025');
        assert.ok(!Object.hasOwn(items[0],'video'));
    }
    assert.throws(()=>parseSearch('{"success":false}'));
});

test('실제 크기가 제한을 초과하는 응답을 거부한다', async () => {
    await assert.rejects(limitedBytes(new Response('123456'),5));
    assert.equal((await limitedBytes(new Response('12345'),5)).toString(),'12345');
});
