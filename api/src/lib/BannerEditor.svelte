<script lang="ts">
    import { languages, type Language, type Banner, type AssetOption } from './config';

    let { banner = $bindable(), images }: { banner: Banner; images: AssetOption[] } = $props();
    let locale = $state<Language | ''>('');
    const artwork = $derived(locale ? banner.translations[locale] : banner);
    function update(field: 'imagePath' | 'caption', value: string) {
        if (!locale) { banner[field] = value; return; }
        const item = banner.translations[locale] ?? { imagePath: '', caption: '' };
        item[field] = value;
        if (item.imagePath || item.caption) banner.translations[locale] = item;
        else delete banner.translations[locale];
    }
    const caption = $derived(artwork?.caption || banner.caption);
    const image = $derived(artwork?.imagePath || banner.imagePath);

    function edit(language: Language | '') {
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
            <select value={artwork?.imagePath ?? ''} onchange={(e) => update('imagePath', e.currentTarget.value)}>
                <option value="">{locale ? '공통 이미지 사용' : '내장 Boda 이미지'}</option>
                {#if artwork?.imagePath && !images.some((item) => item.path === artwork?.imagePath)}
                    <option value={artwork.imagePath}>기존 이미지</option>
                {/if}
                {#each images as item (item.path)}<option value={item.path}>{item.name}</option>{/each}
            </select>
        </label>
        <label>{locale ? languages[locale] : '공통'} 문구
            <input value={artwork?.caption ?? ''} oninput={(e) => update('caption', e.currentTarget.value)} maxlength="80" placeholder={locale ? banner.caption || '공통 문구 사용' : '이미지 아래에 표시할 문구'} />
        </label>
        <label>클릭 시 이동할 주소 (모든 언어 공통)
            <input type="url" maxlength="1024" placeholder="https://" bind:value={banner.linkUrl} />
        </label>
        <p class="muted">링크는 HTTPS 주소만 지원합니다. 언어별 이미지나 문구를 비워 두면 공통 설정을 사용합니다.</p>
    </div>
    <div class="screen">
        <span>{locale ? languages[locale] : '공통'} 미리보기</span>
        <img src={image || '/boda-banner.webp'} alt="선택한 언어의 배너" />
        {#if caption || banner.linkUrl}<strong>{caption}{banner.linkUrl ? ' ↗' : ''}</strong>{/if}
    </div>
</div>

<style>
    .creative { display: grid; grid-template-columns: 1.15fr 1fr; gap: 1rem; align-items: start; }
    .locales { display: flex; flex-wrap: wrap; gap: .25rem; }
    .locales button { border: 1px solid var(--border); border-radius: 7px; font-size: .82rem; min-height: 2.2rem; padding: .3rem .55rem; }
    button[aria-pressed=true] { background: var(--accent); color: var(--primary); border-color: var(--primary); }
    .screen { display: grid; gap: .45rem; background: #220320; border-radius: .75rem; padding: .8rem; text-align: center; color: #ffe6c7; overflow-wrap: anywhere; }
    img { width: 100%; aspect-ratio: 2.2; object-fit: contain; }
    @media (max-width: 720px) { .creative { grid-template-columns: 1fr; } }
</style>
