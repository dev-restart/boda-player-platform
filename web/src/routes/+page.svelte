<script lang="ts">
    import { onMount, tick } from 'svelte';
    import { copy, languages, type Language } from './landing';
    import Phone from './Phone.svelte';
    import InstallGuide from './InstallGuide.svelte';

    const publishedUrl = import.meta.env.VITE_BODA_DOWNLOAD_URL?.trim() || '/download';
    const downloadUrl = /^(?:https:\/\/[^\s]+|\/(?!\/)[^\s]*)$/.test(publishedUrl) ? publishedUrl : '/download';
    let language = $state<Language>('ko');
    const t = $derived(copy[language]);
    const locale = $derived(language === 'zh' ? 'zh-CN' : language);
    const wordSpace = $derived(language === 'zh' || language === 'ja' ? '' : ' ');

    let phone: Phone;
    let page: HTMLDivElement;
    let spark = $state<{ x: number; y: number } | null>(null);
    let guideOpen = $state(false);
    let privacyOpen = $state(false);
    let visible = $state(true);
    const interactive = $derived(visible && !guideOpen);

    function choose(value: string, remember = true) {
        if (!Object.hasOwn(languages, value)) return;
        language = value as Language;
        document.documentElement.lang = locale;
        if (remember) {
            try { localStorage.setItem('boda-language', language); } catch { /* Private browsing */ }
        }
    }

    async function togglePrivacy() {
        privacyOpen = !privacyOpen;
        if (privacyOpen) {
            await tick();
            document.getElementById('privacy-note')?.scrollIntoView({ block: 'nearest' });
        }
    }

    function point(event: PointerEvent | null = null) {
        const x = event && interactive ? (event.clientX / window.innerWidth - .5) * 2 : 0;
        const y = event && interactive ? (event.clientY / window.innerHeight - .5) * 2 : 0;
        page.style.setProperty('--x', String(x));
        page.style.setProperty('--y', String(y));
    }

    function burst(event: PointerEvent) {
        if (!interactive || !event.isPrimary || event.button !== 0) return;
        point(event);
        spark = event.target instanceof Element && event.target.closest('header, .actions, footer')
            ? null : { x: event.clientX, y: event.clientY };
    }

    onMount(() => {
        let saved: string | null = null;
        try { saved = localStorage.getItem('boda-language'); } catch { /* Storage may be disabled. */ }
        const preferred = navigator.languages.map((tag) => tag.split('-')[0])
            .find((tag) => Object.hasOwn(languages, tag));
        choose(saved && Object.hasOwn(languages, saved) ? saved : preferred ?? 'en', false);

        visible = !document.hidden;
        const visit = async () => {
            if (document.hidden) return;
            document.removeEventListener('visibilitychange', visit);
            const day = new Date(Date.now()+9*3600000).toISOString().slice(0,10);
            let first = false;
            try { first = localStorage.getItem('boda-visit') !== day; } catch { /* Only count the page view. */ }
            try {
                const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
                const response = await fetch('/v1/stats', {
                    method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
                    headers:{'Content-Type':'application/json'}, body:JSON.stringify({type:'web',first,nonce})
                });
                if (response.status === 204 && first) localStorage.setItem('boda-visit',day);
            } catch { /* Statistics must not interfere with installation. */ }
        };
        if (document.hidden) document.addEventListener('visibilitychange', visit);
        else void visit();
        return () => document.removeEventListener('visibilitychange', visit);
    });
</script>

<svelte:head>
    <title>{t.title}</title>
    <meta name="description" content={[t.title, t.service, ...t.direct].join(' ')} />
    <meta name="theme-color" content="#13094f" />
    <link rel="icon" href="/boda-tv.webp" />
    {#if language === 'ko'}
        <link rel="preload" href="/cinema/cute.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    {:else}
        <link rel="preload" href="/cinema/bagel.ttf" as="font" type="font/ttf" crossorigin="anonymous" />
    {/if}
</svelte:head>

<svelte:window onpointermove={(event) => { if (interactive) point(event); }} onpointerdown={burst}
    onpointerup={(event) => { if (event.pointerType === 'touch') point(); }} onblur={() => point()} />
<svelte:document onvisibilitychange={() => visible = !document.hidden} />

<div class={['page', { still: !visible }]} bind:this={page} lang={locale}>
    <div class="sky" aria-hidden="true"></div>
    <div class="stars" aria-hidden="true">
        {#each Array(31) as _, i (i)}
            <i style:left={(i * 43 + 6) % 99 + '%'} style:top={(i * 67 + 11) % 89 + '%'}
                style:width={5 + i % 6 * 2 + 'px'} style:animation-delay={-i * .43 + 's'}></i>
        {/each}
    </div>
    <header>
        <div class="brand">
            <img src="/boda-tv.webp" alt="" width="48" height="48" />
            <span>{language === 'ko' ? '보다' : 'Boda'}</span>
        </div>
        <label class="languages">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/></svg>
            <select aria-label={t.language} value={language} onchange={(event) => choose(event.currentTarget.value)}>
                {#each Object.entries(languages) as [code, label] (code)}
                    <option value={code} lang={code}>{label}</option>
                {/each}
            </select>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>
        </label>
    </header>

    <main>
        <div class="stage">
            <div class="orbit" aria-hidden="true">
                <div class="trail"></div>
                <div class="trail second"></div>
            </div>
            <h1 aria-label={t.headline.join(wordSpace)}>
                <span class="first">{t.headline[0]}{wordSpace}<span>{t.headline[1]}</span></span>
                <span class="last">{t.headline[2]}
                    <svg aria-hidden="true" viewBox="0 0 300 35" preserveAspectRatio="none">
                        <path d="M6 29 Q100 -7 293 10 Q253 13 233 27 Q251 17 262 16 Q128 11 6 34 Q-2 34 6 29" />
                    </svg>
                </span>
            </h1>
            <div class="theatre">
                <Phone bind:this={phone} labels={t.preview} running={visible} />
            </div>
            <div class="props" aria-hidden="true">
                <span class="prop planet"></span>
                <span class="prop bucket"></span>
                <span class="prop kernel"></span>
                <span class="prop kernel small"></span>
                <span class="prop star"></span>
            </div>
            <button class="mascot" type="button" aria-label={t.preview.next} title={t.preview.next} onclick={() => phone.changeScene()}>
                <span class="tv" aria-hidden="true">
                    <img src="/cinema/mascot.webp" alt="" width="512" height="512" draggable="false" />
                    <span class="face"><i></i><i></i></span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 60 60"><path d="M9 33Q14 16 11 7M24 39 45 16M34 51 54 46"/></svg>
            </button>
        </div>
        <div class="actions">
            <a class="download" href={downloadUrl} download>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
                {t.download}
            </a>
            <button type="button" class="guide" aria-haspopup="dialog" onclick={() => guideOpen = true}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.9 2.9 0 1 1 4.4 2.5c-1.2.7-1.6 1-1.6 2.1M12 17h.01"/></svg>
                {t.guide}
            </button>
        </div>
    </main>

    <footer>
        <p><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5zM8.5 11.5l2.5 2.6 4.8-5"/></svg>{t.playback}</span> <span>{t.history}</span></p>
        <p>
            <span>{t.service}</span>
            <button type="button" aria-expanded={privacyOpen} aria-controls="privacy-note" onclick={togglePrivacy}>
                {t.privacy}
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
        </p>
        <div id="privacy-note" hidden={!privacyOpen}>{t.statistics}</div>
    </footer>
    {#if interactive && spark}
        {#key spark}
            <div class="sparks" aria-hidden="true" style:left={spark.x + 'px'} style:top={spark.y + 'px'}>
                {#each Array(9) as _, i (i)}
                    <span style:rotate={i * 40 + 'deg'}></span>
                {/each}
            </div>
        {/key}
    {/if}
</div>
{#if guideOpen}
    <InstallGuide {t} {locale} close={() => guideOpen = false} />
{/if}

<style>
    @font-face {
        font-family: 'Cute Font';
        src: url('/cinema/cute.woff2') format('woff2');
        size-adjust: 145%;
        font-display: swap;
    }
    @font-face {
        font-family: 'Bagel Fat One';
        src: url('/cinema/bagel.ttf') format('truetype');
        font-display: swap;
    }
    :global(*) { box-sizing: border-box; }
    :global(body) {
        margin: 0; background: #13094f; color: #fffaf0;
        font-family: 'Avenir Next', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
    }
    :global(body:has(dialog[open])) { overflow: hidden; }
    :global(button), select { color: inherit; font: inherit; cursor: pointer; border: 0; background: none; padding: 0; }
    :global(:focus-visible) { outline: 3px solid #ffde63; outline-offset: 5px; }
    .page {
        --x: 0; --y: 0;
            --phone: clamp(176px, min(22.3vw, (100svh - 184px) * .41), 365px);
        --display: 'Bagel Fat One', 'Hiragino Maru Gothic ProN', 'PingFang SC', system-ui, sans-serif;
        min-height: 100svh; position: relative; overflow: clip; isolation: isolate;
        display: grid; grid-template-rows: auto 1fr auto;
    }
    .page:lang(ko) {
        --display: 'Cute Font', 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif;
        word-break: keep-all;
    }
    .still :global(*), .still .prop::before, .still .trail::after { animation-play-state: paused !important; }
    .sky { position: absolute; inset: 0; z-index: -3; background: url('/cinema/sky.webp') center / 100% 100% no-repeat; }
    .sky::after {
        content: ''; position: absolute; inset: 0;
        background: linear-gradient(transparent 69%, #17083e38 79%, #160535d9),
            radial-gradient(ellipse at 50% 54%, #bc79f746, transparent 47%);
    }
    .stars, .props { position: absolute; inset: 0; pointer-events: none; }
    .stars { z-index: -1; bottom: 12rem; transform: translate(calc(-7px * var(--x)), calc(-7px * var(--y))); transition: transform .6s ease-out; }
    .stars i, .sparks span {
        position: absolute; aspect-ratio: 1; background: #fff7d1;
        clip-path: polygon(50% 0, 61% 36%, 100% 50%, 62% 61%, 50% 100%, 38% 62%, 0 50%, 37% 36%);
    }
    .stars i { animation: twinkle 3.8s ease-in-out infinite alternate; }
    .stars i:nth-child(3n) { background: #ffda71; animation-duration: 2.4s; }
    @keyframes twinkle { from { opacity: .2; scale: .48; } to { opacity: 1; scale: 1.15; } }
    .sparks { position: fixed; pointer-events: none; z-index: 9; }
    .sparks span { width: 14px; margin: -7px; animation: burst .62s ease-out both; }
    .sparks span:nth-child(2n) { background: #ffcb37; width: 19px; --range: 95px; animation-duration: .76s; }
    @keyframes burst {
        from { transform: scale(.4); }
        to { transform: translateX(var(--range, 62px)) rotate(150deg) scale(1.3); opacity: 0; }
    }
    header, .brand, .actions, .download, .guide { display: flex; align-items: center; }
    header { padding: clamp(16px, 2.6svh, 34px) 4vw 4px; justify-content: space-between; z-index: 3; }
    .brand { gap: 7px; font: 400 35px/1 var(--display); letter-spacing: -.025em; }
    .brand:lang(ko), h1:lang(ko) { -webkit-text-stroke: .045em; }
    .brand:lang(ko) span { transform: translateY(.15em); }
    .brand img { width: 48px; height: auto; transform: rotate(-6deg); }
    svg { flex: none; width: 1.3rem; height: 1.3rem; fill: none; stroke: currentColor; stroke-width: 1.85; stroke-linecap: round; stroke-linejoin: round; }
    select, .guide {
        border: 1px solid #ffffff63; border-radius: 50px; background: #17033740; transition: background .2s, border-color .2s;
    }
    .languages { display: flex; align-items: center; position: relative; }
    .languages svg { width: 19px; pointer-events: none; position: absolute; left: 15px; }
    .languages svg:last-child { left: auto; right: 13px; width: 15px; }
    select { appearance: none; padding: 0 34px 0 43px; font-weight: 650; font-size: .91rem; height: 44px; }
    option { color: #1d1033; background: white; }
    main { display: grid; grid-template-rows: 1fr auto; }
    .stage {
        position: relative; display: grid; place-items: center; width: min(100%, 1620px);
        margin: auto; height: 100%; min-height: calc(var(--phone) * 2.02 + 50px); isolation: isolate;
    }
    .orbit {
        position: absolute; width: 95%; height: 57%; top: 24%; z-index: -1;
        transform: rotate(-13deg) translate(calc(-10px * var(--x)), calc(-9px * var(--y)));
        transition: transform .7s ease-out;
        pointer-events: none;
    }
    .trail {
        position: absolute; inset: 0; border: 2px solid #ffcb9edb; border-radius: 50%;
        box-shadow: 0 0 8px #fb8569, inset 0 0 10px #ec7274;
        mask-image: linear-gradient(165deg, #0001 20%, #0005 43%, #000 75%, #0005);
    }
    .trail::after {
        content: ''; position: absolute; offset-path: ellipse(50% 50% at 50% 50%); offset-distance: 18%;
        width: 16%; height: 4px; background: linear-gradient(90deg, transparent, #ffde72 70%, white);
        filter: drop-shadow(0 0 4px #ffbd51); border-radius: 100%; animation: light 8s linear infinite;
    }
    .second { transform: rotate(4deg) scale(1.04, .88); border-width: 1px; opacity: .55; }
    .second::after { animation-duration: 12s; animation-delay: -6s; }
    @keyframes light { to { offset-distance: 118%; } }
    h1 {
        position: absolute; inset: 0; margin: 0; pointer-events: none;
        font: 400 min(6.95vw, 112px, 12.5svh)/1 var(--display);
        letter-spacing: -.015em; text-align: center; text-shadow: 0 .04em 0 #d1aedf, 0 .09em .17em #21064f60;
    }
    .first, .last { position: absolute; translate: -50% -50%; white-space: nowrap; }
    .first { left: 23.5%; top: 44%; rotate: -7deg; }
    .first span { display: block; }
    .last { left: 77%; top: 58%; font-size: 1.56em; rotate: -6deg; }
    .last svg { position: absolute; left: 2%; width: 90%; top: 105%; height: .22em; fill: #ffce49; stroke: none; }
    h1:lang(ko) { line-height: 1.2; text-shadow: 0 .025em 0 #d1aedf, 0 .08em .15em #21064f60; }
    .last:lang(ko) svg { top: 100%; }
    h1:lang(en), h1:lang(es) { font-size: min(6.3vw, 103px, 12svh); }
    .last:lang(en), .last:lang(es) { font-size: .87em; }
    .last:lang(es) { white-space: normal; width: 4.7em; top: 60%; }
    h1:lang(ja), h1:lang(zh) { font-size: min(6.5vw, 105px, 11.5svh); font-weight: 1000; line-height: 1.15; -webkit-text-stroke: .035em; }
    .last:lang(ja), .last:lang(zh) { font-size: .93em; left: 79%; }
    .theatre { position: relative; z-index: 1; animation: float 6s ease-in-out infinite alternate; }
    .props { z-index: 0; }
    .prop, .mascot {
        position: absolute; width: 10%; aspect-ratio: 1;
        translate: -50% -50%;
        transform: translate3d(calc(var(--x) * var(--depth)), calc(var(--y) * var(--depth)), 0);
        transition: transform .55s cubic-bezier(.22,.8,.28,1);
    }
    .prop::before {
        content: ''; display: block; width: 100%; height: 100%;
        background: url('/cinema/props.webp') var(--pos) / 200% 200% no-repeat;
        animation: drift var(--duration, 5s) ease-in-out infinite alternate;
    }
    .planet { --pos: 100% 0; --depth: -23px; --duration: 8s; left: 12%; top: 12%; width: 11%; rotate: 9deg; }
    .bucket { --pos: 0 0; --depth: 21px; left: 24%; top: 83%; width: min(13.4%, 22svh); }
    .kernel { --pos: 0 100%; --depth: 32px; --duration: 3s; left: 16%; top: 71%; width: 3.4%; }
    .kernel.small { --depth: 13px; --duration: 4s; left: 29%; top: 68%; width: 2.2%; rotate: 72deg; }
    .star { --pos: 100% 100%; --depth: 19px; left: 89%; top: 81%; width: 6.2%; rotate: 19deg; }
    .mascot { --depth: 30px; top: 23%; left: 78%; width: min(16.8%, 29svh); z-index: 2; border-radius: 50%; }
    .tv { display: block; position: relative; rotate: 13deg; filter: drop-shadow(0 16px 16px #3404366b); animation: drift 3.6s ease-in-out infinite alternate; transition: scale .23s; }
    .tv img { width: 100%; height: auto; display: block; }
    .face {
        position: absolute; left: 22%; top: 42%; width: 29%; height: 29%;
        background: radial-gradient(ellipse, #410424 53%, transparent 71%);
    }
    .face i {
        position: absolute; left: 19%; top: 30%; width: 25%; height: 47%; border-radius: 50%;
        background: #fff8da; box-shadow: inset 0 -2px 3px #ffaf7344; animation: blink 4.8s infinite;
        translate: calc(var(--x) * 32% - 8%) calc(var(--y) * 23%); transition: translate .2s ease-out;
    }
    .face i + i { left: 59%; top: 27%; }
    @keyframes blink { 0%, 44%, 49%, 100% { scale: 1 1; } 46% { scale: 1 .08; } }
    .mascot svg { position: absolute; right: -10%; top: 13%; width: 22%; height: 22%; color: #ffdc61; stroke-width: 6; rotate: 15deg; }
    .mascot:active .tv { scale: .91; }
    @keyframes drift {
        from { transform: translateY(-5%) rotate(-6deg); }
        to { transform: translateY(6%) rotate(6deg); }
    }
    @keyframes float { from { transform: translateY(-5px); } to { transform: translateY(5px); } }
    .actions { justify-content: center; gap: 14px; margin: 10px 16px 7px; z-index: 3; }
    .download, .guide {
        justify-content: center; gap: .6em; min-height: clamp(56px, 7.2svh, 68px); padding: 0 1.64em;
        font-size: clamp(1rem, 1.36vw, 1.24rem); font-weight: 800; letter-spacing: -.025em;
        border-radius: 100px; transition: transform .2s ease, background .2s ease, border-color .2s;
    }
    .download {
        text-decoration: none; color: #321037; background: linear-gradient(#ffdb63, #ffad2f);
        box-shadow: inset 0 2px 1px #fff4b2, 0 4px 0 #e66b24, 0 7px 24px #ff8f2845;
    }
    .download svg, .guide svg { width: 1.23em; height: 1.23em; stroke-width: 2.25; }
    .guide { font-weight: 700; background: #230d51a6; border-color: #fff8; }
    @media (hover: hover) {
        .download:hover, .guide:hover { transform: translateY(-3px); }
        .download:hover { background: #ffda61; }
        .guide:hover, select:hover { background: #4b2679; border-color: white; }
        .mascot:hover .tv { scale: 1.1; }
    }
    .download:active, .guide:active { transform: translateY(2px); }
    footer { padding: clamp(17px, 2.3svh, 28px) 18px clamp(16px, 2.7svh, 34px); text-align: center; color: #f6eaffde; font-size: .84rem; line-height: 1.62; }
    footer p { margin: auto; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; column-gap: .6em; }
    footer span { text-wrap: balance; max-width: 100%; line-break: strict; }
    footer p + p { margin-top: .18em; }
    footer :lang(ja), footer :lang(zh) { overflow-wrap: anywhere; }
    footer svg { width: 1.12em; height: 1.12em; vertical-align: -.19em; margin-right: .4em; }
    footer button { display: inline-flex; align-items: center; min-height: 28px; color: #fffaf0; font-weight: 700; text-decoration: underline; text-underline-offset: .23em; }
    footer button svg { margin: 0 0 0 .18em; }
    footer button[aria-expanded="true"] svg { rotate: 180deg; }
    #privacy-note { max-width: 68ch; margin: .5em auto 0; text-wrap: balance; line-break: strict; }
    @media (max-width: 860px), (max-aspect-ratio: 1/1), (max-height: 660px) {
        header { padding: 14px 5vw 4px; }
        .brand { font-size: 28px; gap: 4px; }
        .brand img { width: 37px; }
        select { height: 40px; padding-left: 36px; padding-right: 27px; font-size: .82rem; }
        .languages svg { left: 12px; width: 17px; }
        .languages svg:last-child { right: 10px; }
    }
    @media (max-width: 560px), (max-aspect-ratio: 1/1) {
        .page { --phone: clamp(144px, min(51vw, (100svh - 295px) * .392), 334px); }
        .sky { background-size: 141% 100%; }
        .stage { grid-template-rows: auto 1fr; padding: 1.4svh 0 16px; gap: clamp(25px, 3.4svh, 38px); }
        h1, h1:lang(en), h1:lang(es), h1:lang(zh), h1:lang(ja) {
            position: relative; font-size: min(10.6vw, 6.65svh, 68px); rotate: -4deg;
        }
        .first, .last { position: relative; translate: none; rotate: none; inset: auto !important; display: block; }
        .first span { display: inline; }
        h1:lang(ko) { rotate: -3deg; }
        .first:lang(ko) span { margin-left: .09em; }
        .last { font-size: 1.35em; width: max-content; margin: auto; }
        .last:lang(ko) { font-size: 1.26em; }
        .last svg { top: 100%; }
        h1:lang(en), h1:lang(es) { font-size: min(9.5vw, 6.3svh, 63px); }
        .last:lang(es), .last:lang(en) { width: max-content; font-size: 1.01em; }
        h1:lang(zh), h1:lang(ja) { font-size: min(8.6vw, 5.3svh, 54px); }
        .orbit { width: 132%; height: 37%; top: 45%; rotate: -8deg; }
        .mascot { width: min(27vw, 18svh); top: 39%; left: 83%; --depth: 8px; }
        .mascot svg { right: -1%; top: 5%; }
        .planet { width: 19%; top: 32%; left: 12%; --depth: -6px; }
        .bucket { width: 24%; left: 14%; top: 85%; --depth: 9px; z-index: 2; }
        .kernel { width: 6%; left: 9%; top: 71%; --depth: 8px; }
        .kernel.small { width: 4%; left: 18%; top: 64%; }
        .star { width: 11%; left: 89%; top: 78%; --depth: 6px; }
        .actions { gap: 10px; margin: 9px 10px 3px; }
        .download, .guide { min-height: 54px; font-size: clamp(.87rem, 4.05vw, 1.15rem); padding: 0 1.15em; gap: .42em; }
        footer { font-size: clamp(.74rem, 2.8vw, .85rem); padding: 20px 6vw; }
        footer p { flex-direction: column; align-items: center; }
        footer p + p { margin-top: .48em; }
    }
    @media (min-width: 561px) and (max-height: 660px) and (orientation: landscape) {
        .page { --phone: clamp(92px, min(23vw, (100svh - 110px) * .405), 210px); }
        header { padding: 8px 3vw 0; }
        .stage { min-height: calc(var(--phone) * 2.02 + 26px); }
        .planet { width: 8%; left: 10%; top: 13%; }
        .bucket { width: min(12%, 18svh); }
        .mascot { width: min(14%, 21svh); top: 19%; }
        .mascot, .prop { --depth: 6px; }
        .actions { margin: 6px 0; }
        .download, .guide { min-height: 44px; font-size: .93rem; }
        footer { font-size: .76rem; padding-block: 10px; }
    }
    @media (max-width: 560px) and (max-height: 750px) {
        header { padding-top: 8px; }
        .stage { padding-block: 7px 9px; }
        .actions { margin-top: 6px; }
        .download, .guide { min-height: 48px; }
        footer { padding-block: 13px; line-height: 1.45; }
    }
    @media (max-width: 480px) {
        .actions:lang(es), .actions:lang(ja), .actions:lang(en) { gap: 6px; }
        .download:lang(es), .guide:lang(es), .download:lang(ja), .guide:lang(ja), .download:lang(en), .guide:lang(en) {
            font-size: clamp(.76rem, 3.47vw, 1rem); padding: 0 .87em;
        }
        .guide:lang(es) svg, .guide:lang(ja) svg { display: none; }
    }
    @media (max-width: 360px) {
        .download, .guide { padding: 0 .87em; min-height: 48px; }
        .guide svg { display: none; }
        .download:lang(es), .guide:lang(es) { padding: 0 .66em; }
    }
    @media (prefers-reduced-motion: reduce) {
        .page :global(*) { transition: none; }
        .stars i, .trail::after, .prop::before, .theatre, .tv, .face i { animation: none; }
        .sparks { display: none; }
    }
</style>
