<script lang="ts">
    import { previewUrl } from './catalog';
    import Film from '@lucide/svelte/icons/film';
    let { path, eager = false }: { path?: string; eager?: boolean } = $props();
    let failed = $state('');
    const src = $derived(previewUrl(path));
</script>

{#if src && failed !== src}
    <img draggable="false" {src} loading={eager ? 'eager' : 'lazy'} referrerpolicy="no-referrer" class="size-full object-cover" alt="" onerror={() => failed = src} />
{:else}
    <span class="grid size-full place-items-center bg-muted text-muted-foreground"><Film size={24} aria-label="포스터 없음" /></span>
{/if}
