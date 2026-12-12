<script lang="ts">
    import * as Sidebar from '$lib/components/ui/sidebar';
    import PanelsTopLeft from '@lucide/svelte/icons/panels-top-left';
    import MonitorPlay from '@lucide/svelte/icons/monitor-play';
    import Images from '@lucide/svelte/icons/images';
    import Activity from '@lucide/svelte/icons/activity';
    import Chart from '@lucide/svelte/icons/chart-no-axes-combined';
    import Users from '@lucide/svelte/icons/users';
    import Films from '@lucide/svelte/icons/clapperboard';
    import Click from '@lucide/svelte/icons/mouse-pointer-click';
    import Alert from '@lucide/svelte/icons/triangle-alert';
    import Package from '@lucide/svelte/icons/package';
    import ExternalLink from '@lucide/svelte/icons/external-link';
    import LogOut from '@lucide/svelte/icons/log-out';
    import KeyRound from '@lucide/svelte/icons/key-round';
    import PasswordDialog from '$lib/PasswordDialog.svelte';
    import { menu, type PageName } from '$lib/editor';

    let { active, navigate, dirty }: { active: PageName; navigate: (name: PageName) => void; dirty: boolean } = $props();
    const sidebar = Sidebar.useSidebar();
    let passwordOpen = $state(false);
    const groups = [
        { label: '통계', items: [{ name:'dashboard', Icon:Chart }, { name:'audience', Icon:Users },
            { name:'viewing', Icon:Films }, { name:'campaigns', Icon:Click }, { name:'incidents', Icon:Alert }] },
        { label: '콘텐츠 관리', items: [{ name: 'home', Icon: PanelsTopLeft }, { name: 'ad', Icon: MonitorPlay }, { name: 'media', Icon: Images }] },
        { label: '앱 관리', items: [{ name: 'release', Icon: Package }, { name: 'status', Icon: Activity }] }
    ] as const;

    function select(name: PageName) {
        navigate(name);
        sidebar.setOpenMobile(false);
    }
</script>

<Sidebar.Root collapsible="icon">
    <Sidebar.Header class="h-17 justify-center px-4 group-data-[collapsible=icon]:px-2">
        <button class="flex items-center gap-3 text-left" onclick={() => select('dashboard')} aria-label="Boda 대시보드">
            <img src="/boda-tv.webp" class="size-10 rounded-xl group-data-[collapsible=icon]:size-8" alt="" />
            <span class="flex flex-col group-data-[collapsible=icon]:hidden">
                <strong class="text-xl leading-6 tracking-tight">Boda</strong>
                <span class="text-muted-foreground text-xs">관리자 센터</span>
            </span>
        </button>
    </Sidebar.Header>
    <Sidebar.Content class="gap-2">
        {#each groups as group (group.label)}
            <Sidebar.Group class="px-3 group-data-[collapsible=icon]:px-2">
                <Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>
                <Sidebar.Menu>
                    {#each group.items as item (item.name)}
                        <Sidebar.MenuItem>
                            <Sidebar.MenuButton class="h-10 gap-3 rounded-lg px-3 data-active:font-bold [&_svg]:size-4.5" tooltipContent={menu[item.name]}
                                isActive={active === item.name} aria-current={active === item.name ? 'page' : undefined}
                                onclick={() => select(item.name)}>
                                <item.Icon /><span>{menu[item.name]}</span>
                            </Sidebar.MenuButton>
                        </Sidebar.MenuItem>
                    {/each}
                </Sidebar.Menu>
            </Sidebar.Group>
        {/each}
    </Sidebar.Content>
    <Sidebar.Footer class="border-t py-4">
        <Sidebar.Menu>
            <Sidebar.MenuItem>
                <Sidebar.MenuButton tooltipContent="게시된 설정" class="h-10">
                    {#snippet child({ props })}
                        <a {...props} href="/v1/app-config" target="_blank" rel="noreferrer"><ExternalLink /><span>게시된 설정</span></a>
                    {/snippet}
                </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
                <Sidebar.MenuButton class="h-10" tooltipContent="비밀번호 변경" aria-haspopup="dialog"
                    onclick={() => { sidebar.setOpenMobile(false); passwordOpen = true; }}>
                    <KeyRound /><span>비밀번호 변경</span>
                </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
                <form method="POST" action="?/logout" onsubmit={(e) => { if (dirty && !confirm('저장하지 않은 변경사항이 있어요. 로그아웃할까요?')) e.preventDefault(); }}>
                    <Sidebar.MenuButton class="h-10" tooltipContent="로그아웃">
                        {#snippet child({ props })}
                            <button {...props} type="submit"><LogOut /><span>로그아웃</span></button>
                        {/snippet}
                    </Sidebar.MenuButton>
                </form>
            </Sidebar.MenuItem>
        </Sidebar.Menu>
    </Sidebar.Footer>
    <Sidebar.Rail />
</Sidebar.Root>

{#if passwordOpen}
    <PasswordDialog {dirty} close={() => passwordOpen = false} />
{/if}
