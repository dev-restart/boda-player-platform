<script lang="ts">
    import { onMount } from 'svelte';
    import { Button } from '$lib/components/ui/button';
    import Refresh from '@lucide/svelte/icons/refresh-cw';
    import type { SourceStatus } from './catalog';

    let { origin, visible, ready }: { origin: string; visible: boolean; ready: () => void } = $props();
    let status = $state<SourceStatus>();
    let loading = $state(false);
    let failed = $state(false);
    const labels = { online: '정상 연결', maintenance: '점검 중', unstable: '연결 불안정' };
    async function check(force = false) {
        if (loading) return;
        loading = true;
        try {
            const response = await fetch(location.pathname + '/status' + (force ? '?refresh' : ''), { cache: 'no-store' });
            if (!response.ok) throw new Error();
            status = await response.json();
            if (status?.status === 'online') ready();
            failed = false;
        } catch { failed = true; }
        finally { loading = false; }
    }
    onMount(() => {
        void check();
        const timer = setInterval(() => { if (!document.hidden) void check(); }, 30000);
        return () => clearInterval(timer);
    });
</script>

{#if !visible && (failed || status && status.status !== 'online')}
    <div role="status" class="warning title-bar mb-4">
        <span>{failed ? '서버 상태를 확인하지 못했습니다.' : status?.status === 'maintenance' ? '작품 서버 점검 중입니다.' : '작품 서버 연결이 불안정합니다.'} 잠시 기다려 주세요. 자동으로 다시 확인합니다.</span>
        <Button variant="outline" size="sm" disabled={loading} onclick={() => check(true)}>다시 확인</Button>
    </div>
{/if}
{#if visible}
<section class="stack">
    <div><h1>서버 연결</h1><p class="muted mt-1">앱과 관리자가 이용하는 작품 목록 서버를 확인합니다.</p></div>
    <div class="panel stack">
        <div class="title-bar"><h2>작품 서버</h2>
            <Button variant="outline" disabled={loading} onclick={() => check(true)}><Refresh />{loading ? '확인 중…' : '지금 확인'}</Button>
        </div>
        <div class="actions">
            <span role="status" class={['tag',status?.status === 'online' && !failed ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900']}>
                {failed ? '상태 확인 실패' : status ? labels[status.status] : '확인 중'}
            </span>
            <strong>{origin || '주소 설정 오류'}</strong>
        </div>
        {#if status && !failed}<p class="muted">마지막 확인 · {new Date(status.checkedAt).toLocaleString('ko-KR', {timeZone:'Asia/Seoul'})} (한국 시간)</p>{/if}
        <p class="muted">30초마다 실제 홈 목록이 열리는지 확인합니다. 개별 영상의 재생 여부는 앱에서 따로 확인합니다.</p>
    </div>
    <div class="panel stack">
        <h2>서버 주소 변경</h2>
        <p>Vercel 프로젝트의 Settings → Environment Variables에서 <code>BODA_SOURCE_ORIGIN</code>에 HTTPS 주소를 입력하고 다시 배포하세요.</p>
        <p class="muted">경로를 제외한 도메인까지만 입력하세요. 변경 후 이 화면에서 정상 연결을 확인하세요. 새 버전의 앱은 실행 중에도 주소를 갱신합니다.</p>
        <h3>점검 안내</h3>
        <p class="muted">응답이 없거나 홈을 읽지 못하면 연결 불안정 안내가 표시됩니다. 계획된 점검은 <code>BODA_SOURCE_MAINTENANCE</code>를 1로 설정하고 다시 배포하세요. 점검이 끝나면 0으로 되돌려 배포합니다.</p>
    </div>
</section>
{/if}
