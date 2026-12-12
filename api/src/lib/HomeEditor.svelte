<script lang="ts">
    import { onMount } from 'svelte';
    import { sortable } from './sortable';
    import { Button } from '$lib/components/ui/button';
    import * as Dialog from '$lib/components/ui/dialog';
    import Search from '@lucide/svelte/icons/search';
    import Sparkles from '@lucide/svelte/icons/sparkles';
    import Replace from '@lucide/svelte/icons/replace';
    import Pencil from '@lucide/svelte/icons/pencil';
    import Plus from '@lucide/svelte/icons/plus';
    import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
    import Poster from './Poster.svelte';
    import CatalogPicker from './CatalogPicker.svelte';
    import WorkFields from './WorkFields.svelte';
    import BannerEditor from './BannerEditor.svelte';
    import { Switch } from '$lib/components/ui/switch';
    import Shelf from './Shelf.svelte';
    import PublishedHome from './PublishedHome.svelte';
    import { emptyDraft, type Home, type Work, type AssetOption } from './config';
    import { type CatalogPage } from './catalog';
    import { blankWork, catalog, enabled, featuredWorks, hero, maximum, move, titleFor, works, type Target } from './editor';

    let { home = $bindable(), images, published, origin }: { origin: string; home: Home; images: AssetOption[]; published?: Home } = $props();
    let source = $state.raw<CatalogPage>();
    let error = $state('');
    let loading = $state(false);
    let controller: AbortController | undefined;
    const auto = $derived(!enabled(home));
    const view = $derived(auto && source?.home ? source.home : home);
    const features = $derived(featuredWorks(view));
    const featured = $derived(hero(view));
    let showAd = $state(false);
    let dialog = $state<'picker' | 'work' | 'row' | 'reset' | 'delete' | 'live' | null>(null);
    let target = $state<Target>('recommendations');
    let index = $state<number | null>(null);
    let name = $state('');
    let problem = $state('');
    let newRow = $state('');
    const pickerHome = $derived(newRow ? { ...view, rows: [...view.rows, { title: newRow, items: [] }] } : view);
    const sections = $derived<Target[]>(['rankings', 'recommendations', ...view.rows.map((_,i) => i)]);

    async function fetchHome() {
        controller?.abort();
        controller = new AbortController();
        const signal = controller.signal;
        loading = true;
        error = '';
        try { source = await catalog('', '', 1, signal); }
        catch { if (!signal.aborted) error = '기본 목록을 불러오지 못했어요. 검색이나 직접 입력으로 편성할 수 있습니다.'; }
        finally { if (!signal.aborted) loading = false; }
    }
    onMount(() => {
        if (auto) void fetchHome();
        return () => controller?.abort();
    });

    export function retryHome() {
        if (auto && error && !loading && !dialog) void fetchHome();
    }
    export function feature(work: Work) {
        if (loading) return '기본 목록을 불러온 후 다시 시도해 주세요.';
        if (features.length >= 10) return '대표 영상을 10편까지 추가할 수 있습니다.';
        if (features.some(item => item.sourcePath === work.sourcePath)) return '이미 대표 영상에 포함된 작품입니다.';
        materialize();
        home.featuredItems!.push({ ...work });
        home.featured = home.featuredItems![0];
        if (work.title === work.sourcePath) edit('featured', home.featuredItems!.length-1);
        return '';
    }
    function materialize() {
        if (auto && source?.home) home = structuredClone(source.home);
        home.featuredItems ??= home.featured ? [home.featured] : [];
        home.featuredMode ??= 'fixed';
    }
    function pick(position: Target, replace: number | null = null) {
        target = position;
        index = replace;
        dialog = 'picker';
    }
    function edit(position: Target, i: number) {
        target = position;
        index = i;
        dialog = 'work';
    }
    function apply(items: Work[]) {
        materialize();
        if (newRow && target === home.rows.length) home.rows.push({ title: newRow, items: [] });
        newRow = '';
        const list = works(home, target);
        if (index !== null) list[index] = items[0];
        else list.push(...items);
        if (target === 'featured') {
            home.featured = list[0];
            if (index === null && list.length > 1 && list.length === items.length) home.featuredMode = 'shuffle';
        }
        dialog = null;
    }
    function cancelPick() {
        newRow = '';
        dialog = null;
    }
    function remove() {
        materialize();
        if (index !== null) {
            const list = works(home, target);
            list.splice(index, 1);
            if (target === 'featured') home.featured = list[0] ?? null;
            if (!list.length && typeof target === 'number') home.rows.splice(target, 1);
        }
        dialog = null;
        if (auto && !source) void fetchHome();
    }
    function rowName(position: Target) {
        target = position;
        name = typeof position === 'number' && position === view.rows.length ? '' : titleFor(view, position);
        problem = '';
        dialog = 'row';
    }
    function saveName(e: SubmitEvent) {
        e.preventDefault();
        const title = name.trim();
        if (!title || view.rows.some((r,i) => i !== target && r.title === title)) { problem = '중복되지 않는 이름을 입력해 주세요.'; return; }
        if (target === view.rows.length) {
            newRow = title;
            pick(target);
            return;
        }
        materialize();
        if (target === 'recommendations') home.recommendationsTitle = title;
        else if (typeof target === 'number') {
            home.rows[target].title = title;
        }
        dialog = null;
    }
    function confirmChange() {
        if (dialog === 'reset') {
            home = emptyDraft().home;
            void fetchHome();
        } else if (typeof target === 'number') {
            materialize();
            home.rows.splice(target, 1);
            if (auto && !source) void fetchHome();
        }
        dialog = null;
    }
    function changeAd(on: boolean) {
        materialize();
        if (on) {
            home.featuredAd ??= { active: true, imagePath: '', caption: '', linkUrl: '', translations: {} };
            home.featuredAd.active = true;
        } else if (home.featuredAd) {
            if (home.featuredAd.linkUrl.startsWith('https://') && URL.canParse(home.featuredAd.linkUrl) && (home.featuredAd.imagePath || home.featuredAd.caption.trim())) home.featuredAd.active = false;
            else delete home.featuredAd;
        }
        showAd = on;
    }
    const sortRows = sortable(moveRow);
    function moveRow(i: number, by: number) { materialize(); move(home.rows, i, by); }
</script>

<section id="home" class="grid min-w-0 gap-7">
    <div class="title-bar">
        <div>
            <div class="actions"><h1>홈 편성</h1><span class="tag">{auto ? '자동 편성' : '직접 편성'}</span></div>
            <p class="muted mt-1">{auto ? '작품을 편집하면 현재 목록을 초안에 복사합니다. 게시하면 자동 갱신이 멈춥니다.' : '포스터를 눌러 작품을 바꾸거나 정보를 수정하세요.'}</p>
        </div>
        <div class="actions">
            <Button variant="ghost" onclick={() => dialog = 'live'}>게시 중인 홈</Button>
            {#if auto}
                <Button variant="outline" disabled={!source?.home || loading} onclick={materialize}>현재 목록 가져오기</Button>
            {:else}
                <Button variant="outline" onclick={() => dialog = 'reset'}><RotateCcw />자동 편성으로</Button>
            {/if}
            <Button onclick={() => pick('recommendations')} disabled={loading}><Search />작품 찾기</Button>
        </div>
    </div>
    {#if loading}
        <div class="grid h-52 place-items-center rounded-2xl bg-muted" role="status">기본 목록을 불러오는 중…</div>
    {:else}
        {#if error && auto}<div class="warning title-bar" role="alert">{error}<Button variant="outline" onclick={fetchHome}>다시 시도</Button></div>{/if}
        <section class="feature" aria-label="대표 영상">
            {#if featured?.imagePath}
                <div class="backdrop"><Poster path={featured.imagePath} eager /></div>
            {/if}
            <div class="relative z-1 min-w-0">
                <div class="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-[#e2dafe]"><Sparkles size={16} />대표 영상{view.featured ? '' : ' · 자동 선택'}</div>
                <h2 class="line-clamp-2 text-[clamp(22px,3vw,34px)] leading-tight">{featured?.title ?? '대표 영상을 선택하세요'}</h2>
                <p class="mt-2 text-[13px] text-white/80">{[featured?.category,featured?.year].filter(Boolean).join(' · ')}</p>
                {#if featured?.description}<p class="mt-2 line-clamp-2 max-w-md text-xs text-white/80">{featured.description}</p>{/if}
                <div class="actions mt-5">
                    <Button size="sm" class="bg-white text-[#272334] hover:bg-white/90" disabled={features.length >= 10} onclick={() => pick('featured')}><Replace />{features.length ? '대표 영상 추가' : '대표 영상 선택'}</Button>
                    {#if view.featured}<Button size="sm" class="bg-white/15 text-white hover:bg-white/25" onclick={() => edit('featured',0)}><Pencil />편집</Button>{/if}
                </div>
            </div>
            {#if featured}
                <button class="key-art" aria-label="대표 영상 변경" onclick={() => view.featured ? edit('featured',0) : pick('featured')}>
                    <Poster path={featured.imagePath} eager />
                </button>
            {/if}
        </section>
        <div class="panel stack">
            <div class="title-bar">
                <div>
                    <h2>대표 화면 설정</h2>
                    <p class="muted">최대 10편까지 선택할 수 있어요. 순환할 때는 7초마다 바뀝니다.</p>
                </div>
                <label class="flex items-center gap-3 whitespace-nowrap">노출 방식
                    <select class="w-auto" value={view.featuredMode ?? 'fixed'} disabled={features.length < 2}
                        onchange={(e) => { materialize(); home.featuredMode = e.currentTarget.value as Home['featuredMode']; }}>
                        <option value="fixed">첫 편 고정</option>
                        <option value="ordered">순서대로</option>
                        <option value="shuffle">무작위</option>
                    </select>
                </label>
            </div>
            {#if features.length}
                <Shelf title="대표 영상" items={features} max={10} add={() => pick('featured')}
                    edit={(i) => edit('featured',i)} replace={(i) => pick('featured',i)}
                    shift={(i,by) => { materialize(); move(works(home,'featured'),i,by); home.featured = works(home,'featured')[0]; }} />
            {/if}
            <div class="title-bar border-t pt-4">
                <div><h3>홈 광고</h3>
                    <p class="muted">첫 번째 대표 영상 다음에 광고 한 장을 표시합니다. 누르면 지정한 주소가 열립니다.</p></div>
                <div class="actions">
                    {#if home.featuredAd?.active}<Button size="sm" variant="outline" onclick={() => showAd = !showAd}>{showAd ? '접기' : '광고 편집'}</Button>{/if}
                    <Switch aria-label="홈 광고 사용" checked={!!home.featuredAd?.active} disabled={!featured} onCheckedChange={changeAd} />
                </div>
            </div>
            {#if home.featuredAd?.active && showAd}
                <p class="notice">공통 이미지 또는 문구와 HTTPS 이동 주소를 입력하세요. 재생 전 광고와 별도로 표시됩니다.</p>
                <BannerEditor bind:banner={home.featuredAd} {images} />
            {/if}
        </div>
        <div class="title-bar">
            <div><h2>인기 순위 기준</h2>
                <p class="muted">자동 순위는 게시한 홈의 작품을 30초 이상 시청한 횟수로 정합니다. 빈자리는 직접 정한 순서로 채웁니다.</p>
            </div>
            <label class="flex items-center gap-3 whitespace-nowrap">집계 기간
                <select class="w-auto" disabled={!enabled(view)} value={view.rankingPeriod ?? 'manual'}
                    onchange={(e) => { materialize(); home.rankingPeriod = e.currentTarget.value as Home['rankingPeriod']; }}>
                    <option value="manual">직접 정렬</option>
                    <option value="day">최근 24시간</option>
                    <option value="week">최근 7일</option>
                </select>
            </label>
        </div>
        {#each sections as pos (pos)}
            {@const row = typeof pos === 'number' ? pos : -1}
            <Shelf rowDrag={row >= 0 && view.rows.length > 1 ? sortRows(row) : undefined} title={titleFor(view,pos)} items={works(view,pos)} max={maximum(pos)} ranked={pos==='rankings'}
                add={() => pick(pos)} edit={(i) => edit(pos,i)} replace={(i) => pick(pos,i)}
                shift={(i,by) => { materialize(); move(works(home,pos),i,by); }}
                rename={pos === 'rankings' ? undefined : () => rowName(pos)}
                up={row > 0 ? () => moveRow(row,-1) : undefined}
                down={row >= 0 && row < view.rows.length-1 ? () => moveRow(row,1) : undefined}
                remove={row < 0 ? undefined : () => { target = pos; dialog = 'delete'; }} />
        {/each}
        <Button variant="outline" class="h-12 border-dashed" disabled={view.rows.length >= 12} onclick={() => rowName(view.rows.length)}>
            <Plus /> 섹션 추가 ({view.rows.length}/12)
        </Button>
        <p class="muted">이어보기와 북마크는 각 기기의 기록에 따라 대표 영상 아래에 표시됩니다.</p>
    {/if}
</section>
{#if dialog === 'live'}
    <PublishedHome {published} fallback={source?.home} close={() => dialog = null} />
{:else if dialog === 'picker'}
    <CatalogPicker home={pickerHome} bind:target replacing={index} {apply} initial={source}
        close={cancelPick} manual={() => dialog = 'work'} />
{:else if dialog === 'work'}
    <WorkFields {origin} original={index === null ? blankWork() : works(view,target)[index]} {images}
        close={cancelPick} replace={() => dialog = 'picker'} remove={index === null ? undefined : remove}
        duplicate={(path) => works(pickerHome,target).some((w,i) => w.sourcePath === path && i !== index)}
        apply={(item) => apply([item])} />
{:else if dialog}
    <Dialog.Root open onOpenChange={(v) => { if (!v) dialog = null; }}>
        <Dialog.Content>
            {#if dialog === 'row'}
                <Dialog.Title>섹션 이름</Dialog.Title>
                <Dialog.Description>앱에서 작품 목록 위에 표시할 이름을 입력하세요.</Dialog.Description>
                <form class="stack" onsubmit={saveName}>
                    <input aria-label="섹션 이름" required maxlength="60" bind:value={name} />
                    {#if problem}<p class="warning" role="alert">{problem}</p>{/if}
                    <Button type="submit">적용</Button>
                </form>
            {:else}
                <Dialog.Title>{dialog === 'reset' ? '자동 편성으로 전환할까요?' : '이 섹션을 삭제할까요?'}</Dialog.Title>
                <Dialog.Description>{dialog === 'reset' ? '홈 초안 전체를 비웁니다. 게시 후 앱에서 최신 목록을 자동으로 불러옵니다.' : '선택한 섹션과 그 안의 작품이 홈 초안에서 제외됩니다.'}</Dialog.Description>
                <Dialog.Footer>
                    <Button variant="outline" onclick={() => dialog = null}>취소</Button>
                    <Button onclick={confirmChange}>확인</Button>
                </Dialog.Footer>
            {/if}
        </Dialog.Content>
    </Dialog.Root>
{/if}
<style>
    .feature { position:relative; isolation:isolate; display:flex; align-items:center; justify-content:space-between; gap:16px; padding: 22px clamp(20px,3vw,44px); background:#241d37; color:white; overflow:hidden; border-radius:18px; min-height:200px; }
    .backdrop { position:absolute; inset:-20%; filter:blur(22px); opacity:.87; z-index:-2; }
    .feature::before { content:''; position:absolute; inset:0; z-index:-1; background:linear-gradient(100deg,#151126f5,#201c37be 42%,#2b24533a 100%); }
    .key-art { width:clamp(96px,10vw,136px); margin-right:8%; flex:none; aspect-ratio:2/3; overflow:hidden; border-radius:10px; box-shadow:0 8px 28px #0005; }
    @media(max-width:640px){ .feature { padding:18px 14px; gap:8px; min-height:180px; } .key-art { width:28%; margin:0; } }
</style>
