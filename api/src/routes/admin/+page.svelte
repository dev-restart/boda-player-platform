<script lang="ts">
    import { enhance } from '$app/forms';
    import type { SubmitFunction } from '@sveltejs/kit';
    import WorkFields from '$lib/WorkFields.svelte';
    import type { Draft, Work } from '$lib/config';
    import type { PageProps } from './$types';

    let { data, form }: PageProps = $props();
    const initialDraft = () => structuredClone(data.draft);
    let draft: Draft = $state(initialDraft());
    let busy = $state(false);
    const blankWork = (): Work => ({ title: '', sourcePath: '', imagePath: '', description: '', category: '', year: '' });
    const lists = [
        { key: 'rankings', label: '인기 순위', limit: 10 },
        { key: 'recommendations', label: '추천 영상', limit: 20 }
    ] as const;
    const publishedLabel = $derived(data.publishedAt
        ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(data.publishedAt))
        : '게시한 편성 없음');

    function move<T>(items: T[], index: number, direction: number) {
        const next = index + direction;
        if (next >= 0 && next < items.length) [items[index], items[next]] = [items[next], items[index]];
    }
    function submit(resetDraft: boolean): SubmitFunction {
        return ({ cancel }) => {
            if (busy) { cancel(); return; }
            busy = true;
            return async ({ result, update }) => {
                try {
                    await update();
                    if (resetDraft && result.type === 'success') draft = structuredClone(data.draft);
                } finally { busy = false; }
            };
        };
    }
</script>

<svelte:head><title>Boda 운영</title></svelte:head>

<header class="top">
    <div class="brand"><span class="brand-mark" aria-hidden="true">B</span> Boda 운영</div>
    <form method="POST" action="?/logout"><button>로그아웃</button></form>
</header>

<main class="shell">
    <header class="heading">
        <div><h1>앱 편성</h1><p class="muted">최근 게시 {publishedLabel}</p></div>
        <nav aria-label="편성 항목"><a href="#home">홈 편성</a><a href="#ad">광고</a><a href="#release">APK</a></nav>
    </header>

    {#if form?.message}<p class="feedback" role="status">{form.message}</p>{/if}

    <form class="panel media" method="POST" action="?/image" enctype="multipart/form-data" use:enhance={submit(false)}>
        <div><h2>이미지 등록</h2><p class="muted">등록한 이미지는 포스터와 광고 배너에서 선택할 수 있습니다.</p></div>
        <label>이미지 파일 <input type="file" name="image" accept="image/png,image/jpeg,image/webp" required /></label>
        <button disabled={busy}>이미지 등록</button>
    </form>

    <form class="editor stack" method="POST" action="?/save" use:enhance={submit(true)}>
        <input type="hidden" name="draftVersion" value={data.draftVersion} />
        <input type="hidden" name="config" value={JSON.stringify(draft)} />

        <section id="home" class="panel stack">
            <h2>홈 편성</h2>
            <div class="subheading">
                <h3>대표 영상</h3>
                <button type="button" onclick={() => draft.home.featured = draft.home.featured ? null : blankWork()}>
                    {draft.home.featured ? '대표 영상 해제' : '대표 영상 추가'}
                </button>
            </div>
            {#if draft.home.featured}
                <WorkFields bind:work={draft.home.featured} images={data.images} />
            {:else}
                <p class="muted">홈 맨 위에 크게 보여줄 작품을 선택하세요.</p>
            {/if}

            {#each lists as list (list.key)}
                {@const entries = draft.home[list.key]}
                <div class="subheading divider">
                    <h3>{list.label} ({entries.length}/{list.limit})</h3>
                    <button type="button" disabled={entries.length >= list.limit} onclick={() => entries.push(blankWork())}>작품 추가</button>
                </div>
                {#if list.key === 'rankings'}
                    <p class="muted">위에서부터 1위로 표시합니다. 개인 북마크와 이어보기는 각 기기에서 자동으로 채웁니다.</p>
                {:else if entries.length}
                    <label>추천 영역 이름 <input bind:value={draft.home.recommendationsTitle} maxlength="60" /></label>
                {/if}
                {#each entries as item, index (item)}
                    <div class="entry stack">
                        <div class="subheading">
                            <strong>{index + 1}. {item.title || list.label}</strong>
                            <div class="actions">
                                <button type="button" disabled={index === 0} onclick={() => move(entries, index, -1)}>위로</button>
                                <button type="button" disabled={index === entries.length - 1} onclick={() => move(entries, index, 1)}>아래로</button>
                                <button type="button" onclick={() => entries.splice(index, 1)}>제거</button>
                            </div>
                        </div>
                        <WorkFields bind:work={draft.home[list.key][index]} images={data.images} />
                    </div>
                {/each}
            {/each}

            <div class="subheading divider">
                <h3>추가 섹션</h3>
                <button type="button" disabled={draft.home.rows.length >= 12} onclick={() => draft.home.rows.push({ title: '', items: [blankWork()] })}>섹션 추가</button>
            </div>
            {#each draft.home.rows as row, index (row)}
                <div class="entry stack">
                    <div class="subheading">
                        <h3>{row.title || '새 섹션'}</h3>
                        <div class="actions">
                            <button type="button" disabled={index === 0} onclick={() => move(draft.home.rows, index, -1)}>섹션 위로</button>
                            <button type="button" disabled={index === draft.home.rows.length - 1} onclick={() => move(draft.home.rows, index, 1)}>섹션 아래로</button>
                            <button type="button" onclick={() => draft.home.rows.splice(index, 1)}>섹션 제거</button>
                        </div>
                    </div>
                    <label>섹션 이름 <input bind:value={row.title} maxlength="60" required /></label>
                    {#each row.items as work, position (work)}
                        <div class="entry stack">
                            <div class="subheading">
                                <strong>{position + 1}. {work.title || '섹션 작품'}</strong>
                                <div class="actions">
                                    <button type="button" disabled={position === 0} onclick={() => move(row.items, position, -1)}>위로</button>
                                    <button type="button" disabled={position === row.items.length - 1} onclick={() => move(row.items, position, 1)}>아래로</button>
                                    <button type="button" onclick={() => row.items.splice(position, 1)}>제거</button>
                                </div>
                            </div>
                            <WorkFields bind:work={row.items[position]} images={data.images} />
                        </div>
                    {/each}
                    <div class="actions"><button type="button" disabled={row.items.length >= 30} onclick={() => row.items.push(blankWork())}>작품 추가</button></div>
                </div>
            {/each}
        </section>

        <section id="ad" class="panel stack">
            <h2>재생 전 광고</h2>
            <div class="two">
                <label>광고 사용 여부
                    <select bind:value={draft.ad.mode}>
                        <option value="always">사용 · 매 영상 시작 시</option>
                        <option value="off">사용 안 함</option>
                        {#if draft.ad.mode === 'cover_provider'}
                            <option value="cover_provider">기존 설정 · 원본 광고가 나올 때만</option>
                        {/if}
                    </select>
                </label>
                <label>배너 이미지
                    <select bind:value={draft.ad.imagePath} disabled={draft.ad.mode === 'off'}>
                        <option value="">Boda 기본 배너</option>
                        {#if draft.ad.imagePath && !data.images.some((image) => image.path === draft.ad.imagePath)}
                            <option value={draft.ad.imagePath}>현재 이미지</option>
                        {/if}
                        {#each data.images as image (image.path)}<option value={image.path}>{image.name}</option>{/each}
                    </select>
                </label>
            </div>
            {#if draft.ad.mode === 'off'}
                <p class="muted">Boda 광고를 표시하지 않습니다. 원본 플레이어의 광고는 그대로 재생됩니다.</p>
            {:else}
                <p class="muted">선택한 배너를 불러올 수 없으면 앱에 내장된 Boda 기본 배너를 표시합니다.</p>
                <img class="ad-preview" src={draft.ad.imagePath || '/boda-banner.webp'} alt="재생 전 배너 미리보기" />
            {/if}
        </section>

        <section id="release" class="panel stack">
            <h2>APK 배포</h2>
            <label>공개할 버전
                <select bind:value={draft.releaseId}>
                    <option value="">다운로드 게시 안 함</option>
                    {#each data.releases as release (release.id)}
                        <option value={release.id}>{release.versionName} ({release.versionCode})</option>
                    {/each}
                </select>
            </label>
            {#if data.releases.length === 0}<p class="muted">등록된 배포 APK가 없습니다. 배포 서명한 APK를 등록하면 여기에서 선택할 수 있습니다.</p>{/if}
        </section>

        <footer class="publish-bar">
            <button name="intent" value="draft" disabled={busy}>초안 저장</button>
            <button class="primary" name="intent" value="publish" disabled={busy}>앱에 게시</button>
        </footer>
    </form>
</main>

<style>
    .top { padding: 1rem max(1rem, calc((100vw - 1010px) / 2)); border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
    .shell { width: min(calc(100% - 2rem), 1010px); margin: 1.8rem auto 2rem; display: grid; gap: 1rem; }
    .heading, .subheading { display: flex; justify-content: space-between; align-items: center; gap: .8rem; flex-wrap: wrap; }
    .heading h1 { font-size: clamp(1.85rem, 5vw, 2.5rem); letter-spacing: -.065em; margin-bottom: .3rem; }
    nav { display: flex; gap: 1rem; flex-wrap: wrap; }
    nav a { text-decoration-thickness: 1px; text-underline-offset: .25rem; }
    h2 { letter-spacing: -.045em; font-size: 1.23rem; }
    h3 { font-size: 1rem; }
    .media { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; gap: .85rem; align-items: end; }
    .media h2 { margin-bottom: .3rem; }
    .entry { border: 1px solid var(--line); border-radius: .65rem; padding: .85rem; }
    .divider { border-top: 1px solid var(--line); padding-top: .85rem; margin-top: .2rem; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: .7rem; }
    .ad-preview { width: min(100%, 440px); max-height: 220px; object-fit: contain; object-position: left center; border-radius: .45rem; }
    .publish-bar { position: sticky; bottom: 0; z-index: 2; display: flex; justify-content: flex-end; gap: .65rem; padding: .75rem 0; background: var(--panel); border-top: 1px solid var(--line); }
    @media (max-width: 720px) { .media, .two { grid-template-columns: 1fr; } }
</style>
