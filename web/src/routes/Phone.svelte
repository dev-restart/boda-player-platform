<script lang="ts">
    import type { Preview } from './landing';

    let { labels, running }: { labels: Preview; running: boolean } = $props();
    let reel: HTMLVideoElement;
    let currentTime = $state(0);
    let blocked = $state(false);
    let startX = 0;
    let swiped = false;
    // The muted reel has three five-second shots. The video clock also drives the title.
    const shotLength = 5;
    const shot = $derived(Math.floor(currentTime / shotLength) % labels.scenes.length);

    function play() {
        reel.play().then(() => { blocked = false; }).catch((error) => {
            if (error.name !== 'AbortError') blocked = true;
        });
    }

    $effect(() => {
        if (running) play();
        else reel.pause();
    });

    export function changeScene(step = 1) {
        if (blocked && running) {
            play();
            return;
        }
        const count = labels.scenes.length;
        reel.currentTime = ((shot + step + count) % count) * shotLength;
        currentTime = reel.currentTime;
    }

    function start(event: PointerEvent & { currentTarget: HTMLButtonElement }) {
        swiped = false;
        startX = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function finish(event: PointerEvent) {
        const distance = event.clientX - startX;
        swiped = Math.abs(distance) > 28;
        if (swiped) changeScene(distance > 0 ? -1 : 1);
    }
</script>

<button type="button" class="phone" aria-label={labels.next} title={labels.next}
    onpointerdown={start} onpointerup={finish}
    onclick={(event) => { if (!swiped || event.detail === 0) changeScene(); }}>
    <span class="glass" aria-hidden="true">
        <span class="screen">
            <span class="status">
                9:41
                <svg viewBox="0 0 56 14" fill="currentColor">
                    <path d="M1 12 13 1v11zM18 5Q26-2 34 5L26 13zM39 3h14v8H39zM54 5h2v4h-2z"/>
                </svg>
            </span>
            <span class="top">
                <img src="/boda-tv.webp" alt="" width="24" height="24"/> Boda
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                    <circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.4"/>
                    <path stroke-width="3.4" d="M12 1V5M12 19v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3m0-16-3 3M7 17l-3 3"/>
                </svg>
            </span>
            <span class="categories">
                {#each labels.categories as label (label)}
                    <span>{label}</span>
                {/each}
            </span>
            <span class="feature">
                <video bind:this={reel} muted playsinline loop disablepictureinpicture preload="metadata"
                    src="/cinema/reel.mp4" poster="/cinema/cover.webp"
                    ontimeupdate={() => currentTime = reel.currentTime}></video>
                <span class="caption">
                    <strong>{labels.scenes[shot]}</strong>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        {#if blocked}
                            <path d="M5 3 21 12 5 21Z"/>
                        {:else}
                            <path d="M4 4 16 12 4 20ZM17 4h3v16h-3z"/>
                        {/if}
                    </svg>
                </span>
                <span class="track"><span style:transform={'scaleX(' + (currentTime % shotLength / shotLength) + ')'}></span></span>
            </span>
            {#each [labels.trending, labels.picks] as row, rowIndex (row)}
                <span class="row">{row}{#if !rowIndex}<b>TOP 10</b>{/if}</span>
                <span class={['posters', { reverse: rowIndex === 1 }]}>
                    {#each Array(2) as _, copy (copy)}
                        {#each Array(10) as _, index (index)}
                            {@const frame = (index + rowIndex * 4) % 10}
                            <span class={['poster', { ocean: frame === 8, sky: frame === 9 }]}
                                style:background-position={frame >= 8 ? 'center' : (frame % 4) * 100 / 3 + '% ' + (frame > 3 ? 100 : 0) + '%'}>
                                {#if !rowIndex}<b>{index + 1}</b>{/if}
                            </span>
                        {/each}
                    {/each}
                </span>
            {/each}
            <span class="navigation">
                <span><svg viewBox="0 0 24 24"><path fill="currentColor" d="M2 11 12 2l10 9h-3v10h-5v-6h-4v6H5V11z"/></svg>{labels.navigation[0]}</span>
                <span><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>{labels.navigation[1]}</span>
                <span><svg viewBox="0 0 24 24"><path d="M3 7v14h14M7 3h14v14H7z"/><path fill="currentColor" d="M12 8v5l4-2.5z"/></svg>{labels.navigation[2]}</span>
            </span>
        </span>
    </span>
</button>

<style>
    .phone {
        position: relative;
        display: block;
        width: var(--phone);
        aspect-ratio: 1 / 2.02;
        border-radius: 15.6% / 7.72%;
        background: linear-gradient(115deg, #fff8fb, #78658d 12%, #3d3454 22%, #d6bfee 43%, #594477 70%, #fdb2cd 94%, white);
        padding: 3px;
        box-shadow: inset 0 0 1px 1px #faf6ff95, 2px 3px 0 #655480, 4px 5px 0 #2e2242,
            6px 6px 1px #130f2c, 2px 24px 48px #170636a3, 0 0 55px #c589ff36;
        cursor: pointer;
        touch-action: pan-y pinch-zoom;
        color: white;
        transform: perspective(1100px) rotateY(calc(-7deg + var(--x) * 10deg)) rotateX(calc(3deg - var(--y) * 8deg)) rotateZ(4deg);
        transition: transform .42s cubic-bezier(.22,.8,.28,1);
        container-type: inline-size;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
    }
    .phone:active { scale: .985; }
    .phone::before, .phone::after {
        content: '';
        position: absolute;
        top: 20%; right: 0;
        width: 1.3%; height: 13%;
        box-shadow: 2.5px 0 #655e75;
        background: linear-gradient(#ede7ff, #5f537a 6%, #302944 95%, #9278ad);
        border-radius: 2px;
    }
    .phone::after { top: 37%; height: 7%; }
    .glass {
        display: block; width: 100%; height: 100%; border-radius: 15% / 7.4%;
        padding: 2cqw; background: #070509;
    }
    .screen {
        display: block; position: relative; overflow: hidden; height: 100%; border-radius: 13.6% / 6.65%;
        text-align: left; background: #100e11; font: 600 4cqw/1.2 system-ui, sans-serif;
    }
    .screen::after {
        content: ''; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(125deg, #ffffff17, #ffffff02 33%, transparent 35%, transparent 82%, #ffffff0c);
    }
    .status, .top, .categories, .row, .caption, .navigation { display: flex; align-items: center; }
    .status { height: 8cqw; padding: 1.5cqw 6.5cqw 0; justify-content: space-between; font-size: 3.3cqw; }
    .status::before {
        content: ''; position: absolute; left: 50%; top: 2.6cqw; width: 4cqw; height: 4cqw;
        transform: translateX(-50%); border-radius: 50%; background: radial-gradient(circle at 62% 35%, #23243a 4%, #050305 34%);
    }
    .status svg { width: 14cqw; }
    .top { height: 13cqw; font-size: 6.3cqw; padding: 0 4cqw; gap: 1.5cqw; font-weight: 750; }
    .top img { width: 7cqw; height: 7cqw; }
    .top svg { width: 5cqw; margin-left: auto; }
    .categories { height: 10cqw; padding: 0 3.5cqw; gap: 1.8cqw; font-size: 3.15cqw; white-space: nowrap; }
    .categories span { padding: 1.4cqw 3.3cqw; border: .32cqw solid #796d76; border-radius: 8cqw; }
    .categories:lang(es) span { padding-inline: 1.75cqw; }
    .feature {
        display: block; position: relative; margin: 2cqw 3.5cqw 0; height: 68cqw;
        border-radius: 4cqw; overflow: hidden; background: #0b2e52 url(/cinema/cover.webp) center/cover;
    }
    video { width: 100%; height: 100%; object-fit: cover; display: block; }
    .feature::after { content: ''; position: absolute; inset: 0; background: linear-gradient(transparent 45%, #070510e6); }
    .caption { position: absolute; z-index: 1; bottom: 8cqw; left: 4cqw; right: 4cqw; gap: 2cqw; justify-content: space-between; }
    .caption strong { font-size: 6cqw; letter-spacing: -.04em; text-shadow: 0 1px 5px #0008; }
    .caption svg { width: 10cqw; padding: 2cqw; border-radius: 50%; background: #ffffff40; flex: none; }
    .track { position: absolute; z-index: 1; inset: auto 4cqw 4cqw; background: #ffffff75; height: .9cqw; border-radius: 1cqw; }
    .track span { display: block; height: 100%; background: #ff553e; transform-origin: 0; transition: transform .22s linear; }
    .row { height: 12cqw; padding: 1.6cqw 3.5cqw 0; gap: 2cqw; font-weight: 750; font-size: 4.45cqw; }
    b { background: #ed2b41; font-size: 2.35cqw; padding: 1cqw; border-radius: .9cqw; }
    .posters { display: flex; width: max-content; animation: scroll 27s linear infinite; }
    .posters.reverse { animation-direction: reverse; animation-duration: 30s; }
    .poster {
        position: relative; width: 27cqw; height: 36cqw; margin-left: 1.5cqw; border-radius: 1.7cqw;
        background-image: url(/cinema/films.webp); background-size: 402% 201%;
    }
    .poster b { position: absolute; left: 1.25cqw; bottom: 1.25cqw; font-size: 3.6cqw; padding: .9cqw 1.45cqw; }
    .poster.ocean { background-image: url(/cinema/cover.webp); background-size: cover; }
    .poster.sky { background-image: url(/cinema/balloon.webp); background-size: cover; }
    @keyframes scroll { to { transform: translateX(-50%); } }
    .navigation {
        position: absolute; inset: auto 0 0; padding: 2.8cqw 0 5.6cqw; background: #191418; border-top: 1px solid #ffffff12;
        font-size: 2.9cqw; text-align: center; color: #bbb1b8;
    }
    .navigation span { width: 33.33%; }
    .navigation svg { display: block; width: 15cqw; height: 7cqw; padding: 1.1cqw; margin: 0 auto 1cqw; stroke: currentColor; stroke-width: 2; fill: none; }
    .navigation span:first-child { color: white; }
    .navigation span:first-child svg { background: #50232a; border-radius: 6cqw; }
    .navigation::after { content: ''; position: absolute; bottom: 1.6cqw; height: 1cqw; background: white; border-radius: 1cqw; inset-inline: 33%; }
    @media (prefers-reduced-motion: reduce) {
        .phone, .track span { transition: none; }
    }
</style>
