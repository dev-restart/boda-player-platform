<script lang="ts">
    import type { AssetOption, Work } from './config';
    import { sourcePath, posterUrl } from './catalog';
    import * as Dialog from '$lib/components/ui/dialog';
    import { Button } from '$lib/components/ui/button';
    import Poster from './Poster.svelte';
    let { origin, original, images, apply, close, duplicate, replace, remove }: {
        origin: string; original: Work; images: AssetOption[]; apply: (work: Work) => void; close: () => void;
        duplicate: (path: string) => boolean; replace: () => void; remove?: () => void
    } = $props();
    const copy = () => ({ ...original });
    let work = $state<Work>(copy());
    let message = $state('');
    function save(e: SubmitEvent) {
        e.preventDefault();
        const path = sourcePath(work.sourcePath.trim(), origin);
        if (!path || !work.title.trim()) { message = '작품 제목과 주소를 확인해 주세요.'; return; }
        if (duplicate(path)) { message = '이 영역에 이미 포함된 작품입니다.'; return; }
        apply({ ...work, title: work.title.trim(), sourcePath: path });
    }
</script>

<Dialog.Root open onOpenChange={(value) => { if (!value) close(); }}>
    <Dialog.Content class="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <Dialog.Header>
            <Dialog.Title>{original.title || '작품 직접 등록'}</Dialog.Title>
            <Dialog.Description>포스터와 표시 정보를 편집하거나 검색으로 작품을 교체하세요.</Dialog.Description>
        </Dialog.Header>
        <form class="stack" onsubmit={save}>
            <div class="grid grid-cols-[26%_1fr] items-center gap-4">
                <div class="aspect-[2/3] overflow-hidden rounded-lg"><Poster path={work.imagePath} /></div>
                <div class="stack">
                    <label>작품 제목<input bind:value={work.title} maxlength="150" required /></label>
                    <label>포스터
                        <select bind:value={work.imagePath}>
                            <option value="">포스터 없음</option>
                            {#if original.imagePath && !images.some((image) => image.path === original.imagePath)}
                                <option value={original.imagePath}>{posterUrl(original.imagePath) ? '원본 포스터' : '기존 포스터'}</option>
                            {/if}
                            {#each images as image (image.path)}<option value={image.path}>{image.name}</option>{/each}
                        </select>
                    </label>
                    <Button variant="outline" onclick={replace}>작품 다시 선택</Button>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <label>분류<input bind:value={work.category} maxlength="40" /></label>
                <label>연도<input bind:value={work.year} maxlength="10" /></label>
            </div>
            <label>소개<textarea bind:value={work.description} maxlength="400" rows="3"></textarea></label>
            <label>작품 주소<input bind:value={work.sourcePath} placeholder="작품 링크 또는 /ent/988" maxlength="500" required /></label>
            {#if message}<p role="alert" class="warning">{message}</p>{/if}
            <div class="actions justify-end">
                {#if remove}<Button class="mr-auto" variant="destructive" onclick={remove}>편성에서 제외</Button>{/if}
                <Button variant="outline" onclick={close}>취소</Button>
                <Button type="submit">적용</Button>
            </div>
        </form>
    </Dialog.Content>
</Dialog.Root>
