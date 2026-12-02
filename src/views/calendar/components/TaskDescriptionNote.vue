<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Task } from '@/types/task'
// 便签底图在公共 assets 下，原相对路径 ../assets 从 views/calendar/components 出发只到 views/calendar/assets
import notePaper from '@/assets/task_clicked_note.png'

const props = defineProps<{ task: Task }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const textRegion = ref<HTMLDivElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const description = computed(() => props.task.description?.trim() ? props.task.description : '暂无任务描述')
function close(): void { dialog.value?.close() }
function onBackdropClick(event: MouseEvent): void {
  if (event.target === dialog.value) close()
}
function cycleFocus(event: KeyboardEvent): void {
  const elements = [textRegion.value, closeButton.value].filter((element): element is HTMLDivElement | HTMLButtonElement => Boolean(element))
  const index = elements.findIndex((element) => element === document.activeElement)
  const next = (index + (event.shiftKey ? -1 : 1) + elements.length) % elements.length
  elements[next]?.focus({ preventScroll: true })
}
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="task-note-dialog" aria-labelledby="task-note-title"
      aria-describedby="task-note-description" @close="emit('close')" @click="onBackdropClick" @keydown.tab.prevent="cycleFocus">
      <article class="task-note">
        <img class="task-note__paper" :src="notePaper" alt="" aria-hidden="true" draggable="false" />
        <div ref="textRegion" class="task-note__text" role="region" aria-label="任务描述" tabindex="0">
          <h2 id="task-note-title">{{ task.title }}</h2>
          <p id="task-note-description" :class="{ 'task-note__empty': !task.description?.trim() }">{{ description }}</p>
        </div>
        <button ref="closeButton" type="button" class="task-note__close" aria-label="关闭任务描述" title="关闭" autofocus @click="close">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
        </button>
      </article>
    </dialog>
  </Teleport>
</template>

<style scoped>
.task-note-dialog { width: min(520px, calc(100vw - 24px), calc(100dvh - 24px)); max-width: none; max-height: none; margin: auto; padding: 0; border: 0; background: transparent; color: #242424; overflow: visible; color-scheme: light; font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; }
.task-note-dialog::backdrop { background: #263c4c2e; }
:global(body:has(.task-note-dialog[open])) { overflow: hidden; }
.task-note { position: relative; width: 100%; aspect-ratio: 1270 / 1239; overflow: hidden; }
.task-note__paper { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: contain; pointer-events: none; transform: rotate(8deg); transform-origin: center; filter: drop-shadow(0 12px 18px #52652c24); }
.task-note__text { position: absolute; top: 22%; right: 20%; bottom: 20%; left: 20%; overflow-y: auto; overscroll-behavior: contain; padding: 2px 8px 8px 2px; scrollbar-width: thin; scrollbar-color: #b59c4b transparent; }
.task-note__text:focus-visible { outline: 2px solid #b59835; outline-offset: 4px; }
.task-note__text h2 { margin: 0 0 16px; color: #222222; font-size: 20px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }
.task-note__text p { margin: 0; font-size: 15px; line-height: 1.85; white-space: pre-wrap; overflow-wrap: anywhere; }
.task-note__empty { color: #666666; }
.task-note__close { position: absolute; top: 9%; right: 15%; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 1px solid #b72b2b; border-radius: 0; background: #e4423f; transform: none; color: #fff; box-shadow: inset 0 1px #ffffff35; cursor: pointer; }
.task-note__close:hover { background: #c83232; }
.task-note__close:focus-visible { outline: 2px solid #9d2929; outline-offset: 3px; }
.task-note__close svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: square; }
@media (max-width: 560px) {
  .task-note__text { top: 21%; right: 18%; left: 20%; bottom: 19%; padding-right: 6px; }
  .task-note__text h2 { margin-bottom: 12px; font-size: 17px; }
  .task-note__text p { font-size: 14px; line-height: 1.75; }
}
@media (max-height: 480px) {
  .task-note__text h2 { margin-bottom: 8px; font-size: 16px; }
  .task-note__text p { font-size: 13px; }
}
</style>
