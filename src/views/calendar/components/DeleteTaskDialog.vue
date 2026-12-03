<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Task } from '@/types/task'

defineProps<{ task: Task }>()
const emit = defineEmits<{ cancel: []; confirm: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
function cancel(): void { emit('cancel') }
function cycleFocus(event: KeyboardEvent): void {
  const buttons = [...(dialog.value?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
  const current = buttons.findIndex(button => button === document.activeElement)
  buttons[(current + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus()
}
onMounted(() => {
  dialog.value?.showModal()
  cancelButton.value?.focus()
})
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="delete-task-dialog" aria-labelledby="delete-task-question" aria-describedby="delete-task-detail"
      @cancel.prevent="cancel" @keydown.tab.prevent="cycleFocus">
      <header class="delete-window-bar">
        <span>Message from webpage</span>
        <button type="button" class="delete-window-close" aria-label="关闭删除确认" @click="cancel">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </header>
      <section class="delete-window-body">
        <svg class="delete-window-symbol" viewBox="0 0 64 64" aria-hidden="true">
          <defs><linearGradient id="delete-warning-yellow" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffba2" /><stop offset=".45" stop-color="#fff000" /><stop offset="1" stop-color="#efbd00" /></linearGradient></defs>
          <path d="M28 7c2-4 6-4 8 0l25 46c2 4 0 7-5 7H8c-5 0-7-3-5-7Z" fill="url(#delete-warning-yellow)" stroke="#b49b20" stroke-width="2" stroke-linejoin="round" />
          <path d="M32 21v18" stroke="#171717" stroke-width="7" stroke-linecap="round" />
          <circle cx="32" cy="49" r="4" fill="#171717" />
        </svg>
        <div class="delete-window-copy">
          <h2 id="delete-task-question">确定删除任务？</h2>
          <p class="delete-task-name">{{ task.title }}</p>
          <p id="delete-task-detail">任务及其全部排期将被删除，无法撤销。</p>
        </div>
      </section>
      <footer class="delete-window-actions">
        <button ref="cancelButton" type="button" autofocus @click="cancel">取消</button>
        <button type="button" class="delete-window-confirm" @click="emit('confirm')">确定删除</button>
      </footer>
    </dialog>
  </Teleport>
</template>

<style scoped>
.delete-task-dialog { box-sizing: border-box; width: min(440px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); margin: auto; padding: 0; overflow: auto; border: 3px solid #7a3a10; border-top-color: #e8590c; border-right-color: #7a3a10; border-bottom-color: #7a3a10; border-radius: 9px 9px 0 0; background: #eeedda; color: #171717; color-scheme: light; box-shadow: inset 1px 0 #f6c89a, inset -1px -1px #f0b27a, 2px 3px 0 #12295740; font-family: Tahoma, 'Microsoft YaHei', sans-serif; }
.delete-task-dialog::backdrop { background: #23334433; }
:global(body:has(.delete-task-dialog[open])) { overflow: hidden; }
.delete-window-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 46px; box-sizing: border-box; padding: 5px 7px 7px 10px; background: linear-gradient(#ea6a1f 0%, #e8590c 12%, #c2410c 48%, #b7410e 85%, #8a4b1f 100%); border-bottom: 2px solid #c2410c; color: #fff; font-size: 20px; line-height: 26px; font-weight: 700; text-shadow: 1px 2px #6b3410; }
.delete-window-close { display: grid; place-items: center; flex: none; width: 32px; height: 34px; padding: 0; border: 2px solid #ffe6d6; border-radius: 5px; background: linear-gradient(135deg, #ffb58e, #ef7045 35%, #d5411a 75%, #c83110); box-shadow: inset 1px 1px #ffc4a8, inset -1px -1px #a73719, 0 0 1px 1px #8a4b1f; color: #fff; cursor: pointer; }
.delete-window-close svg { width: 25px; height: 25px; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; }
.delete-window-body { display: flex; align-items: flex-start; gap: 24px; padding: 26px 22px 24px; }
.delete-window-symbol { flex: none; width: 56px; height: 56px; filter: drop-shadow(2px 2px 1px #655f5370); }
.delete-window-copy { min-width: 0; }
.delete-window-copy h2 { margin: 2px 0 12px; color: #171717; font-size: 18px; line-height: 26px; font-weight: 500; }
.delete-window-copy p { margin: 0; overflow-wrap: anywhere; }
.delete-task-name { max-height: 100px; overflow: auto; color: #252525; font-size: 14px; line-height: 22px; }
#delete-task-detail { margin-top: 8px; color: #5b594f; font-size: 12px; line-height: 20px; }
.delete-window-actions { display: flex; justify-content: center; gap: 20px; padding: 0 20px 26px; }
.delete-window-actions button { min-width: 110px; min-height: 36px; padding: 4px 16px; border: 1px solid #8a4b1f; border-radius: 4px; background: linear-gradient(#fff, #f5f7f2 55%, #e3e8e7); box-shadow: inset 0 0 0 2px #e6c8ac, inset 0 0 0 3px #fff, 0 1px 2px #7e807c; color: #171717; font: inherit; font-size: 14px; cursor: pointer; }
.delete-window-actions button:hover { box-shadow: inset 0 0 0 2px #edc36c, inset 0 0 0 3px #fff, 0 1px 2px #7e807c; }
.delete-window-actions button:active { background: #e8ded6; box-shadow: inset 1px 2px 3px #8c7a6c; }
.delete-window-close:active { background: #c84321; box-shadow: inset 1px 2px 3px #8f301a; }
.delete-task-dialog button:focus-visible { outline: 1px dashed #242424; outline-offset: -5px; }
@media (max-width: 420px) { .delete-window-bar { font-size: 17px; gap: 8px; } .delete-window-body { gap: 16px; padding: 24px 14px; } .delete-window-symbol { width: 44px; height: 48px; } .delete-window-actions { gap: 16px; padding: 0 12px 24px; } }
</style>
