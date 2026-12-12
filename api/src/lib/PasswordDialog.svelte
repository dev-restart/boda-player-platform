<script lang="ts">
    import { enhance } from '$app/forms';
    import type { SubmitFunction } from '@sveltejs/kit';
    import * as Dialog from '$lib/components/ui/dialog';
    import { Button } from '$lib/components/ui/button';
    import { Input } from '$lib/components/ui/input';
    import Eye from '@lucide/svelte/icons/eye';
    import EyeOff from '@lucide/svelte/icons/eye-off';

    let { dirty, close }: { dirty: boolean; close: () => void } = $props();
    let pending = $state(false);
    let warning = $state('');
    let visible = $state(false);

    const submit: SubmitFunction = ({ cancel, formElement }) => {
        if (pending || dirty) return cancel();
        warning = '';
        pending = true;
        visible = false;
        return async ({ result, update }) => {
            if (result.type === 'redirect') {
                formElement.reset();
                await update();
                return;
            }
            pending = false;
            warning = result.type === 'failure' && result.data?.message
                ? String(result.data.message) : '변경 결과를 확인하지 못했습니다. 네트워크 연결을 확인해 주세요.';
        };
    };
</script>

<Dialog.Root open onOpenChange={(open) => { if (!open && !pending) close(); }}>
    <Dialog.Content class="max-h-[90dvh] overflow-y-auto" showCloseButton={!pending}>
        <Dialog.Header>
            <Dialog.Title>관리자 비밀번호 변경</Dialog.Title>
            <Dialog.Description>비밀번호를 바꾸면 이 기기를 포함한 모든 기기에서 로그아웃됩니다.</Dialog.Description>
        </Dialog.Header>
        {#if dirty}
            <p class="warning" role="alert">저장하지 않은 변경 사항이 있습니다. 먼저 편집 화면에서 초안을 저장한 뒤 비밀번호를 변경해 주세요.</p>
            <Dialog.Footer><Button onclick={close}>편집으로 돌아가기</Button></Dialog.Footer>
        {:else}
            <form class="stack" method="POST" action="?/password" use:enhance={submit} aria-busy={pending}>
                <label>현재 비밀번호
                    <Input type="password" name="currentPassword" autocomplete="current-password" required readonly={pending} />
                </label>
                <div class="grid gap-1.5">
                    <div class="title-bar">
                        <label for="new-password">새 비밀번호</label>
                        <Button type="button" variant="ghost" size="sm" class="h-7 text-xs" disabled={pending}
                            aria-pressed={visible} onclick={() => visible = !visible}>
                            {#if visible}<EyeOff />숨기기{:else}<Eye />새 비밀번호 보기{/if}
                        </Button>
                    </div>
                    <Input id="new-password" type={visible ? 'text' : 'password'} name="newPassword"
                        autocomplete="new-password" required readonly={pending} aria-describedby="password-help" />
                    <p class="muted" id="password-help">현재 비밀번호와 다르게 15~64자로 입력해 주세요.</p>
                </div>
                <label>새 비밀번호 확인
                    <Input type={visible ? 'text' : 'password'} name="confirmPassword" autocomplete="new-password" required readonly={pending} />
                </label>
                {#if warning}<p class="warning" role="alert">{warning}</p>{/if}
                <Dialog.Footer class="mt-2">
                    <Button type="button" variant="outline" onclick={close} disabled={pending}>취소</Button>
                    <Button type="submit" disabled={pending}>{pending ? '변경 중…' : '비밀번호 변경'}</Button>
                </Dialog.Footer>
            </form>
        {/if}
    </Dialog.Content>
</Dialog.Root>
