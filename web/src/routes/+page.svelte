<script lang="ts">
    import { onMount } from 'svelte';
    import { copy, languages, type Language } from './landing';

    const publishedUrl = import.meta.env.VITE_BODA_DOWNLOAD_URL?.trim() || '/download';
    const downloadUrl = /^(?:https:\/\/[^\s]+|\/(?!\/)[^\s]*)$/.test(publishedUrl) ? publishedUrl : '/download';
    let language = $state<Language>('ko');
    const t = $derived(copy[language]);
    const locale = $derived(language === 'zh' ? 'zh-CN' : language);

    function choose(value: string, remember = true) {
        if (!Object.hasOwn(languages, value)) return;
        language = value as Language;
        document.documentElement.lang = locale;
        if (remember) {
            try { localStorage.setItem('boda-language', language); } catch { /* Private browsing */ }
        }
    }

    onMount(() => {
        let saved: string | null = null;
        try { saved = localStorage.getItem('boda-language'); } catch { /* Storage may be disabled. */ }
        const preferred = navigator.languages.map((tag) => tag.split('-')[0])
            .find((tag) => Object.hasOwn(languages, tag));
        choose(saved && Object.hasOwn(languages, saved) ? saved : preferred ?? 'en', false);
    });
</script>

<svelte:head>
    <title>{t.title}</title>
    <meta name="description" content={t.intro} />
    <meta name="theme-color" content="#eee7ff" />
    <link rel="icon" href="/boda-tv.webp" />
</svelte:head>

<div class="page" lang={locale}>
    <header>
        <div class="brand"><img src="/boda-tv.webp" width="44" height="44" alt="" />{t.brand}</div>
        <label class="languages">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>
            <select aria-label={t.language} value={language} onchange={(event) => choose(event.currentTarget.value)}>
                {#each Object.entries(languages) as [code, label] (code)}
                    <option value={code} lang={code}>{label}</option>
                {/each}
            </select>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
        </label>
    </header>
    <main>
        <section class="hero" aria-labelledby="headline">
            <div class="copy">
                <span class="beta">{t.brand} · {t.beta}</span>
                <h1 id="headline">{t.headline[0]}<br />{t.headline[1]}</h1>
                <p class="intro">{t.intro}</p>
                <div class="actions">
                    <a class="download" href={downloadUrl} download>
                        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
                        {t.download}
                    </a>
                    <a class="jump" href="#install">{t.guide}</a>
                </div>
                <p class="direct"><strong>{t.platform}</strong> {t.direct}</p>
            </div>
            <figure aria-label={t.preview}>
                <div class="orbit"></div>
                <div class="phone">
                    <img src="/boda-splash.webp" alt={t.preview} fetchpriority="high" width="941" height="1672" />
                    <div aria-hidden="true">Boda<small>{t.tagline}</small></div>
                </div>
            </figure>
        </section>

        <section id="install" aria-labelledby="steps">
            <div class="stub">
                <h2 id="steps">{t.guide}</h2>
                <p>{t.safety}</p>
                <a href={'https://support.google.com/android/answer/9457058?hl=' + locale}>{t.support}</a>
            </div>
            <div class="instructions">
                <ol>
                    {#each t.steps as [title, description], i (i)}
                        <li>
                            <span aria-hidden="true">{i + 1}</span>
                            <div><h3>{title}</h3><p>{description}</p></div>
                        </li>
                    {/each}
                </ol>
                <details><summary>{t.help}</summary><p>{t.problems}</p></details>
            </div>
        </section>
        <section class="notice" aria-labelledby="privacy">
            <div class="service">
                <img src="/boda-tv.webp" alt="" width="74" height="74" loading="lazy" />
                <h3>{t.brand} · {t.beta}</h3>
                <p>{t.service}</p>
            </div>
            <div>
                <h2 id="privacy">{t.privacy}</h2>
                <p>{t.data}</p>
                <p>{t.permissions}</p>
            </div>
        </section>
    </main>
    <footer><strong>{t.brand}</strong><span>{t.platform}</span></footer>
</div>

<style>
    :global(*) { box-sizing: border-box; }
    :global(body) { margin: 0; background: #eee7ff; color: #310d35; font-family: 'Avenir Next', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif; }
    .page { max-width: 1240px; margin: auto; padding: 0 clamp(1.25rem, 6vw, 5rem); overflow: clip; }
    h1, h2, h3, p, figure, ol { margin: 0; }
    p { line-height: 1.7; color: #574364; text-wrap: pretty; }
    .page:lang(ko) { word-break: keep-all; }
    header, footer, .brand, .languages, .actions, .download { display: flex; align-items: center; }
    header, footer { justify-content: space-between; padding: 1.6rem 0; }
    .brand { font-size: 2rem; font-weight: 900; letter-spacing: -.065em; gap: .48rem; }
    svg { display: block; flex: none; width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .languages { position: relative; }
    .languages svg { pointer-events: none; position: absolute; left: .8rem; }
    .languages svg:last-child { left: auto; right: .75rem; width: 1rem; }
    select { font: inherit; font-weight: 650; font-size: .95rem; color: inherit; cursor: pointer; appearance: none; padding: .65rem 2.1rem .65rem 2.55rem; border: 1px solid #beacce; border-radius: 2rem; background: transparent; min-height: 44px; }
    .hero { display: grid; grid-template-columns: 1.13fr 1fr; align-items: center; gap: 3%; padding: clamp(2.5rem, 5vw, 4.8rem) 0 clamp(4rem, 8vw, 7rem); }
    h1 { font-size: clamp(3.1rem, 6.45vw, 5.7rem); font-weight: 900; letter-spacing: -.071em; line-height: 1.08; text-wrap: balance; }
    h1:lang(ja), h1:lang(zh) { font-size: clamp(2.4rem, 5.4vw, 4.7rem); line-height: 1.17; }
    .beta { display: inline-block; padding: .44rem .95rem; margin-bottom: 1rem; font-weight: 800; border-radius: 1rem; background: #ffcf91; color: #49133f; transform: rotate(-3deg); }
    .notice { display: grid; gap: clamp(1.4rem, 5vw, 4rem); margin-top: 2rem; padding: clamp(1.5rem, 4vw, 3.4rem); grid-template-columns: .9fr 1.5fr; border-radius: 2rem; background: #321037; color: #fff7df; align-items: center; }
    .notice img { transform: rotate(-10deg); }
    .notice h2 { font-size: clamp(1.45rem, 3vw, 2.15rem); }
    .notice p { color: #f3e6fb; font-size: .97rem; margin-top: .8rem; }
    .service h3 { color: #ffbd83; }
    .intro { margin-block: 1.6rem 2rem; font-size: clamp(1.05rem, 1.5vw, 1.2rem); max-width: 26em; font-weight: 500; }
    .actions { gap: 1rem 1.45rem; flex-wrap: wrap; }
    a { color: inherit; font-weight: 700; text-underline-offset: .25em; text-decoration-thickness: .08em; }
    .download { gap: .8rem; padding: 1.1rem 1.5rem; color: #fff6df; background: #390c42; font-size: 1.065rem; border-radius: 2.5rem; text-decoration: none; font-weight: 750; justify-content: center; }
    .download:hover { background: #571a64; }
    .jump { padding: .7rem 0; }
    .direct { margin-top: 1.15rem; font-size: .92rem; max-width: 32em; }
    .direct strong { display: block; color: #390c42; }
    :focus-visible { outline: 3px solid #b34214; outline-offset: 4px; }
    figure { position: relative; display: grid; place-items: center; isolation: isolate; }
    .orbit { position: absolute; width: 98%; aspect-ratio: 1; background: #d4c1ff; border-radius: 50%; z-index: -1; }
    .orbit::before { content: ''; position: absolute; inset: 33% -15%; border: 2px solid #9670cd; border-radius: 50%; transform: rotate(-22deg); }
    .orbit::after { content: ''; position: absolute; aspect-ratio: 1; width: 11%; left: 2%; top: 10%; background: #ff6b26; clip-path: polygon(50% 0, 62% 37%, 100% 50%, 62% 63%, 50% 100%, 38% 63%, 0 50%, 38% 37%); transform: rotate(-12deg); }
    .phone { width: min(54%, 265px); aspect-ratio: 1 / 2; background: #270a2a; padding: .43rem; border: 2px solid #68426f; border-radius: 15% / 7.5%; box-shadow: 4px 5px 0 #99729f, 8px 22px 35px #450f522b; position: relative; transform: rotate(9deg); container-type: inline-size; }
    .phone img { object-fit: cover; width: 100%; height: 100%; display: block; border-radius: 13% / 6.5%; }
    .phone div { position: absolute; inset: 61% 0 auto; text-align: center; color: #fff2db; font-size: 16cqw; letter-spacing: -.065em; font-weight: 900; }
    .phone small { display: block; margin-top: .2em; font-size: 4.5cqw; letter-spacing: 0; font-weight: 500; }
    #install { display: grid; grid-template-columns: 34% 1fr; border-radius: 2rem; background: #fffaf1; overflow: hidden; scroll-margin-top: 1rem; }
    .stub, .instructions { padding: clamp(1.5rem, 3.6vw, 3.2rem); }
    .stub { background: #ffdbad; border-right: 2px dashed #d8a578; position: relative; }
    .stub::before, .stub::after { content: ''; width: 2rem; height: 2rem; border-radius: 50%; background: #eee7ff; position: absolute; right: -1.05rem; top: -1rem; }
    .stub::after { top: auto; bottom: -1rem; }
    h2 { font-size: clamp(1.9rem, 3.2vw, 2.85rem); letter-spacing: -.055em; line-height: 1.13; text-wrap: balance; }
    .stub p { margin: 1rem 0; color: #573839; }
    .stub a { font-size: .9rem; }
    ol { list-style: none; padding: 0; display: grid; gap: 1.75rem; }
    li { display: flex; gap: 1rem; }
    li span { display: grid; place-items: center; height: 2.1rem; width: 2.1rem; flex: none; font-weight: 850; background: #ffdbad; border-radius: 50%; }
    h3 { font-size: 1.2rem; letter-spacing: -.025em; line-height: 1.6; margin-bottom: .25rem; }
    details { margin-top: 1.8rem; border-top: 1px solid #eadcd9; padding-top: 1.3rem; }
    summary { font-weight: 750; cursor: pointer; }
    details p { padding-top: .75rem; }
    footer { font-size: .85rem; color: #604973; }
    footer strong { font-size: 1.25rem; letter-spacing: -.05em; }
    @media (max-width: 760px) {
        header { padding: 1rem 0; }
        .brand { font-size: 1.7rem; }
        .brand img { width: 36px; height: 36px; }
        .hero { grid-template-columns: 1fr; gap: 2.8rem; padding: 2.4rem 0 3.7rem; }
        .copy { text-align: center; }
        h1 { font-size: clamp(2.6rem, 11vw, 4.2rem); }
        h1:lang(ja), h1:lang(zh) { font-size: clamp(2.1rem, 9vw, 3.7rem); }
        .intro { margin: 1.2rem auto 1.5rem; }
        .actions { justify-content: center; gap: .25rem 1.3rem; }
        .download { font-size: 1rem; padding: 1rem 1.3rem; }
        .direct { margin: .6rem auto 0; }
        figure { width: min(85%, 350px); margin: auto; }
        .notice { grid-template-columns: 1fr; border-radius: 1.35rem; margin-top: 1.2rem; }
        #install { grid-template-columns: 1fr; border-radius: 1.35rem; }
        .stub { border-right: 0; border-bottom: 2px dashed #d8a578; }
        .stub::before, .stub::after { top: auto; bottom: -1.05rem; right: -1rem; }
        .stub::before { left: -1rem; }
        li { gap: .75rem; }
        li span { width: 1.7rem; height: 1.7rem; }
        h3 { font-size: 1.09rem; }
        #install p { font-size: .96rem; }
    }
</style>
