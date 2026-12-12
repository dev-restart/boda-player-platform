<script lang="ts">
    import GripVertical from '@lucide/svelte/icons/grip-vertical';
    import { sortable } from './sortable';
    import { Button } from '$lib/components/ui/button';
    import * as Dialog from '$lib/components/ui/dialog';
    import ListOrdered from '@lucide/svelte/icons/list-ordered';
    import ArrowUp from '@lucide/svelte/icons/arrow-up';
    import ArrowDown from '@lucide/svelte/icons/arrow-down';
    import ChevronLeft from '@lucide/svelte/icons/chevron-left';
    import ChevronRight from '@lucide/svelte/icons/chevron-right';
    import Pencil from '@lucide/svelte/icons/pencil';
    import Plus from '@lucide/svelte/icons/plus';
    import Trash from '@lucide/svelte/icons/trash-2';
    import Poster from './Poster.svelte';
    import type { Work } from './config';

    let { title, items, max, rowDrag, ranked = false, add, edit, replace, shift, rename, remove, up, down }: {
        rowDrag?: ReturnType<ReturnType<typeof sortable>>;
        title: string; items: Work[]; max: number; ranked?: boolean;
        add: () => void; edit: (i: number) => void; replace: (i: number) => void; shift: (i: number, by: number) => void;
        rename?: () => void; remove?: () => void; up?: () => void; down?: () => void
    } = $props();
    let track = $state<HTMLDivElement>();
    const drag = sortable((from, by) => shift(from, by));
    let arranging = $state(false);
    function scroll(by: number) {
        track?.scrollBy({ left: by * track.clientWidth * .83, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
</script>

<section aria-label={title} class="min-w-0" {...rowDrag}>
    <div class="title-bar mb-3">
        <div class="actions">
            {#if rowDrag}
                <span title="드래그해서 섹션 순서 변경" class="cursor-grab text-muted-foreground"><GripVertical size={18} /></span>
            {/if}
            <h2>{title}</h2><span class="muted tabular-nums">{items.length} / {max}</span>
            {#if rename}<Button variant="ghost" size="icon-sm" aria-label={title + ' 이름 변경'} onclick={rename}><Pencil /></Button>{/if}
        </div>
        <div class="actions">
            {#if remove}
                <Button variant="ghost" size="icon-sm" aria-label={title + ' 위로'} onclick={up} disabled={!up}><ArrowUp /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={title + ' 아래로'} onclick={down} disabled={!down}><ArrowDown /></Button>
                <Button variant="ghost" size="icon-sm" aria-label={title + ' 삭제'} onclick={remove}><Trash /></Button>
            {/if}
            {#if items.length > 2}
                <div class="hidden gap-1 sm:flex">
                    <Button size="icon-sm" variant="outline" aria-label={title + ' 이전 작품'} onclick={() => scroll(-1)}><ChevronLeft /></Button>
                    <Button size="icon-sm" variant="outline" aria-label={title + ' 다음 작품'} onclick={() => scroll(1)}><ChevronRight /></Button>
                </div>
            {/if}
            {#if items.length}
                <Button size="sm" variant="outline" aria-label={title + ' 목록 편집'} onclick={() => arranging = true}><ListOrdered />목록 편집</Button>
                {#if items.length < max}<Button size="sm" variant="outline" aria-label={title + ' 작품 추가'} onclick={add}><Plus />작품 추가</Button>{/if}
            {/if}
        </div>
    </div>
    {#if !items.length}
        <button class="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-sidebar py-6 text-sm text-muted-foreground hover:border-primary hover:text-primary" onclick={add}>
            <Plus size={17} /> {title}에 작품 추가
        </button>
    {:else}
        <div class="track" role="list" bind:this={track}>
            {#each items as work, i (work)}
                <div class="group/poster relative min-w-0" role="listitem" {...drag(i)}>
                    <button class="block w-full text-left" title={work.title} aria-label={work.title + ' 편집'} onclick={() => edit(i)}>
                        <span class="cover relative block aspect-[2/3] overflow-hidden rounded-[10px] bg-muted">
                            <Poster path={work.imagePath} />
                            {#if ranked}<span class="rank">{i+1}</span>{/if}
                        </span>
                        <strong class="mt-2 block truncate font-semibold">{work.title}</strong>
                        <span class="muted block truncate">{[work.category,work.year].filter(Boolean).join(' · ')}</span>
                    </button>
                    {#if items.length > 1}
                        <div class="sort absolute right-1 bottom-[3.75rem] flex gap-1">
                            <Button size="icon-sm" class="rounded-full bg-black/75 text-white hover:bg-primary" disabled={!i} aria-label={work.title + ' 앞으로'} onclick={() => shift(i,-1)}><ChevronLeft /></Button>
                            <Button size="icon-sm" class="rounded-full bg-black/75 text-white hover:bg-primary" disabled={i === items.length-1} aria-label={work.title + ' 뒤로'} onclick={() => shift(i,1)}><ChevronRight /></Button>
                        </div>
                    {/if}
                </div>
            {/each}
        </div>
    {/if}
</section>

<Dialog.Root bind:open={arranging}>
    <Dialog.Content class="flex max-h-[90dvh] flex-col gap-4 p-4 sm:max-w-xl sm:p-6">
        <Dialog.Header class="pr-6 text-left">
            <Dialog.Title>{title} 목록 편집</Dialog.Title>
            <Dialog.Description>드래그하거나 화살표로 순서를 바꾸세요. 제목을 누르면 수정하거나 제외할 수 있습니다.</Dialog.Description>
        </Dialog.Header>
        <div class="min-h-0 divide-y overflow-y-auto px-1" role="list">
            {#each items as work, i (work)}
                <div class="flex items-center gap-1 rounded-md py-2 sm:gap-2" role="listitem" {...drag(i)}>
                    <GripVertical size={17} class="shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span class="w-5 text-center font-bold tabular-nums">{i+1}</span>
                    <button class="flex min-w-0 flex-1 items-center gap-2 text-left" onclick={() => { arranging = false; edit(i); }}>
                        <span class="block h-12 w-8 shrink-0 overflow-hidden rounded"><Poster path={work.imagePath} /></span>
                        <span class="line-clamp-2 text-xs font-semibold sm:text-sm">{work.title}</span>
                    </button>
                    <Button variant="ghost" size="icon-sm" aria-label={work.title + ' 위로'} disabled={!i} onclick={() => shift(i,-1)}><ArrowUp /></Button>
                    <Button variant="ghost" size="icon-sm" aria-label={work.title + ' 아래로'} disabled={i === items.length-1} onclick={() => shift(i,1)}><ArrowDown /></Button>
                    <Button variant="outline" size="sm" aria-label={work.title + ' 교체'} onclick={() => { arranging = false; replace(i); }}>교체</Button>
                </div>
            {/each}
        </div>
        <Dialog.Footer>
            {#if items.length < max}<Button variant="outline" onclick={() => { arranging = false; add(); }}><Plus />작품 추가</Button>{/if}
            <Button onclick={() => arranging = false}>완료</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>

<style>
    .track { container-type: inline-size; display: grid; grid-auto-flow: column; grid-auto-columns: clamp(108px, 13.3%, 170px); gap: 14px; overflow-x: auto; overscroll-behavior-inline: contain; scrollbar-width: thin; scrollbar-color: #deddea transparent; padding: 4px 3px 7px; margin: -4px -3px 0; }
    .rank { position:absolute; top:0; left:0; display:grid; place-items:center; width:32px; height:34px; border-bottom-right-radius:10px; color:white; background:#201d32ec; font-size:18px; font-weight:800; }
    .cover { box-shadow: 0 1px 4px #22203a14; }
    button:hover .cover { outline: 2px solid var(--primary); }
    @media (hover:hover) {
        .sort { opacity: 0; }
        .track>div:hover .sort, .track>div:focus-within .sort { opacity:1; }
    }
    @media(max-width:640px) { .track { gap: 10px; grid-auto-columns: min(34%,135px); } }
</style>
