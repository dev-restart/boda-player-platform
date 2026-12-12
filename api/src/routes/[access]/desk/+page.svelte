<script lang="ts">
    import { deserialize } from '$app/forms';
    import { invalidateAll } from '$app/navigation';
    import * as Sidebar from '$lib/components/ui/sidebar';
    import * as Dialog from '$lib/components/ui/dialog';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import { Separator } from '$lib/components/ui/separator';
    import AppSidebar from '$lib/components/app-sidebar.svelte';
    import Connection from '$lib/Connection.svelte';
    import Statistics from '$lib/Statistics.svelte';
    import { reports, type Report } from '$lib/stats';
    import HomeEditor from '$lib/HomeEditor.svelte';
    import AdEditor from '$lib/AdEditor.svelte';
    import ReleaseEditor from '$lib/ReleaseEditor.svelte';
    import { enabled, featuredWorks, hero, menu, type PageName } from '$lib/editor';
    import type { Ad, AssetOption, Home } from '$lib/config';
    import Save from '@lucide/svelte/icons/save';
    import Send from '@lucide/svelte/icons/send';
    import Undo2 from '@lucide/svelte/icons/undo-2';
    import Upload from '@lucide/svelte/icons/upload';
    import Check from '@lucide/svelte/icons/check';
    import ChevronRight from '@lucide/svelte/icons/chevron-right';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    function initial() {
        const draft = structuredClone(data.draft);
        draft.ad.selection ??= 'random';
        draft.ad.banners ??= [];
        draft.ad.imagePath ??= '';
        return { draft, version: data.draftVersion, saved: JSON.stringify(draft), images: data.images.slice() };
    }
    let workspace = $state(initial());
    let editor = $state<HomeEditor>();
    let current = $state<PageName>('dashboard');
    const statsPage = $derived(Object.hasOwn(reports,current) ? current as Report : null);
    let pending = $state(false);
    let message = $state('');
    let warning = $state('');
    let confirm = $state<'publish' | 'reset' | null>(null);
    let filter = $state('');
    const draft = $derived(workspace.draft);
    const dirty = $derived(JSON.stringify(draft) !== workspace.saved);
    const publishedLabel = $derived(data.publishedAt ? new Intl.DateTimeFormat('ko-KR', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul'
    }).format(new Date(data.publishedAt)) + ' 게시' : '게시 내역 없음');
    const release = $derived(data.releases.find((item) => item.id === draft.releaseId));
    const matching = $derived(workspace.images.filter(image => image.name.toLowerCase().includes(filter.trim().toLowerCase())));

    function describeHome(home: Home | undefined) {
        if (!home || !enabled(home)) return '자동 편성';
        const ranking = home.rankingPeriod === 'day' ? '최근 24시간' : home.rankingPeriod === 'week' ? '최근 7일' : `직접 정렬 ${home.rankings.length}편`;
        return `대표 ${featuredWorks(home).length || 1}편${home.featuredAd?.active ? " + 홈 광고" : ""} · ${hero(home)?.title ?? '없음'} / 인기 순위 ${ranking} / 추천 ${home.recommendations.length}편 / 섹션 ${home.rows.length}개`;
    }
    function describeAd(ad: Ad | undefined) {
        if (ad?.mode === 'off') return '사용 안 함';
        const count = ad?.banners?.filter((b) => b.active).length ?? 0;
        return count ? (ad?.selection === 'first' ? '첫 광고 고정' : '무작위 재생') + ' · 활성 ' + count + '개' : '기본 배너';
    }
    function navigate(page: PageName) {
        current = page;
        message = warning = '';
        window.scrollTo(0,0);
    }
    function report(text: string) {
        warning = text;
        window.scrollTo(0,0);
    }
    function validate() {
        const promo = draft.home.featuredAd;
        if (promo?.active && ((!promo.imagePath && !promo.caption.trim()) || !promo.linkUrl.trim().startsWith('https://') || !URL.canParse(promo.linkUrl))) {
            navigate('home');
            report('홈 광고에 공통 이미지나 문구와 HTTPS 이동 주소를 입력하세요.');
            return false;
        }
        const row = draft.home.rows.find((r) => !r.items.length);
        if (row) { navigate('home'); report('‘' + row.title + '’에 작품을 추가하거나 비어 있는 섹션을 삭제해 주세요.'); return false; }
        for (const [index, banner] of (draft.ad.banners ?? []).entries()) {
            const url = banner.linkUrl.trim();
            if ((!banner.caption.trim() && !banner.imagePath) || (url && (!url.startsWith('https://') || !URL.canParse(url)))) {
                navigate('ad');
                report((index+1) + '번 광고에 ' + (!banner.caption.trim() && !banner.imagePath ? '공통 이미지 또는 문구를 등록하세요.' : '올바른 HTTPS 주소를 입력하세요.'));
                return false;
            }
        }
        return true;
    }

    async function submit(action: 'draft' | 'publish' | 'image' | 'apk', form: HTMLFormElement | undefined = undefined) {
        if (pending) return;
        confirm = null;
        message = warning = '';
        if (!form && !validate()) return;
        const body = new FormData(form);
        if (!form) {
            body.set('config', JSON.stringify(draft));
            body.set('intent', action);
            body.set('draftVersion', String(workspace.version));
        }
        pending = true;
        try {
            const response = await fetch(form ? '?/' + action : '?/save', {
                method: 'POST', body, headers: { accept: 'application/json', 'x-sveltekit-action': 'true' }
            });
            const result = deserialize(await response.text());
            if (result.type === 'redirect') return report('로그인이 만료됐습니다. 새 탭에서 다시 로그인한 후 저장하세요.');
            if (result.type === 'failure') return report(String(result.data?.message || '입력 내용을 확인해 주세요.'));
            if (result.type !== 'success') return report('저장하지 못했어요. 연결 상태와 로그인 정보를 확인해 주세요.');
            if (form && action === 'apk') {
                await invalidateAll();
                form.reset();
            } else if (form) {
                workspace.images.unshift(result.data?.asset as AssetOption);
                filter = '';
                form.reset();
            } else {
                const nextVersion = workspace.version + 1;
                await invalidateAll();
                if (data.draftVersion !== nextVersion) return report('저장 후 다른 편집이 있었습니다. 새로고침해 최신 내용을 확인하세요.');
                workspace = initial();
            }
            message = String(result.data?.message || '저장했습니다.');
            window.scrollTo(0,0);
        } catch { report('처리 결과를 확인하지 못했습니다. 네트워크 연결을 확인해 주세요.'); }
        finally { pending = false; }
    }
</script>

<svelte:head><title>{menu[current]} · Boda 관리자</title></svelte:head>
<svelte:window onbeforeunload={(e) => { if (dirty) { e.preventDefault(); e.returnValue = true; } }} />

<Sidebar.Provider style="--sidebar-width: 14rem; --sidebar-width-icon: 3.1rem;">
    <AppSidebar active={current} {navigate} {dirty} />
    <Sidebar.Inset class="min-w-0">
        <header class="sticky top-0 z-10 flex h-16 items-center justify-between gap-1 border-b bg-white/95 px-3 backdrop-blur-md sm:px-6">
            <div class="flex min-w-0 items-center gap-2 text-muted-foreground">
                <Sidebar.Trigger />
                <Separator orientation="vertical" class="mx-1 hidden data-vertical:h-4 data-vertical:self-auto sm:block" />
                <span class="hidden lg:inline">관리자</span><ChevronRight size={14} class="hidden lg:inline" />
                <strong class="hidden text-foreground sm:inline">{menu[current]}</strong>
            </div>
            {#if statsPage}
                <span class="muted">한국 시간 기준 · KST</span>
            {:else}
            <div class="flex items-center gap-1.5 sm:gap-2">
                <span class="hidden text-xs text-muted-foreground xl:inline">{publishedLabel}</span>
                {#if dirty}
                    <span class="text-xs font-semibold text-amber-700">변경됨</span>
                    <Button size="icon-sm" variant="ghost" aria-label="변경 취소" disabled={pending} onclick={() => confirm = 'reset'}><Undo2 /></Button>
                {/if}
                <Button disabled={pending || !dirty} variant="outline" onclick={() => submit('draft')}><Save class="hidden sm:block" />초안 저장</Button>
                <Button disabled={pending} onclick={() => { if (validate()) confirm = 'publish'; }}><Send class="hidden sm:block" />앱에 게시</Button>
            </div>
            {/if}
        </header>
        <div class="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-12 sm:px-7 lg:px-10 lg:pt-8">
            {#if warning}<div class="warning mb-4" role="alert">{warning}</div>{/if}
            {#if message}<div class="notice actions mb-4" role="status"><Check size={16} />{message}</div>{/if}
            <div inert={pending} aria-busy={pending}>
                <Connection origin={data.sourceOrigin} visible={current === 'status'} ready={() => editor?.retryHome()} />
                <div hidden={current !== 'home'}><HomeEditor bind:this={editor} origin={data.sourceOrigin} bind:home={workspace.draft.home} images={workspace.images} published={data.published?.home} /></div>
                {#if statsPage}
                    <Statistics page={statsPage} {navigate} feature={(work) => {
                        navigate('home');
                        const error = editor?.feature(work);
                        if (error) report(error);
                        else message = '대표 영상 초안에 추가했습니다. 노출 방식을 확인한 후 게시하세요.';
                    }} />
                {:else if current === 'ad'}
                    <AdEditor bind:ad={workspace.draft.ad} images={workspace.images} openMedia={() => navigate('media')} />
                {:else if current === 'media'}
                    <section class="stack">
                        <div class="mb-2">
                            <h1>이미지 보관함</h1>
                            <p class="muted mt-1">작품 포스터와 광고에 사용할 이미지를 업로드하세요. 편성에 넣고 게시하면 앱에 표시됩니다.</p>
                        </div>
                        <form class="panel flex flex-wrap items-end gap-3" method="POST" enctype="multipart/form-data" action="?/image"
                            onsubmit={(e) => { e.preventDefault(); void submit('image', e.currentTarget); }}>
                            <label class="min-w-0 flex-auto">이미지 파일 · PNG, JPEG, WebP (최대 4MB)
                                <Input type="file" name="image" accept="image/png,image/jpeg,image/webp" required />
                            </label>
                            <Button type="submit" disabled={pending}><Upload />이미지 등록</Button>
                        </form>
                        <div class="title-bar mt-4">
                            <h2>등록 이미지 <span class="muted">{matching.length}개</span></h2>
                            <Input type="search" placeholder="파일명 검색" aria-label="파일명 검색" class="max-w-56" bind:value={filter} />
                        </div>
                        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                            {#each matching as image (image.path)}
                                <a href={image.path} target="_blank" rel="noreferrer" class="min-w-0">
                                    <img loading="lazy" src={image.path} alt="" class="aspect-video w-full rounded-xl border bg-muted object-contain" />
                                    <span class="mt-2 block truncate" title={image.name}>{image.name}</span>
                                </a>
                            {/each}
                        </div>
                        {#if !matching.length}<p class="muted py-10 text-center">{filter ? '일치하는 파일이 없습니다.' : '아직 등록한 이미지가 없습니다.'}</p>{/if}
                    </section>
                {:else if current === 'release'}
                    <ReleaseEditor canImport={data.canImport} upload={(form) => submit('apk', form)} {pending}
                        releases={data.releases} bind:selected={workspace.draft.releaseId} current={data.published?.update?.apkPath} />
                {/if}
            </div>
        </div>
    </Sidebar.Inset>
</Sidebar.Provider>

{#if confirm}
    <Dialog.Root open onOpenChange={(open) => { if (!open) confirm = null; }}>
        <Dialog.Content class="max-h-[90dvh] overflow-auto sm:max-w-xl">
            {#if confirm === 'publish'}
                <Dialog.Title>앱에 게시할까요?</Dialog.Title>
                <Dialog.Description>홈, 재생 광고, APK 설정을 한 번에 게시합니다. 저장하지 않은 변경사항도 포함됩니다.</Dialog.Description>
                {#each [
                    ['홈 편성',describeHome(data.published?.home), describeHome(draft.home)],
                    ['재생 광고',describeAd(data.published?.playbackAd), describeAd(draft.ad)],
                    ['APK 배포',data.published?.update?.versionName ?? '다운로드 중지', release?.versionName ?? '다운로드 중지']
                ] as row (row[0])}
                    <div class="border-t pt-3">
                        <h3>{row[0]}</h3><p class="muted my-1">현재 · {row[1]}</p><p class="font-semibold text-primary">게시 후 · {row[2]}</p>
                    </div>
                {/each}
                {#if !release && data.published?.update}<p class="warning">APK 다운로드가 중지됩니다.</p>{/if}
            {:else}
                <Dialog.Title>저장 전 변경사항을 취소할까요?</Dialog.Title>
                <Dialog.Description>홈, 재생 광고, APK 설정이 마지막에 저장한 초안으로 돌아갑니다.</Dialog.Description>
            {/if}
            <Dialog.Footer>
                <Button variant="outline" onclick={() => confirm = null}>돌아가기</Button>
                {#if confirm === 'publish'}<Button onclick={() => submit('publish')}>게시 확정</Button>
                {:else}<Button onclick={() => { workspace.draft = JSON.parse(workspace.saved); confirm = null; message = warning = ''; }}>변경 취소</Button>{/if}
            </Dialog.Footer>
        </Dialog.Content>
    </Dialog.Root>
{/if}
