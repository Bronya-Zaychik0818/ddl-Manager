<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { Task } from '@/types/task'
import { TASK_DRAG_MIME, type ScheduleRange, type TimeBlock } from '../types'
import { highlightStyle, rangeLabel } from '../calendarTime'

const props = defineProps<{
  tasks: Task[]
  blocks: TimeBlock[]
  blockCounts: Record<string, number>
  prepared: Record<string, ScheduleRange>
  todayKey: string
}>()
const emit = defineEmits<{
  prepare: [taskId: string, blockId?: string]
  apply: [key: string]
  complete: [taskId: string]
  remove: [blockId: string]
  delete: [taskId: string]
  dragging: [key: string | null]
}>()
const expanded = ref(false)
const sidebar = ref<HTMLElement | null>(null)
const overviewList = ref<HTMLDivElement | null>(null)
const selectedTaskId = ref('')
const selectedBlockId = ref('')
let pendingReveal = false
let listObserver: ResizeObserver | undefined
onMounted(() => {
  if (!overviewList.value) return
  let previousHeight = overviewList.value.clientHeight
  listObserver = new ResizeObserver(([entry]) => {
    const height = entry?.contentRect.height ?? 0
    if (height <= 0) return
    if (previousHeight > 0 && Math.abs(height - previousHeight) > 1 && selectedTaskId.value) scrollToSelected()
    previousHeight = height
  })
  listObserver.observe(overviewList.value)
})
onBeforeUnmount(() => listObserver?.disconnect())
function scrollToSelected(focus = false): void {
  const list = overviewList.value
  if (!list || expanded.value) return
  if (!list.getClientRects().length) { pendingReveal = true; return }
  pendingReveal = false
  const row = [...list.querySelectorAll<HTMLElement>('.overview-task')]
    .find((item) => item.dataset.taskId === selectedTaskId.value)
  if (!row) return
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  const top = list.scrollTop + row.getBoundingClientRect().top - list.getBoundingClientRect().top -
    (list.clientHeight - row.offsetHeight) / 2
  list.scrollTo({ top: Math.max(0, top), behavior })
  if (focus) {
    row.focus({ preventScroll: true })
    if (window.matchMedia('(max-width: 800px)').matches) sidebar.value?.scrollIntoView({ behavior, block: 'start' })
  }
}
async function revealTask(taskId: string, blockId: string, focus = true): Promise<void> {
  if (!props.blockCounts[taskId]) return
  expanded.value = false
  overviewQuery.value = ''
  selectedTaskId.value = taskId
  selectedBlockId.value = blockId
  await nextTick()
  if (selectedTaskId.value === taskId) scrollToSelected(focus)
}
function refreshSelection(): void {
  if (pendingReveal) scrollToSelected()
}
function focusSearch(): void {
  sidebar.value?.querySelector<HTMLInputElement>('input[type="search"]')?.focus({ preventScroll: true })
}
defineExpose({ revealTask, refreshSelection, focusSearch })
watch(() => props.tasks.find((task) => task.id === selectedTaskId.value)?.status, () => {
  if (selectedTaskId.value) scrollToSelected()
}, { flush: 'post' })
watch(() => props.blockCounts[selectedTaskId.value], (count) => {
  if (!count) { selectedTaskId.value = ''; selectedBlockId.value = '' }
})
const overviewQuery = ref('')
const inboxQuery = ref('')
const query = computed({
  get: () => expanded.value ? inboxQuery.value : overviewQuery.value,
  set: (value: string) => {
    if (expanded.value) inboxQuery.value = value
    else overviewQuery.value = value
  },
})
const scheduledTasks = computed(() => props.tasks.filter((task) => Boolean(props.blockCounts[task.id])))
// 全局没有排期的任务只放在任务箱；不受所查看的周或完成状态影响。
const unscheduledTasks = computed(() => props.tasks.filter((task) => !props.blockCounts[task.id]))
const remainingCount = computed(() => scheduledTasks.value.filter((task) => task.status !== 'done').length)
function searchAndSort(tasks: Task[], queryText: string): Task[] {
  const keyword = queryText.trim().toLowerCase()
  return tasks.filter((task) => !keyword || (task.title + ' ' + (task.description ?? '')).toLowerCase().includes(keyword))
    .sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') ||
      (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31'))
}
const overviewTasks = computed(() => searchAndSort(scheduledTasks.value, overviewQuery.value))
const inboxTasks = computed(() => searchAndSort(unscheduledTasks.value, inboxQuery.value))
function taskBlocks(taskId: string): TimeBlock[] {
  return props.blocks.filter((block) => block.taskId === taskId).sort((a, b) => a.startAt.localeCompare(b.startAt))
}
function startTaskDrag(event: DragEvent, taskId: string): void {
  if (!props.prepared['task:' + taskId]) {
    event.preventDefault()
    emit('prepare', taskId)
    return
  }
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData(TASK_DRAG_MIME, taskId)
  emit('dragging', 'task:' + taskId)
}
function isOverdue(task: Task): boolean {
  return task.status !== 'done' && Boolean(task.dueDate && task.dueDate.slice(0, 10) < props.todayKey)
}
</script>

<template>
  <aside ref="sidebar" class="task-sidebar" :class="{ 'task-sidebar--inbox': expanded }" aria-labelledby="sidebar-title">
    <header class="task-sidebar__header">
      <div>
        <h2 id="sidebar-title">{{ expanded ? '任务箱' : '当前任务' }}</h2>
        <p>{{ expanded ? '先设定时间，再拖入日程' : '已安排 ' + scheduledTasks.length + ' 项，' + remainingCount + ' 项待完成' }}</p>
      </div>
    </header>
    <label class="task-search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
      <span class="sr-only">{{ expanded ? '搜索未安排任务' : '搜索当前任务' }}</span>
      <input v-model="query" type="search" :placeholder="expanded ? '搜索未安排任务' : '搜索当前任务'" />
    </label>

    <div id="sidebar-task-content" class="task-sidebar__content">
      <div v-show="!expanded" ref="overviewList" class="task-sidebar__scroll overview-list" role="region" aria-label="当前任务列表" tabindex="0">
        <ul v-if="overviewTasks.length" class="overview-list__items">
          <li v-for="task in overviewTasks" :key="task.id" class="overview-task"
            :data-task-id="task.id" :data-highlighted="selectedTaskId === task.id || undefined"
            :aria-current="selectedTaskId === task.id ? 'true' : undefined" tabindex="-1"
            :class="{ 'overview-task--done': task.status === 'done', 'overview-task--selected': selectedTaskId === task.id }">
            <button type="button" class="task-checkbox" :aria-label="(task.status === 'done' ? '恢复任务：' : '完成任务：') + task.title"
              :aria-pressed="task.status === 'done'" @click="emit('complete', task.id)">
              <svg v-if="task.status === 'done'" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-9" /></svg>
            </button>
            <div class="overview-task__body">
              <div class="task-title-row">
                <h3 class="overview-task__title">{{ task.title }}</h3>
                <button type="button" class="task-delete" :aria-label="'删除任务：' + task.title" title="删除任务" @click.stop="emit('delete', task.id)">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8 8v6m4-6v6" /></svg>
                </button>
              </div>
              <div class="task-meta">
                <span :class="{ 'task-meta--overdue': isOverdue(task) }">
                  {{ task.dueDate ? (isOverdue(task) ? '逾期 ' : '截止 ') + task.dueDate.slice(5, 10).replace('-', '/') : '未设截止日' }}
                </span>
                <span v-if="blockCounts[task.id]! > 1">{{ blockCounts[task.id] }} 段排期</span>
              </div>
              <div v-for="block in taskBlocks(task.id)" :key="block.id" class="overview-task__schedule"
                :data-block-id="block.id" :class="{ 'overview-task__schedule--selected': selectedBlockId === block.id }">
                <div class="overview-task__range-row">
                  <button type="button" class="overview-task__range" :aria-label="'调整时间：' + task.title + ' ' + rangeLabel(block)"
                    @click="emit('prepare', task.id, block.id)">
                    <span>{{ rangeLabel(block) }}</span>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4 4 4M4 16l1-4L13 4a2 2 0 0 1 3 3l-8 8-4 1Z" /></svg>
                  </button>
                  <button type="button" class="overview-task__remove" :aria-label="'移除排期：' + task.title + ' ' + rangeLabel(block)"
                    title="移除这段排期" @click="emit('remove', block.id)">
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 6 8 8M14 6l-8 8" /></svg>
                  </button>
                </div>
                <div v-if="prepared['block:' + block.id]" class="overview-task__proposed">
                  <span>{{ rangeLabel(prepared['block:' + block.id]!) }}</span>
                  <button type="button" class="text-action" @click="emit('apply', 'block:' + block.id)">应用新时间</button>
                </div>
              </div>
            </div>
          </li>
        </ul>
        <div v-else class="sidebar-empty">
          <p>{{ overviewQuery ? '没有找到这项任务' : '还没有安排任务' }}</p>
          <span v-if="!overviewQuery && unscheduledTasks.length">打开下方任务箱，安排第一段时间</span>
          <RouterLink v-else-if="!overviewQuery" to="/tasks">去创建任务</RouterLink>
        </div>
      </div>

      <div v-show="expanded" class="task-sidebar__scroll inbox-list" role="region" aria-label="未安排任务列表" tabindex="0">
        <ul v-if="inboxTasks.length" class="inbox-list__items">
          <li v-for="task in inboxTasks" :key="task.id" class="inbox-task" :data-task-id="task.id"
            :class="{ 'inbox-task--ready': prepared['task:' + task.id] }"
            :style="highlightStyle(prepared['task:' + task.id]?.color, task.id)"
            draggable="true" @dragstart="startTaskDrag($event, task.id)" @dragend="emit('dragging', null)">
            <div class="inbox-task__heading">
              <svg class="task-grip" viewBox="0 0 16 24" aria-hidden="true"><path d="M5 6h.1M11 6h.1M5 12h.1M11 12h.1M5 18h.1M11 18h.1" /></svg>
              <h3>{{ task.title }}</h3>
              <button type="button" class="task-delete" :aria-label="'删除任务：' + task.title" title="删除任务"
                draggable="false" @dragstart.stop.prevent @click.stop="emit('delete', task.id)">
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8 8v6m4-6v6" /></svg>
              </button>
            </div>
            <div class="task-meta">
              <span>{{ task.status === 'done' ? '已完成' : task.dueDate ? '截止 ' + task.dueDate.slice(5, 10).replace('-', '/') : '未设截止日' }}</span>
            </div>
            <p v-if="prepared['task:' + task.id]" class="inbox-task__range">{{ rangeLabel(prepared['task:' + task.id]!) }}</p>
            <div class="inbox-task__actions">
              <button type="button" class="text-action" :aria-label="'设置时间：' + task.title" @click="emit('prepare', task.id)">
                {{ prepared['task:' + task.id] ? '调整时间' : '设置时间' }}
              </button>
              <template v-if="prepared['task:' + task.id]">
                <span>可拖入日程</span>
                <button type="button" class="inbox-task__apply" :aria-label="'安排任务：' + task.title" @click="emit('apply', 'task:' + task.id)">安排</button>
              </template>
            </div>
          </li>
        </ul>
        <div v-else class="sidebar-empty">
          <p>{{ inboxQuery ? '没有找到这项任务' : '每件事都有自己的时间了' }}</p>
          <span v-if="!inboxQuery">收起任务箱，回到当前任务</span>
        </div>
      </div>
    </div>

    <footer class="task-sidebar__footer">
      <button type="button" class="inbox-switch" :aria-expanded="expanded"
        :aria-label="expanded ? '收起任务箱' : '打开任务箱'" aria-controls="sidebar-task-content" @click="expanded = !expanded">
        <span class="inbox-switch__heading">
          <svg class="inbox-switch__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l2 10H2L4 8Zm0 5h5l1 3h4l1-3h5M7 8V5h10v3" /></svg>
          <strong>任务箱</strong>
          <svg class="inbox-switch__arrow" :class="{ 'is-open': expanded }" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </span>
        <span class="inbox-switch__description">这里存放着未安排的任务 当前共{{ unscheduledTasks.length }}项</span>
      </button>
    </footer>
  </aside>
</template>

<style scoped>
.task-title-row { display: flex; align-items: flex-start; gap: 4px; }
.task-title-row h3, .inbox-task__heading h3 { flex: 1; min-width: 0; }
.task-delete { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; color: #ac4850; cursor: pointer; }
.task-delete:hover { background: #fff0f1; border-color: #efbfc4; }
.task-delete:focus-visible { outline: 2px solid #ac4850; outline-offset: 2px; }
.task-delete svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
.task-sidebar { display: flex; flex-direction: column; height: var(--planner-height); min-height: 0; overflow: hidden; border: 1px solid var(--paper-line); border-radius: 14px; background: var(--paper); box-sizing: border-box; }
.task-sidebar__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 16px 12px; }
.task-sidebar h2 { margin: 0; color: var(--ink); font-size: 18px; line-height: 24px; font-weight: 500; }
.task-sidebar__header p { margin: 4px 0 0; color: var(--ink-muted); font-size: 12px; line-height: 20px; }
.task-search { display: flex; align-items: center; gap: 8px; height: 38px; flex: none; margin: 0 12px 12px; padding: 0 12px; border: 1px solid var(--paper-line); border-radius: 8px; background: #ffffff; color: var(--ink-muted); }
.task-search svg, .inbox-switch svg { width: 18px; height: 18px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.task-search input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 13px; }
.task-search input::placeholder { color: var(--ink-muted); }
.task-search:focus-within { border-color: var(--accent); outline: 2px solid #fdf3ea; }
.task-sidebar__content { display: flex; flex: 1; min-height: 0; }
.task-sidebar__scroll { width: 100%; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #e8d5c4 transparent; scrollbar-gutter: stable; }
.task-sidebar__scroll:focus-visible { outline: 2px solid var(--accent); outline-offset: -4px; }
.overview-list__items, .inbox-list__items { margin: 0; padding: 0 12px 8px; list-style: none; }
.overview-task { display: flex; align-items: flex-start; gap: 8px; padding: 12px 4px; border-bottom: 1px solid var(--paper-line); }
.overview-task:first-child { padding-top: 4px; }
.overview-task:last-child { border-bottom: none; }
.task-checkbox { display: inline-flex; width: 20px; height: 20px; flex: none; align-items: center; justify-content: center; margin-top: 2px; padding: 0; border: 1.5px solid #dcc7b4; border-radius: 6px; background: #fff; color: #8a5a3a; cursor: pointer; }
.task-checkbox[aria-pressed="true"] { background: #fbf1e8; border-color: #e6cbb2; }
.task-checkbox svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.overview-task__body { min-width: 0; flex: 1; }
.overview-task__title { margin: 0; color: var(--ink); font-size: 14px; font-weight: 500; line-height: 22px; overflow-wrap: anywhere; }
.overview-task--done .overview-task__title { text-decoration: line-through; color: var(--ink-muted); }
.overview-task__schedule { margin-top: 8px; }
.overview-task__range-row { display: flex; align-items: flex-start; gap: 4px; }
.overview-task__range { display: flex; flex: 1; min-width: 0; align-items: center; gap: 4px; padding: 3px 0; border: 0; background: transparent; color: #555555; text-align: left; font: inherit; font-size: 11px; line-height: 18px; font-variant-numeric: tabular-nums; cursor: pointer; }
.overview-task__range span { min-width: 0; }
.overview-task__range svg { width: 13px; height: 13px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.overview-task__range:hover { color: #353535; }
.overview-task__schedule--selected .overview-task__range { color: #424242; }
.overview-task__remove { display: grid; place-items: center; width: 24px; height: 24px; flex: none; padding: 0; border: 0; border-radius: 5px; background: transparent; color: #777777; cursor: pointer; }
.overview-task__remove:hover { color: #af4755; background: #fceff1; }
.overview-task__remove svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
.overview-task__proposed { display: flex; align-items: flex-start; flex-direction: column; margin: 4px 0; color: #555555; font-size: 11px; line-height: 18px; }
.overview-task--selected { border-radius: 8px; background: #fdf6ef; box-shadow: inset 3px 0 #e0c6ad; }
.overview-task:focus { outline: none; }
.overview-task:focus-visible { outline: 2px solid #e0c6ad; outline-offset: -2px; }
.task-meta { display: flex; flex-wrap: wrap; gap: 4px 8px; margin-top: 4px; color: var(--ink-muted); font-size: 11px; line-height: 16px; font-variant-numeric: tabular-nums; }
.task-meta--overdue { color: #ad5168; }
.inbox-list__items { display: flex; flex-direction: column; gap: 10px; padding-top: 4px; }
.inbox-task { padding: 12px; border: 1px solid var(--task-edge); border-radius: 9px 12px 10px 11px; background: var(--task-wash); cursor: grab; }
.inbox-task:active { cursor: grabbing; }
.inbox-task__heading { display: flex; align-items: flex-start; gap: 8px; }
.inbox-task h3 { margin: 0; color: #303030; font-size: 14px; font-weight: 500; line-height: 22px; overflow-wrap: anywhere; }
.task-grip { width: 10px; height: 22px; flex: none; fill: none; stroke: #8aa776; stroke-width: 2.5; stroke-linecap: round; }
.inbox-task .task-meta { margin-left: 18px; color: #555555; }
.inbox-task__range { margin: 8px 0 0 18px; color: #444444; font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; }
.inbox-task__actions { display: flex; align-items: center; gap: 8px; margin: 8px 0 0 18px; }
.inbox-task__actions > span { margin-left: auto; font-size: 11px; color: #5a5a5a; }
.text-action { padding: 2px 0; border: 0; background: transparent; color: #444444; font: inherit; font-size: 12px; line-height: 20px; cursor: pointer; }
.text-action:hover { text-decoration: underline; }
.inbox-task__apply { padding: 2px 8px; border: 1px solid #ffffff; border-radius: 6px; background: #fff; color: #4b4b4b; font: inherit; font-size: 12px; line-height: 22px; cursor: pointer; }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.sidebar-empty { padding: 32px 20px; text-align: center; color: var(--ink-soft); }
.sidebar-empty p { margin: 0 0 8px; font-size: 14px; }
.sidebar-empty span, .sidebar-empty a { font-size: 12px; color: var(--ink-muted); line-height: 20px; }
.sidebar-empty a { color: var(--accent); }
.task-sidebar__footer { flex: none; padding: 12px; border-top: 1px solid var(--paper-line); background: #ffffff; }
.inbox-switch { display: block; width: 100%; padding: 10px; border: 1px solid #f3e4d7; border-radius: 10px; background: #fdf6ef; color: var(--ink); text-align: left; font: inherit; cursor: pointer; transition: background 160ms ease-out; }
.inbox-switch:hover { background: #fff6ee; }
.inbox-switch__heading { display: flex; align-items: center; gap: 8px; }
.inbox-switch__heading strong { font-size: 14px; line-height: 20px; font-weight: 500; }
.inbox-switch__icon { color: #646464; }
.inbox-switch__arrow { margin-left: auto; color: #777777; transition: transform 160ms ease-out; }
.inbox-switch__arrow.is-open { transform: rotate(180deg); }
.inbox-switch__description { display: block; margin-top: 8px; font-size: 11px; line-height: 18px; color: #555555; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 800px) { .task-sidebar { height: 360px; } }
</style>
