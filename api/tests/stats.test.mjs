import test from 'node:test';
import assert from 'node:assert/strict';
import { measurement } from '../src/lib/server/measurement.ts';
import { dateRange, kst, counts, addCounts, csvLine } from '../src/lib/stats.ts';

const nonce = 'a'.repeat(32);
const start = {nonce,type:'start',path:'/ent/54',episode:2,ms:1800,known:true};
test('집계 날짜는 한국 시간 기준으로 바뀌며 조회 범위는 1~90일이다',()=>{
    assert.equal(kst(Date.parse('2026-12-11T15:00:00Z')).slice(0,10),'2026-12-12');
    const range=(a,b)=>dateRange(a,b,'2026-12-12');
    assert.equal(range('2026-12-06','2026-12-12').previous,'2026-11-29');
    assert.equal(range('2026-09-14','2026-12-12').length,90);
    for(const [a,b] of [['2026-09-13','2026-12-12'],['2026-12-12','2026-12-13'],['2026-02-29','2026-03-02'],['2026-11-10','2026-11-09']])assert.equal(range(a,b),null);
});
test('개인 식별자와 원문 입력, 과도한 값, 외부 주소는 받지 않는다',()=>{
    for(const addition of [{userId:'x'},{ip:'1'},{search:'query'},{title:'test'},{nonce:'abc'},{episode:-1},{ms:4000000},
        {path:'https://example.org/ent/54'},{path:'/ent/1?test'},{path:'/ent/54/5'},{type:'download'},{known:'true'}]){
        assert.equal(measurement({...start,...addition}),null);
    }
    assert.equal(measurement({nonce,type:'ad',code:'default',action:'played',slot:'home'}),null);
    assert.equal(measurement({nonce,type:'web',first:true,cookie:'123'}),null);
    assert.equal(measurement({nonce,type:'watch',path:'/movie/1',episode:0,ms:120001,valid:true,complete:false}),null);
});
test('요청과 실제 재생, 유효 시청, 완주와 실패를 따로 센다',()=>{
    const c=counts();
    const target={nonce,path:start.path,episode:2};
    for(const event of [{...target,type:'request'},start,{...target,type:'watch',ms:35000,valid:true,complete:false},
        {...target,type:'watch',ms:55000,valid:false,complete:true},{...target,type:'fail',issue:'network',version:'0.3.0'}]) {
        const parsed=measurement(event);
        assert.equal(parsed.key,'/ent/54|2');
        addCounts(c,parsed.values);
    }
    assert.deepEqual([c.requests,c.starts,c.watchMs,c.valid,c.complete,c.measured,c.failures],[1,1,90000,1,1,1,1]);
});
test('최초 실행과 일일 기기, 광고와 CSV를 구분한다',()=>{
    const app={nonce,type:'app',first:true,launch:true,install:true,language:'ko',version:'0.3.0'};
    assert.deepEqual(measurement(app).values,{installs:1,devices:1,launches:1});
    assert.deepEqual(measurement({...app,first:false,install:false}).values,{installs:0,devices:0,launches:1});
    assert.equal(measurement({...app,first:false}),null);
    assert.deepEqual(measurement({nonce,type:'ad',slot:'play',code:'default',action:'click'}).values,{clicks:1});
    assert.equal(csvLine(['=SUM(1)','A"B',2]),'"\'=SUM(1)","A""B","2"');
});
