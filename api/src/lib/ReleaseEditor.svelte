<script lang="ts">
    import type { ReleaseOption } from './config';
    import Package from '@lucide/svelte/icons/package';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import Upload from '@lucide/svelte/icons/upload';
    let { releases, selected = $bindable(), current, canImport, upload, pending }: {
        releases: ReleaseOption[]; selected: string; current?: string; canImport: boolean;
        upload: (form: HTMLFormElement) => Promise<void>; pending: boolean
    } = $props();
</script>

<section id="release" class="stack">
    <div class="mb-2">
        <h1>APK 배포</h1>
        <p class="muted mt-1">서명 APK를 등록하고 버전을 선택한 뒤 ‘앱에 게시’에서 확정하세요. 사용자는 앱 설정에서 업데이트를 받아 설치할 수 있습니다.</p>
    </div>
    {#if canImport}
        <form class="panel stack" action="?/apk" method="POST" enctype="multipart/form-data"
            onsubmit={(e) => { e.preventDefault(); void upload(e.currentTarget); }}>
            <div>
                <h2>새 버전 등록</h2>
                <p class="muted mt-1">이 PC에서 패키지와 배포 서명을 검증합니다. 기존보다 높은 빌드 번호만 등록할 수 있습니다.</p>
            </div>
            <div class="grid min-w-0 items-end gap-3 lg:grid-cols-[1fr_1fr_auto]">
                <label class="min-w-0">서명 APK · 최대 32 MB
                    <Input type="file" accept=".apk" required name="apk" />
                </label>
                <label class="min-w-0">업데이트 내용
                    <Input name="notes" maxlength={1000} placeholder="변경 사항을 입력하세요" />
                </label>
                <Button type="submit" disabled={pending}><Upload />{pending ? '처리 중…' : '검증 후 등록'}</Button>
            </div>
            <p class="muted">등록만으로는 배포되지 않습니다. 아래에서 버전을 선택하고 ‘앱에 게시’를 누르세요.</p>
        </form>
    {:else}
        <details class="panel">
            <summary class="cursor-pointer font-semibold">새 버전 등록 방법</summary>
            <p class="muted my-2">Android SDK가 설치된 빌드 PC에서 배포용 서명 APK를 준비하세요. 로컬 관리자에서 파일을 등록하거나 프로젝트 루트에서 다음 명령을 실행하세요.</p>
            <code class="block break-all rounded-md bg-muted p-3 text-xs">pnpm --dir api release:import ../android/app/build/outputs/apk/release/Boda-release.apk "업데이트 내용"</code>
            <p class="muted mt-2">등록할 DB와 배포 인증서를 먼저 확인하세요. 등록 후 새로고침하여 버전을 선택하고 게시합니다.</p>
        </details>
    {/if}
    <div class="title-bar mt-2">
        <h2>배포 버전 선택</h2>
        {#if current}<a class="text-sm font-semibold text-primary underline" download href={current}>게시 중인 APK 다운로드</a>{/if}
    </div>
    {#if !releases.length}
        <div class="panel stack place-items-center py-12 text-center">
            <Package size={36} class="text-muted-foreground" />
            <h2>등록된 APK가 없습니다</h2>
            <p class="muted">서명 APK를 등록하면 이곳에서 선택할 수 있어요.</p>
        </div>
    {/if}
    {#each releases as release (release.id)}
        <div class="panel has-checked:border-primary has-checked:bg-accent/30">
            <label class="block cursor-pointer">
            <span class="actions">
                <input type="radio" name="release" value={release.id} bind:group={selected} class="size-4 accent-primary" />
                <strong class="text-base">Boda {release.versionName}</strong>
                {#if current === release.apkPath}<span class="tag">현재 게시 중</span>{/if}
                <span class="muted ml-auto">빌드 {release.versionCode} · {(release.sizeBytes / 1048576).toFixed(1)} MB</span>
            </span>
            {#if release.notes}<span class="mt-2 block whitespace-pre-wrap break-words">{release.notes}</span>{/if}
            </label>
            <details class="muted mt-2">
                <summary class="cursor-pointer text-xs">SHA-256 확인</summary>
                <code class="break-all text-xs">{release.sha256}</code>
            </details>
        </div>
    {/each}
    <label class="panel flex cursor-pointer items-center gap-3">
        <input type="radio" name="release" value="" bind:group={selected} class="size-4 accent-primary" />
        다운로드 게시 안 함
    </label>
    {#if !selected && current}<p class="warning">이대로 게시하면 홈페이지에서 APK를 다운로드할 수 없습니다.</p>{/if}
</section>
