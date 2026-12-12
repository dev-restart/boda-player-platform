<script lang="ts">
    import { onMount } from 'svelte';
    import type { Copy } from './landing';

    let { t, locale, close }: { t: Copy; locale: string; close: () => void } = $props();
    let dialog: HTMLDialogElement;
    // Keep labels together with their particles and trailing punctuation.
    const phrase = /((?:‘[^’]+’[가-힣]*|“[^”]+”|「[^」]+」[をはでに]?|«[^»]+»|\.apk (?:파일[가-힣]*|file|文件|ファイル)|Android 8\.0|[가-힣]+ 후에는|알림이 없다면|APK를 연|[一-龯]+[ぁ-ん]+ます|タップします|始まる|文件管理器|文件名)[，。、.,]?)/g;

    onMount(() => {
        dialog.showModal();
    });
</script>

{#snippet prose(text: string)}
    {#each text.split(phrase) as part, i (i)}{#if i % 2}<span class="phrase">{part}</span>{:else}{part}{/if}{/each}
{/snippet}

<dialog bind:this={dialog} aria-labelledby="guide-heading" lang={locale} onclose={close}
    onpointerdown={(event) => { if (event.target === dialog) dialog.close(); }}>
    <div class="sheet">
        <header>
            <img src="/boda-tv.webp" width="44" height="44" alt="" />
            <h2 id="guide-heading">{t.guide}</h2>
            <button type="button" aria-label={t.close} onclick={() => dialog.close()}>
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"/></svg>
            </button>
        </header>
        <div class="instructions">
            <p class="requirements"><span>{t.direct[0]}</span> <span>{t.direct[1]}</span></p>
            <ol>
                {#each t.steps as [title, description], i (i)}
                    <li>
                        <span aria-hidden="true">{i + 1}</span>
                        <div><h3>{title}</h3><p>{@render prose(description)}</p></div>
                    </li>
                {/each}
            </ol>
            <details>
                <summary>{t.help}</summary>
                {#each t.problems as paragraph (paragraph)}
                    <p>{@render prose(paragraph)}</p>
                {/each}
                <a href={'https://support.google.com/android/answer/9457058?hl=' + locale} target="_blank" rel="noreferrer">{t.support} ↗</a>
            </details>
            <p class="safety">{@render prose(t.safety)}</p>
        </div>
    </div>
</dialog>

<style>
    dialog {
        border: 0; border-radius: 28px; padding: 0; width: min(540px, 94vw);
        max-height: 88svh; background: #fffbf3; color: #281444;
        box-shadow: 0 30px 120px #10022980; overscroll-behavior: contain;
    }
    dialog:lang(ko) { word-break: keep-all; }
    dialog { line-break: strict; overflow-wrap: anywhere; }
    dialog::backdrop { background: #0e052dbf; backdrop-filter: blur(9px); }
    .sheet { --pad: clamp(20px, 5vw, 32px); }
    header {
        position: sticky; top: 0; display: flex; align-items: center; gap: 10px;
        padding: 22px var(--pad) 14px; background: #fffbf3;
    }
    button, li > span { display: grid; place-items: center; border-radius: 50%; flex: none; }
    button { margin-left: auto; background: #ede7f3; width: 40px; height: 40px; }
    button:hover { background: #e1d4f3; }
    :focus-visible { outline: 3px solid #6e37c8; outline-offset: 2px; }
    h2, h3, p, ol { margin: 0; }
    h2 { font-size: clamp(1.3rem, 5vw, 1.65rem); line-height: 1.2; letter-spacing: -.035em; text-wrap: balance; }
    .instructions { padding: 0 var(--pad) var(--pad); font-size: .94rem; }
    p { line-height: 1.6; color: #574866; text-wrap: pretty; }
    .requirements span, .phrase { display: inline-block; max-width: 100%; vertical-align: top; }
    .requirements span + span { display: block; }
    p:lang(ko), p:lang(ja), p:lang(zh), li p:lang(en) { text-wrap: balance; }
    ol { list-style: none; padding: 22px 0; display: grid; gap: 17px; }
    li { display: flex; gap: 12px; }
    li div { min-width: 0; }
    li > span { width: 1.88rem; height: 1.88rem; background: #ffdf85; font-weight: 850; }
    h3 { font-size: 1.04rem; line-height: 1.65; margin-bottom: 2px; letter-spacing: -.02em; }
    details { border-top: 1px solid #e5dce7; padding-top: 16px; }
    summary { cursor: pointer; font-weight: 750; }
    details p { margin: 10px 0; }
    a { color: #5e33a3; font-weight: 700; text-underline-offset: 3px; }
    .safety { font-size: .85rem; margin-top: 16px; }
    @media (max-width: 380px) {
        header { padding-top: 15px; gap: 8px; }
        header img { width: 32px; height: auto; }
        h2:lang(ja) { font-size: 1.1rem; }
        ol { gap: 14px; padding-block: 18px; }
        li { gap: 9px; }
    }
</style>
