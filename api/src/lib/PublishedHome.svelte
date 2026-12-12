<script lang="ts">
    import { onMount } from 'svelte';
    import * as Dialog from '$lib/components/ui/dialog';
    import { Button } from '$lib/components/ui/button';
    import { catalog, hero } from './editor';
    import type { Home, Work } from './config';
    import Poster from './Poster.svelte';

    let { published, fallback, close }: { published?: Home; fallback?: Home; close: () => void } = $props();
    let loaded = $state.raw<Home>();
    let failed = $state(false);
    const home = $derived(published ?? fallback ?? loaded);
    const featured = $derived(home && hero(home));
    onMount(() => {
        if (home) return;
        const controller = new AbortController();
        catalog('', '', 1, controller.signal).then(page => loaded = page.home).catch(() => failed = true);
        return () => controller.abort();
    });
</script>

{#snippet strip(title: string, items: Work[])}
    {#if items.length}
        <section class="mb-5">
            <h3 class="mb-2">{title}</h3>
            <div class="flex gap-3 overflow-x-auto pb-2">
                {#each items as work (work)}
                    <div class="w-24 flex-none">
                        <div class="aspect-[2/3] overflow-hidden rounded-lg"><Poster path={work.imagePath} /></div>
                        <p class="mt-1 text-xs">{work.title}</p>
                    </div>
                {/each}
            </div>
        </section>
    {/if}
{/snippet}

<Dialog.Root open onOpenChange={(open) => { if (!open) close(); }}>
    <Dialog.Content class="flex max-h-[90dvh] flex-col gap-4 sm:max-w-3xl">
        <Dialog.Header class="pr-6 text-left">
            <Dialog.Title>게시 중인 홈</Dialog.Title>
            <Dialog.Description>{published ? '마지막으로 게시한 편성입니다.' : '자동 편성 중입니다. 작품 목록은 앱에서 불러오는 시점에 따라 달라질 수 있습니다.'} 이어보기와 북마크는 기기마다 다릅니다.</Dialog.Description>
        </Dialog.Header>
        <div class="min-h-0 overflow-y-auto">
            {#if home}
                {#if featured}
                    <div class="mb-5 flex items-center gap-4 rounded-xl bg-[#211d35] p-4 text-white">
                        <div class="h-24 w-16 shrink-0 overflow-hidden rounded-md"><Poster path={featured.imagePath} /></div>
                        <div><p class="text-xs text-white/70">대표 영상</p><h2>{featured.title}</h2></div>
                    </div>
                {/if}
                {#if home.featuredItems && home.featuredItems.length > 1}
                    {@render strip('대표 영상 · ' + (home.featuredMode === 'shuffle' ? '무작위' : home.featuredMode === 'ordered' ? '순서대로' : '첫 편 고정'),home.featuredItems)}
                {/if}
                {#if home.featuredAd?.active}
                    <a href={home.featuredAd.linkUrl} target="_blank" rel="noreferrer" class="panel mb-4 flex items-center gap-2">
                        <img class="h-14 w-24 rounded-lg object-contain" src={home.featuredAd.imagePath || '/boda-banner.webp'} alt="" />
                        <span>홈 광고 · {home.featuredAd.caption || '광고 보기'} ↗</span>
                    </a>
                {/if}
                {@render strip('인기 순위', home.rankings ?? [])}
                {@render strip(home.recommendationsTitle, home.recommendations)}
                {#each home.rows as row (row.title)}{@render strip(row.title,row.items)}{/each}
            {:else}
                <p class="muted" role="status">{failed ? '기본 목록을 불러오지 못했어요.' : '기본 목록을 불러오는 중…'}</p>
            {/if}
        </div>
        <Button variant="outline" onclick={close}>편성으로 돌아가기</Button>
    </Dialog.Content>
</Dialog.Root>
