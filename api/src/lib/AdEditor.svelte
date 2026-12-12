<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    import { Switch } from '$lib/components/ui/switch';
    import Plus from '@lucide/svelte/icons/plus';
    import ArrowUp from '@lucide/svelte/icons/arrow-up';
    import ArrowDown from '@lucide/svelte/icons/arrow-down';
    import Trash from '@lucide/svelte/icons/trash-2';
    import Shuffle from '@lucide/svelte/icons/shuffle';
    import ListStart from '@lucide/svelte/icons/list-start';
    import BannerEditor from './BannerEditor.svelte';
    import { sortable } from './sortable';
    import GripVertical from '@lucide/svelte/icons/grip-vertical';
    import { move } from './editor';
    import type { Ad, AssetOption, Banner } from './config';

    let { ad = $bindable(), images, openMedia }: { ad: Ad; images: AssetOption[]; openMedia: () => void } = $props();
    const pool = $derived(ad.banners ?? []);
    const drag = sortable((from, by) => move(pool, from, by));
    const active = $derived(pool.filter(banner => banner.active));
    const off = $derived(ad.mode === 'off');
    let editing = $state<Banner>();
    const selected = $derived(editing && pool.includes(editing) ? editing : pool[0]);
    let mode = $state<Ad['mode']>('always');

    function toggle(checked: boolean) {
        if (!checked) mode = ad.mode;
        ad.mode = checked ? mode : 'off';
    }
    function add() {
        pool.push({ active: true, imagePath: '', caption: '', linkUrl: '', translations: {} });
        editing = pool[pool.length-1];
    }
    function remove(i: number) {
        if (!confirm('이 광고를 초안에서 삭제할까요?')) return;
        pool.splice(i,1);
        editing = pool[Math.max(0,i-1)];
    }
</script>

<section id="ad" class="stack">
    <div class="title-bar mb-2">
        <div><h1>재생 광고</h1><p class="muted mt-1">영상 재생 전에 표시할 Boda 배너를 관리합니다.</p></div>
        <Button variant="outline" onclick={openMedia}>이미지 보관함</Button>
    </div>
    <div class="panel stack">
        <div class="title-bar">
            <div><h2>재생 전 광고</h2>
                <p class="muted mt-1">{off ? 'Boda 배너를 표시하지 않습니다. 원본 플레이어 광고에는 영향을 주지 않습니다.' : active.length ? '활성 광고 ' + active.length + '개 중 한 개를 표시합니다.' : '활성 광고가 없어 기본 배너를 표시합니다.'}</p>
            </div>
            <div class="actions"><strong>{off ? '사용 안 함' : '사용 중'}</strong><Switch aria-label="재생 전 광고 사용" checked={!off} onCheckedChange={toggle} /></div>
        </div>
        {#if !off}
            {#if ad.mode === 'cover_provider'}
                <label>표시 시점<select bind:value={ad.mode}><option value="cover_provider">원본 광고가 나올 때만 (기존 설정)</option><option value="always">매 영상 재생 전</option></select></label>
            {/if}
            <div class="grid gap-3 border-t pt-4 sm:grid-cols-2">
                {#each ['random','first'] as choice (choice)}
                    <button class="flex items-center gap-3 rounded-xl border p-4 text-left aria-pressed:border-primary aria-pressed:bg-accent/60 aria-pressed:text-primary"
                        aria-pressed={ad.selection === choice} onclick={() => ad.selection = choice === 'random' ? 'random' : 'first'}>
                        {#if choice === 'random'}<Shuffle size={20} />{:else}<ListStart size={20} />{/if}
                        <span><strong>{choice === 'random' ? '무작위 재생' : '첫 광고 고정'}</strong>
                            <span class="muted block">{choice === 'random' ? '재생할 때마다 활성 광고 중에서 선택' : '목록에서 가장 위에 있는 활성 광고만 표시'}</span>
                        </span>
                    </button>
                {/each}
            </div>
        {/if}
    </div>

    <div class="panel stack">
        <div class="title-bar">
            <h2>광고 목록 <span class="muted">{pool.length} / 12</span></h2>
            <Button size="sm" disabled={pool.length >= 12} onclick={add}><Plus />광고 추가</Button>
        </div>
        {#if !pool.length}
            <p class="muted">광고를 추가해 이미지, 문구, 이동할 링크를 설정하세요. 언어마다 다르게 표시할 수 있습니다.</p>
        {:else}
            {#each pool as banner, i (banner)}
                <div role="group" {...drag(i)} class={['title-bar rounded-lg border p-2', { 'border-primary': banner === selected }]}>
                    <GripVertical size={16} aria-hidden="true" class="text-muted-foreground" />
                    <button class="flex min-w-0 flex-1 items-center gap-3 text-left" aria-pressed={selected === banner} onclick={() => editing = banner}>
                        <img draggable="false" class="h-11 w-19 shrink-0 rounded-md bg-muted object-contain" alt="" src={banner.imagePath || '/boda-banner.webp'} />
                        <span class="min-w-0"><strong class="block truncate">{banner.caption || '광고 ' + (i+1)}</strong>
                            <span class="muted">{!banner.active || off ? '노출 안 함' : ad.selection === 'first' ? (active[0] === banner ? '고정 노출' : '대기 중') : '무작위 노출'}</span>
                        </span>
                    </button>
                    <div class="actions ml-auto">
                        <Switch aria-label={(i+1) + '번 광고 활성화'} bind:checked={banner.active} />
                        <Button size="icon-sm" variant="ghost" disabled={!i} onclick={() => move(pool,i,-1)} aria-label="광고 위로"><ArrowUp /></Button>
                        <Button size="icon-sm" variant="ghost" disabled={i===pool.length-1} onclick={() => move(pool,i,1)} aria-label="광고 아래로"><ArrowDown /></Button>
                        <Button size="icon-sm" variant="ghost" onclick={() => remove(i)} aria-label="광고 삭제"><Trash /></Button>
                    </div>
                </div>
            {/each}
            {#if selected}
                <h3>{pool.indexOf(selected)+1}번 광고 편집</h3>
                {#key selected}<BannerEditor bind:banner={pool[pool.indexOf(selected)]} {images} />{/key}
            {/if}
        {/if}
    </div>
    <div class="panel grid items-center gap-5 sm:grid-cols-[1fr_36%]">
        <div class="stack">
            <h2>기본 배너</h2>
            <label>기본 배너 이미지
                <select bind:value={ad.imagePath}>
                    <option value="">Boda 기본 배너</option>
                    {#if ad.imagePath && !images.some((img) => img.path === ad.imagePath)}<option value={ad.imagePath}>현재 이미지</option>{/if}
                    {#each images as image (image.path)}<option value={image.path}>{image.name}</option>{/each}
                </select>
            </label>
            <p class="muted">광고를 켰지만 활성 광고가 없을 때 표시합니다. 이미지 로드에 실패하면 앱에 내장된 Boda 배너가 표시됩니다.</p>
        </div>
        <img src={ad.imagePath || '/boda-banner.webp'} class="max-h-40 w-full rounded-xl bg-[#231127] object-contain" alt="기본 배너 미리보기" />
    </div>
</section>
