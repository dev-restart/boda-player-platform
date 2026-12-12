<script lang="ts">
    import type { PageProps } from './$types';
    import { page } from '$app/state';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    let { form }: PageProps = $props();
</script>

<svelte:head><title>Boda 운영 로그인</title></svelte:head>
<main class="grid min-h-svh place-items-center bg-sidebar p-4">
    <section class="panel w-full max-w-sm shadow-sm">
        <img src="/boda-tv.webp" alt="Boda" class="mb-4 size-14 rounded-xl" />
        <h1>Boda 관리자 로그인</h1>
        <p class="muted mt-1 mb-6">앱 홈과 재생 광고, 배포 버전을 관리합니다.</p>
        {#if page.url.searchParams.get('changed') === '1' && !form}
            <p class="notice mb-4" role="status">비밀번호가 변경됐습니다. 새 비밀번호로 로그인해 주세요.</p>
        {/if}
        <form class="stack" method="POST">
            <label>아이디<Input name="username" autocomplete="username" value={form?.username ?? ''} maxlength={80} required /></label>
            <label>비밀번호<Input name="password" type="password" autocomplete="current-password" required /></label>
            {#if form?.message}<p class="warning" role="alert">{form.message}</p>{/if}
            <Button type="submit" size="lg">로그인</Button>
        </form>
    </section>
</main>
