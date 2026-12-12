<script lang="ts">
    import { onMount } from 'svelte';
    import { Button } from '$lib/components/ui/button';
    import * as Dialog from '$lib/components/ui/dialog';
    import { reports, fields, kst, dayShift, dateRange, counts, csvLine, type Report, type Stats, type Counts,
        type Metric, type Program, type Series } from './stats';
    import type { Work } from './config';
    import Refresh from '@lucide/svelte/icons/refresh-cw';
    import Download from '@lucide/svelte/icons/download';
    import ArrowRight from '@lucide/svelte/icons/arrow-right';
    import Chart from '@lucide/svelte/icons/chart-no-axes-combined';
    import Users from '@lucide/svelte/icons/users';
    import Monitor from '@lucide/svelte/icons/monitor';
    import Play from '@lucide/svelte/icons/circle-play';
    import Clock from '@lucide/svelte/icons/clock';
    import Click from '@lucide/svelte/icons/mouse-pointer-click';
    import Alert from '@lucide/svelte/icons/triangle-alert';
    import Poster from './Poster.svelte';
    import Trend from './Trend.svelte';

    let { page, navigate, feature }: { page: Report; navigate: (page:Report)=>void; feature: (work:Work)=>void } = $props();
    const presets = ['오늘','어제','7일','30일','90일','직접 선택'];
    let preset = $state(2);
    const initialDay = kst().slice(0,10);
    let today = $state(initialDay);
    let start = $state(dayShift(initialDay,-6));
    let end = $state(initialDay);
    let data = $state.raw<Stats>();
    let notice = $state('');
    let busy = $state(false);
    let controller: AbortController | undefined;
    let category = $state('');
    let sort = $state('valid');
    let selected = $state.raw<Program>();
    let limit = $state(20);
    const descriptions = {
        dashboard:'방문부터 실제 영상 시청까지 한눈에 확인하세요.',
        audience:'방문 브라우저와 활성 기기는 하루에 한 번씩 셉니다. 여러 날을 선택하면 일별 수치를 합산합니다.',
        viewing:'광고와 일시정지, 탐색 구간은 제외합니다. 30초 이상 재생하면 유효 시청으로 집계합니다.',
        campaigns:'홈과 재생 전 광고의 노출, 클릭, 재생 전환을 비교합니다.',
        incidents:'서버 상태 변화와 앱에서 보고한 오류를 구분해 확인하세요.'
    };
    const kpis = {
        dashboard:['visitors','devices','valid','watchMs','downloads','average','impressions','ctr'],
        audience:['visits','visitors','downloads','installs','launches','devices'],
        viewing:['details','requests','starts','valid','watchMs','average','completion','failRate'],
        campaigns:['impressions','clicks','ctr','adAverage'],
        incidents:['errors','failures','failRate','prepare']
    } as const;
    type K = (typeof kpis)[Report][number];
    const extra = { average:'평균 시청 시간',completion:'완주율',failRate:'재생 실패율',ctr:'광고 클릭률',adAverage:'평균 노출 시간',prepare:'평균 재생 준비' };
    const icons = { visitors:Users,devices:Monitor,valid:Play,watchMs:Clock,downloads:Download,average:Clock,ctr:Click,
        failures:Alert,errors:Alert,clicks:Click,impressions:Monitor,starts:Play };
    const titles = { ...fields, ...extra,watchMs:'총 시청 시간',valid:'유효 시청',downloads:'APK 다운로드 요청',visitors:'방문 브라우저',installs:'최초 실행' };
    const num = (n:number) => n.toLocaleString('ko-KR',{maximumFractionDigits:1});
    const percent = (a:number,b:number) => b ? num(a/b*100)+'%' : '—';
    const date = (at:string) => new Date(at).toLocaleString('ko-KR',{ timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
    function duration(ms:number) {
        const s = Math.round(ms/1000);
        if (s>=3600) return num(Math.floor(s/3600))+'시간 '+Math.floor(s/60)%60+'분';
        return s>=60 ? Math.floor(s/60)+'분 '+s%60+'초' : num(ms/1000)+'초';
    }
    function value(c:Counts,k:K) {
        switch(k) {
            case 'average':return c.starts?c.watchMs/c.starts:null;
            case 'adAverage':return c.impressions?c.adMs/c.impressions:null;
            case 'prepare':return c.starts?c.loadMs/c.starts:null;
            case 'completion':return c.measured?100*c.complete/c.measured:null;
            case 'failRate':return c.requests?100*c.failures/c.requests:null;
            case 'ctr':return c.impressions?100*c.clicks/c.impressions:null;
            default:return c[k];
        }
    }
    function format(v:number|null,k:K) {
        if (v===null) return '—';
        if (['average','watchMs','adAverage','prepare'].includes(k)) return duration(v);
        return num(v)+(['completion','failRate','ctr'].includes(k)?'%':'');
    }
    async function load(i = preset) {
        today = kst().slice(0,10);
        preset=i;
        if (i!==5) {
            end = i===1 ? dayShift(today,-1) : today;
            start=dayShift(end,1-[1,1,7,30,90][i]);
        }
        controller?.abort();
        controller=new AbortController();
        const signal=controller.signal;
        if (!dateRange(start,end,today)) {busy=false;notice='오늘까지 최대 90일을 선택하세요.';return;}
        busy=true;
        notice='';
        try {
            const response = await fetch(location.pathname+'/stats?'+new URLSearchParams({start,end}),{signal,cache:'no-store'});
            if (!response.ok) throw new Error(response.status===401?'세션이 만료됐습니다. 다시 로그인해 주세요.':'통계를 불러올 수 없습니다.');
            const next:Stats=await response.json();
            if (!signal.aborted) {
                data=next; selected=undefined; category=''; limit=20;
                if (end!==today && ['recent','week'].includes(sort)) sort='valid';
            }
        } catch (error) {
            if (!signal.aborted) notice=error instanceof Error?error.message:'통계를 불러오지 못했습니다.';
        } finally { if (!signal.aborted) busy=false; }
    }
    onMount(()=>{ void load(); return ()=>controller?.abort(); });

    const all = $derived((data?.content ?? []).filter(program=>Object.values(program.values).some(Boolean)));
    const categories = $derived([...new Set(all.map(item=>item.work.category).filter(Boolean))]);
    function score(item:Program) {
        if (sort==='recent'||sort==='week') return item[sort];
        if (sort==='rise') return item.values.valid-item.previous.valid;
        if (sort==='completion') return value(item.values,'completion') ?? -1;
        return item.values[sort as Metric];
    }
    const sorted = $derived((sort==='week'||sort==='recent'?data?.content ?? []:all)
        .filter(item=>(!category || item.work.category===category) && (!['week','recent'].includes(sort) || score(item)>0))
        .sort((a,b)=>score(b)-score(a)));
    const dailyMetrics: Record<Report,Metric[]> = {
        dashboard:['valid','visitors','devices','starts','watchMs','downloads'], audience:['visitors','visits','devices','launches','installs','downloads'],
        viewing:['starts','valid','details','watchMs','failures'],campaigns:['impressions','clicks','followed'],incidents:['errors','failures']
    };
    function download(report:Stats) {
        const keys = Object.keys(fields) as Metric[];
        const lines = [csvLine(['구분','항목','세부 항목',...keys.map(k=>fields[k])])];
        function push(section:string, label:string, note:string, c:Counts) {
            lines.push(csvLine([section,label,note,...keys.map(k=>c[k])]));
        }
        push('합계',report.start,report.end,report.current);
        for (const item of report.days) push('일별',item.name,'',item.values);
        for (const item of report.hours) push('시간대',item.name+'시','',item.values);
        for (const item of report.versions) push('버전',item.name,'',item.values);
        for (const item of report.languages) push('언어',item.name,'',item.values);
        for (const p of all) {
            push('작품',p.work.title,p.name,p.values);
            for (const row of p.episodes) push('회차',p.work.title,row.name==='0'?'단편·미상':row.name+'회',row.values);
            for (const row of p.days) push('작품별 일자',p.work.title,row.name,row.values);
        }
        for (const ad of report.ads) push('광고',ad.name,ad.slot+' / '+ad.code,ad.values);
        for (const error of report.errors) push('오류',error.name,error.version,error.values);
        for (const change of report.incidents) push('서버 상태',date(change.at),change.status,counts());
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
        a.download='Boda-'+report.start+'-'+report.end+'.csv';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
</script>

{#snippet breakdown(title:string, rows:Series[], metric:Metric)}
    {@const max=Math.max(1,...rows.map(r=>r.values[metric]))}
    <section class="panel stack content-start">
        <h2>{title}</h2>
        {#each [...rows].sort((a,b)=>b.values[metric]-a.values[metric]) as line (line.name)}
            <div>
                <div class="title-bar"><span>{line.name}</span><strong>{num(line.values[metric])}</strong></div>
                <div class="mt-2 h-2 rounded-lg bg-muted"><div class="h-full rounded-lg bg-primary" style:width={line.values[metric]/max*100+'%'}></div></div>
            </div>
        {:else}<p class="muted">집계된 데이터가 없습니다.</p>{/each}
    </section>
{/snippet}

<div class="stack stats">
    <div class="title-bar">
        <div><h1>{reports[page]}</h1><p class="muted mt-1">{descriptions[page]}</p></div>
        <div class="actions">
            <Button variant="outline" disabled={busy} onclick={()=>load()}><Refresh class={busy?'animate-spin':''}/>새로고침</Button>
            <Button disabled={!data || busy || !!notice} onclick={()=>data && download(data)}><Download/>CSV 다운로드</Button>
        </div>
    </div>
    <div class="title-bar">
        <div class="actions">
            <div class="ranges">
                {#each presets as label,i (label)}
                    <button aria-pressed={i===preset} onclick={()=>{ if(i===5) preset=i; else void load(i); }}>{label}</button>
                {/each}
            </div>
            {#if preset===5}
                <form class="actions" onsubmit={e=>{e.preventDefault();void load(5);}}>
                    <input type="date" aria-label="시작일" max={today} bind:value={start} required />
                    <input type="date" aria-label="종료일" max={today} bind:value={end} required />
                    <Button type="submit" size="sm">조회</Button>
                </form>
            {/if}
        </div>
        {#if data}<span class="muted">{data.start} – {data.end} · {date(data.asOf)} 기준</span>{/if}
    </div>
    {#if notice}<div class="warning" role="alert">{notice}</div>
    {:else if !data}<p class="panel py-14 text-center" role="status">통계를 불러오는 중…</p>
    {:else}
        {@const report=data}
        {@const c=report.current}
        <div aria-busy={busy} class="stack" class:opacity-60={busy}>
            {#if !Object.values(c).some(Boolean)}
                <p class="notice">선택한 기간에 기록된 이용 수치가 없습니다. 통계 기능이 포함된 웹과 앱에서 보내는 데이터부터 표시됩니다.</p>
            {/if}
            <div class="tiles">
                {#each kpis[page] as k (k)}
                    {@const current=value(c,k)}
                    {@const prev=value(report.previous,k)}
                    {@const delta=prev && current!==null ? (current-prev)/prev*100 : null}
                    {@const Icon = icons[k as keyof typeof icons] ?? Chart}
                    <div class="panel tile">
                        <div class="title-bar"><span>{titles[k]}{report.days.length>1 && ['visitors','devices'].includes(k)?' 합계':''}</span>
                            <span class="icon"><Icon size={16}/></span></div>
                        <strong>{format(current,k)}</strong>
                        <div class="muted">
                            {#if delta!==null}
                                <b class:up={delta>0} class:down={delta<0}>{delta>0?'+':''}{num(delta)}%</b> 직전 {report.days.length}일 대비
                            {:else}직전 {report.days.length}일 · {format(prev,k)}{/if}
                        </div>
                    </div>
                {/each}
            </div>
            {#if page==='dashboard' || page==='audience'}
                <div class="split">
                    {#key page}<Trend title="일별 추이" lines={report.days} options={dailyMetrics[page]}/>{/key}
                    <Trend title="시간대별 이용" lines={report.hours} hourly options={['starts','devices','visits','launches','watchMs']}/>
                </div>
            {:else}
                {#key page}<Trend title="일별 추이" lines={report.days} options={dailyMetrics[page]}/>{/key}
            {/if}
            {#if page==='audience'}
                {@render breakdown('이용 단계별 건수',[
                    {name:'방문 브라우저',values:{...counts(),visits:c.visitors}},
                    {name:'APK 다운로드 요청',values:{...counts(),visits:c.downloads}},
                    {name:'최초 실행',values:{...counts(),visits:c.installs}}],'visits')}
                <p class="muted">APK 요청은 서버가 파일 전송을 시작한 횟수입니다. 설치 완료 여부는 알 수 없습니다. 최초 실행은 통계를 지원하는 앱을 처음 연 횟수로, 기존 사용자의 업데이트도 포함합니다. 앱 실행은 새 프로세스가 시작될 때 셉니다.</p>
                <div class="split">
                    {@render breakdown('버전별 활성 기기',report.versions,'devices')}
                    {@render breakdown('언어별 활성 기기',report.languages,'devices')}
                </div>
            {:else if page==='campaigns'}
                <div class="panel stack">
                    <h2>광고별 실적</h2>
                    <div class="scroll"><table>
                        <thead><tr><th>광고</th><th>위치</th><th>노출</th><th>클릭</th><th>클릭률</th><th>평균 노출</th><th>광고 후 재생</th></tr></thead>
                        <tbody>
                            {#each report.ads as ad (ad.slot+ad.code)}
                                <tr><td>{ad.name}<small>{ad.code}</small></td><td>{ad.slot==='home'?'홈':'재생 전'}</td>
                                    <td>{num(ad.values.impressions)}</td><td>{num(ad.values.clicks)}</td>
                                    <td>{percent(ad.values.clicks,ad.values.impressions)}</td><td>{format(value(ad.values,'adAverage'),'adAverage')}</td>
                                    <td>{ad.slot==='play'?percent(ad.values.followed,ad.values.impressions):'—'}</td></tr>
                            {:else}<tr><td colspan="7">노출된 광고가 없습니다.</td></tr>{/each}
                        </tbody>
                    </table></div>
                    <p class="muted">광고 후 재생은 재생 전 광고를 본 뒤 영상이 실제로 시작된 비율입니다. 소재나 링크가 바뀌면 새 광고로 집계합니다.</p>
                </div>
            {:else if page==='incidents'}
                <div class="split">
                    <section class="panel stack content-start">
                        <h2>작품 서버 상태 변화</h2>
                        {#each report.incidents as change (change.at)}
                            <div class="title-bar"><span class="tag">{change.status==='online'?'정상 복구':change.status==='maintenance'?'점검 중':'연결 불안정'}</span>
                                <span>{date(change.at)}</span></div>
                        {:else}<p class="muted">조회한 기간에 감지된 상태 변화가 없습니다.</p>{/each}
                        <p class="muted">앱이나 관리자가 서버를 확인한 시각 기준입니다.</p>
                    </section>
                    {@render breakdown('앱 오류 · 버전별 보고 횟수',report.errors.map(e=>({name:e.name+' · '+e.version,values:e.values})),'errors')}
                </div>
            {/if}
            {#if page==='dashboard' || page==='viewing' || page==='incidents'}
                    {@const list=page==='dashboard'?all.filter(p=>p.values.starts).slice(0,5):page==='incidents'?all.filter(p=>p.values.failures).sort((a,b)=>b.values.failures-a.values.failures):sorted}
                <section class="panel stack">
                    <div class="title-bar">
                        <h2>{page==='dashboard'?'인기 영상 TOP 5':page==='incidents'?'재생 실패 작품':'작품별 시청'}</h2>
                        {#if page==='dashboard'}
                            <Button size="sm" variant="ghost" onclick={()=>navigate('viewing')}>전체 보기 <ArrowRight/></Button>
                        {:else if page==='viewing'}
                            <div class="actions">
                                <select class="w-auto" aria-label="분류" bind:value={category} onchange={()=>limit=20}>
                                    <option value="">전체 분류</option>{#each categories as name (name)}<option value={name}>{name}</option>{/each}
                                </select>
                                <select class="w-auto" aria-label="정렬 기준" bind:value={sort} onchange={()=>limit=20}>
                                    <option value="valid">유효 시청 순</option><option value="starts">재생 순</option><option value="rise">시청 증가 순</option>
                                    <option value="completion">완주율 순</option><option value="failures">실패 순</option>
                                    {#if report.end===today}<option value="recent">최근 24시간</option><option value="week">최근 7일</option>{/if}
                                </select>
                            </div>
                        {/if}
                    </div>
                    <div class="scroll"><table>
                        <thead><tr><th>작품 · 회차 보기</th>
                            {#if page==='viewing' && ['recent','week','rise'].includes(sort)}<th>{sort==='rise'?'증감':'최근 유효 시청'}</th>{/if}
                            <th>재생</th><th>유효 시청</th><th>평균 시청</th><th>완주율</th><th>실패</th></tr></thead>
                        <tbody>
                            {#each list.slice(0,limit) as p,i (p.name)}
                                <tr><td><button class="flex items-center gap-3 text-left font-semibold hover:text-primary" onclick={()=>selected=p}>
                                    <span class="w-5 text-center text-muted-foreground">{i+1}</span>
                                    <span class="h-12 w-8 shrink-0 overflow-hidden rounded"><Poster path={p.work.imagePath}/></span>
                                    <span>{p.work.title}<small>{p.work.category || ''}</small></span></button></td>
                                    {#if page==='viewing' && ['recent','week','rise'].includes(sort)}<td>{num(score(p))}</td>{/if}
                                    <td>{num(p.values.starts)}</td><td><strong>{num(p.values.valid)}</strong></td>
                                    <td>{format(value(p.values,'average'),'average')}</td><td>{percent(p.values.complete,p.values.measured)}</td><td>{num(p.values.failures)}</td></tr>
                            {:else}<tr><td colspan="7">표시할 작품이 없습니다.</td></tr>{/each}
                        </tbody>
                    </table></div>
                    {#if list.length>limit}<Button variant="outline" onclick={()=>limit+=20}>20편 더 보기</Button>{/if}
                    {#if page==='viewing'}<p class="muted">완주율은 길이가 확인된 재생 중 서로 다른 구간을 90% 이상 본 비율입니다. 제목을 확인할 수 없는 작품은 경로로 표시됩니다.</p>{/if}
                </section>
            {/if}
            <p class="muted">개인별 기록 없이 합계만 표시합니다. 브라우저 저장소 삭제, 앱 재설치, 통신 상태에 따라 실제 이용 규모와 차이가 날 수 있습니다.</p>
        </div>
        {#if selected}
            {@const item=selected}
            <Dialog.Root open onOpenChange={v=>{if(!v) selected=undefined;}}>
                <Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
                    <Dialog.Header><Dialog.Title>{item.work.title}</Dialog.Title>
                        <Dialog.Description>{report.start} – {report.end} · 상세 조회 {num(item.values.details)}회 · 재생 요청 {num(item.values.requests)}회</Dialog.Description>
                    </Dialog.Header>
                    <Trend title="작품별 추이" lines={report.days.map(d=>item.days.find(day=>day.name===d.name) ?? {name:d.name,values:counts()})} options={['starts','valid','watchMs','failures']}/>
                    <div class="scroll"><table>
                        <thead><tr><th>회차</th><th>재생 요청</th><th>재생</th><th>유효 시청</th><th>평균 시청</th><th>실패율</th></tr></thead>
                        <tbody>
                            {#each [...item.episodes].sort((a,b)=>Number(b.name)-Number(a.name)) as row (row.name)}
                                <tr><td>{row.name==='0'?'단편·미상':row.name+'회'}</td><td>{num(row.values.requests)}</td><td>{num(row.values.starts)}</td>
                                    <td>{num(row.values.valid)}</td><td>{format(value(row.values,'average'),'average')}</td><td>{percent(row.values.failures,row.values.requests)}</td></tr>
                            {:else}<tr><td colspan="6">회차별 재생 기록이 없습니다.</td></tr>{/each}
                        </tbody>
                    </table></div>
                    <Dialog.Footer><Button onclick={()=>{feature(item.work);selected=undefined;}}>대표 영상에 추가</Button></Dialog.Footer>
                </Dialog.Content>
            </Dialog.Root>
        {/if}
    {/if}
</div>

<style>
    .stats,table {font-variant-numeric:tabular-nums}
    .ranges { display:flex; gap:2px; flex-wrap:wrap; border-radius:10px; padding:4px; background:#f1f1f8 }
    .ranges button { font-size:13px; border-radius:7px; padding:7px 14px; color:#55586b }
    .ranges button[aria-pressed=true] { background:white; color:var(--primary); font-weight:700; box-shadow:0 1px 3px #20113f20 }
    .actions input { width:9.5rem; padding:6px }
    .tiles,.split { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; min-width:0 }
    .split {grid-template-columns:repeat(2,minmax(0,1fr))}
    .tile {padding:18px 20px}
    .tile .title-bar {font-size:13px;font-weight:600;color:#51556b}
    .tile .icon { display:grid;place-items:center;width:30px;height:30px;border-radius:9px;background:#eeeaff;color:#6840db }
    .tile:nth-child(4n+2) .icon {color:#077d77;background:#e0f7f3}
    .tile:nth-child(4n+3) .icon {color:#b04773;background:#fff0f5}
    .tile:nth-child(4n) .icon {color:#3262bb;background:#e9f1ff}
    .tile>strong { display:block;font-size:clamp(21px,2vw,29px);letter-spacing:-.04em;margin:4px 0 }
    .tile .muted {font-size:12px}
    .up { color:#087367 }.down { color:#bc4048 }
    .scroll {min-width:0;overflow:auto}
    table {width:100%;font-size:13px;text-align:right;white-space:nowrap}
    td,th {padding:12px 14px;border-bottom:1px solid var(--border)}
    th {background:#f7f7fb;font-weight:600;color:#646982}
    td:first-child,th:first-child {text-align:left}
    small {display:block;font-size:11px;font-weight:400;color:#70748b}
    @media(max-width:1050px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.split{grid-template-columns:minmax(0,1fr)}}
    @media(max-width:600px){.tile{padding:13px}.tiles{gap:9px}.tile .icon{display:none}.ranges button{font-size:12px;padding:6px 8px}.tile .muted{font-size:11px}.tile .title-bar{font-size:12px}.ranges{width:100%;justify-content:space-between}}
</style>
