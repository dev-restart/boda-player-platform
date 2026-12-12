<script lang="ts">
    import { onMount } from 'svelte';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import * as Dialog from '$lib/components/ui/dialog';
    import Search from '@lucide/svelte/icons/search';
    import Check from '@lucide/svelte/icons/check';
    import ChevronLeft from '@lucide/svelte/icons/chevron-left';
    import ChevronRight from '@lucide/svelte/icons/chevron-right';
    import { boards, type CatalogPage } from './catalog';
    import { catalog, works, maximum, titleFor, type Target } from './editor';
    import type { Home, Work } from './config';
    import Poster from './Poster.svelte';

    let { home, target = $bindable(), replacing, apply, manual, close, initial }: {
        home: Home; target: Target; replacing: number | null; apply: (items: Work[]) => void;
        manual: () => void; close: () => void; initial?: CatalogPage
    } = $props();
    let input = $state('');
    let query = $state('');
    let board = $state('');
    let page = $state(1);
    let result = $state.raw<CatalogPage>();
    let chosen = $state<Work[]>([]);
    let pending = $state(false);
    let message = $state('');
    let controller: AbortController | undefined;
    let scroller: HTMLDivElement;
    const single = $derived(replacing !== null);
    const current = $derived(works(home, target));
    const limit = $derived(single ? 1 : maximum(target) - current.length);
    const targets = $derived<Target[]>(['featured', 'rankings', 'recommendations', ...home.rows.map((_, i) => i)]);
    const duplicate = (work: Work) => current.some((item, index) => index !== replacing && item.sourcePath === work.sourcePath);

    function choose(item: Work) {
        const found = chosen.findIndex((work) => work.sourcePath === item.sourcePath);
        if (found >= 0) chosen.splice(found, 1);
        else if (single) chosen = [item];
        else if (chosen.length < limit && !duplicate(item)) chosen.push(item);
    }

    async function load(search = '', category = '', next = 1) {
        controller?.abort();
        controller = new AbortController();
        const signal = controller.signal;
        pending = true;
        message = '';
        query = search;
        board = category;
        page = next;
        input = search;
        scroller?.scrollTo(0, 0);
        try {
            const data = !search && !category && initial ? initial : await catalog(search, category, next, signal);
            if (!signal.aborted) result = data;
        } catch (error) {
            if (!signal.aborted) message = error instanceof Error && !(error instanceof TypeError) ? error.message : '연결을 확인하고 다시 시도해 주세요.';
        } finally { if (!signal.aborted) pending = false; }
    }
    onMount(() => { void load(); return () => controller?.abort(); });
</script>

<Dialog.Root open onOpenChange={(open) => { if (!open) close(); }}>
    <Dialog.Content class="flex max-h-[92dvh] flex-col gap-3 p-4 sm:max-w-4xl sm:p-6">
        <Dialog.Header class="pr-6 text-left">
            <Dialog.Title>{replacing !== null ? '작품 교체' : '작품 찾기'}</Dialog.Title>
            <Dialog.Description>
                {#if replacing !== null}‘{current[replacing]?.title}’ 대신 표시할 작품을 고르세요.
                {:else}작품을 고른 순서대로 편성에 추가합니다.{/if}
            </Dialog.Description>
        </Dialog.Header>
        <form class="flex gap-2" onsubmit={(e) => { e.preventDefault(); void load(input.trim()); }}>
            <Input type="search" bind:value={input} placeholder="제목으로 검색" aria-label="작품 제목 검색" maxlength={100} />
            <Button type="submit"><Search />검색</Button>
        </form>
        <div class="flex shrink-0 gap-1 overflow-x-auto pb-1" aria-label="카테고리" role="group">
            {#each [['', '기본 목록'], ...Object.entries(boards)] as [value, name] (value)}
                <Button size="sm" variant={!query && board === value ? 'secondary' : 'ghost'} aria-pressed={!query && board === value}
                    class="aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-primary" onclick={() => load('', value)}>{name}</Button>
            {/each}
        </div>
        <div class="min-h-24 flex-1 overflow-y-auto px-1 py-2" bind:this={scroller} aria-busy={pending}>
            {#if pending}
                <p class="muted py-12 text-center" role="status">작품 목록을 불러오는 중…</p>
            {:else if message}
                <div class="warning title-bar" role="alert">{message}<Button variant="outline" onclick={() => load(query, board, page)}>다시 시도</Button></div>
            {:else if !result?.items.length}
                <p class="muted py-10 text-center">검색 결과가 없습니다. 제목을 짧게 입력해 보세요.</p>
            {:else}
                <div class="poster-grid">
                    {#each result.items as work (work.sourcePath)}
                        {@const added = duplicate(work)}
                        {@const selected = chosen.findIndex((item) => item.sourcePath === work.sourcePath)}
                        <button class="min-w-0 self-start text-left" disabled={added || (!single && selected < 0 && chosen.length >= limit)}
                            aria-pressed={selected >= 0} onclick={() => choose(work)} title={work.title}>
                            <span class={['relative block aspect-[2/3] overflow-hidden rounded-lg bg-muted', { 'ring-3 ring-primary': selected >= 0 }]}>
                                <Poster path={work.imagePath} />
                                {#if selected >= 0}<span class="absolute inset-0 grid place-items-center bg-primary/35 text-white"><span class="flex gap-1 rounded-full bg-primary p-2"><Check size={18} />{single ? '' : selected + 1}</span></span>
                                {:else if added}<span class="absolute inset-0 grid place-items-center bg-black/60 text-xs font-bold text-white">편성됨</span>{/if}
                            </span>
                            <strong class="mt-2 block truncate text-[13px]">{work.title}</strong>
                            <span class="muted block truncate">{[work.category,work.year].filter(Boolean).join(' · ')}</span>
                        </button>
                    {/each}
                </div>
            {/if}
        </div>
        {#if board && !message && (page > 1 || result?.more)}
            <div class="actions justify-center">
                <Button size="sm" variant="outline" disabled={pending || page === 1} onclick={() => load('', board, page-1)}><ChevronLeft />이전</Button>
                <span>{page} 페이지</span>
                <Button size="sm" variant="outline" disabled={pending || !result?.more} onclick={() => load('', board, page+1)}>다음<ChevronRight /></Button>
            </div>
        {/if}
        <div class="title-bar border-t pt-3">
            {#if replacing === null}
                <label class="flex min-w-0 items-center">추가 위치
                    <select class="max-w-48 flex-1" bind:value={target} onchange={() => chosen = []}>
                        {#each targets as option (option)}
                            <option value={option}>{titleFor(home,option)}</option>
                        {/each}
                    </select>
                </label>
            {/if}
            <div class="actions ml-auto">
                <Button variant="ghost" disabled={!limit} onclick={manual}>직접 입력</Button>
                <Button disabled={!chosen.length} onclick={() => apply($state.snapshot(chosen))}>
                    {single ? '선택한 작품 적용' : limit === 0 ? '추가 한도 도달' : '추가 ' + chosen.length + ' / ' + limit}
                </Button>
            </div>
        </div>
    </Dialog.Content>
</Dialog.Root>
