<script lang="ts">
    import { languages, type Language, type Banner, type AssetOption } from './config';

    let { banner = $bindable(), images }: { banner: Banner; images: AssetOption[] } = $props();
    let locale = $state<Language | ''>('');
    const artwork = $derived(locale ? banner.translations[locale] ?? banner : banner);
    const caption = $derived(artwork.caption || banner.caption);
    const image = $derived(artwork.imagePath || banner.imagePath);

    function edit(language: Language | '') {
        if (language) banner.translations[language] ??= { imagePath: '', caption: '' };
        locale = language;
    }
</script>

<div class="creative">
    <div class="stack">
        <div class="locales" role="group" aria-label="광고 언어">
            <button type="button" aria-pressed={locale === ''} onclick={() => edit('')}>공통</button>
            {#each Object.entries(languages) as [code, name] (code)}
                <button type="button" aria-pressed={locale === code} onclick={() => edit(code as Language)}>{name}</button>
            {/each}
        </div>
        <label>{locale ? languages[locale] : '공통'} 이미지
            <select bind:value={artwork.imagePath}>
                <option value="">{locale ? '공통 이미지 사용' : '내장 Boda 이미지'}</option>
                {#if artwork.imagePath && !images.some((item) => item.path === artwork.imagePath)}
                    <option value={artwork.imagePath}>기존 이미지</option>
                {/if}
                {#each images as item (item.path)}<option value={item.path}>{item.name}</option>{/each}
            </select>
        </label>
        <label>{locale ? languages[locale] : '공통'} 문구
            <input bind:value={artwork.caption} maxlength="80" placeholder={locale ? banner.caption || '공통 문구 사용' : '이미지 아래에 표시할 문구'} />
        </label>
        <label>클릭 시 이동할 주소
            <input type="url" maxlength="1024" placeholder="https://" bind:value={banner.linkUrl} />
        </label>
        <p class="muted">주소를 비우면 링크가 없습니다. 문구가 포함된 이미지는 언어별로 등록하세요. 비어 있는 항목에는 공통 설정을 사용합니다.</p>
    </div>
    <div class="screen">
        <img src={image || '/boda-banner.webp'} alt="선택한 언어의 배너" />
        {#if caption || banner.linkUrl}<strong>{caption}{banner.linkUrl ? ' ↗' : ''}</strong>{/if}
    </div>
</div>

<style>
    .creative { display: grid; grid-template-columns: 1.15fr 1fr; gap: 1rem; align-items: start; }
    .locales { display: flex; flex-wrap: wrap; gap: .25rem; }
    .locales button { font-size: .82rem; min-height: 2.2rem; padding: .3rem .55rem; }
    button[aria-pressed=true] { background: var(--accent); color: #251335; }
    .screen { display: grid; gap: .45rem; background: #220320; border-radius: .75rem; padding: .8rem; text-align: center; color: #ffe6c7; overflow-wrap: anywhere; }
    img { width: 100%; aspect-ratio: 2.2; object-fit: contain; }
    @media (max-width: 720px) { .creative { grid-template-columns: 1fr; } }
</style>
