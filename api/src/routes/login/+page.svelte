<script lang="ts">
    import type { PageProps } from './$types';
    let { form }: PageProps = $props();
</script>

<svelte:head><title>Boda 운영 로그인</title></svelte:head>

<main>
    <section class="panel stack">
        <div class="brand"><span class="brand-mark" aria-hidden="true">B</span> Boda</div>
        <div class="stack intro">
            <h1>운영자 로그인</h1>
            <p class="muted">홈 편성과 재생 전 광고를 관리합니다.</p>
        </div>
        {#if form?.message}<p class="feedback" role="alert">{form.message}</p>{/if}
        <form class="stack" method="POST">
            <label>아이디<input name="username" autocomplete="username" value={form?.username ?? ''} maxlength="80" required /></label>
            <label>비밀번호<input name="password" type="password" autocomplete="current-password" required /></label>
            <button class="primary">로그인</button>
        </form>
    </section>
</main>

<style>
    main { min-height: 100svh; display: grid; place-items: center; padding: 1rem; }
    section { width: min(100%, 420px); padding: clamp(1.4rem, 5vw, 2rem); }
    .intro { gap: .35rem; margin-top: .4rem; }
    h1 { font-size: 1.65rem; letter-spacing: -.05em; }
</style>
