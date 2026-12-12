<script lang="ts">
    import type { AssetOption, Work } from './config';
    let { work = $bindable(), images }: { work: Work; images: AssetOption[] } = $props();
</script>

<div class="work-fields">
    <label>작품 제목 <input bind:value={work.title} maxlength="150" required /></label>
    <label>TV몬 작품 경로 <input bind:value={work.sourcePath} placeholder="/ent/988" maxlength="90" required /></label>
    <label>카드 이미지
        <select bind:value={work.imagePath}>
            <option value="">선택 안 함</option>
            {#if work.imagePath && !images.some((image) => image.path === work.imagePath)}
                <option value={work.imagePath}>현재 이미지</option>
            {/if}
            {#each images as image (image.path)}
                <option value={image.path}>{image.name}</option>
            {/each}
        </select>
    </label>
    <label>소개 <input bind:value={work.description} maxlength="400" /></label>
    <label>분류 <input bind:value={work.category} maxlength="40" /></label>
    <label>연도 <input bind:value={work.year} maxlength="10" /></label>
</div>

<style>
    .work-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .65rem; }
    @media (max-width: 580px) { .work-fields { grid-template-columns: 1fr; } }
</style>
