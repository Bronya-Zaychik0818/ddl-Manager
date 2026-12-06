<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTaskStore } from '@/stores/task'
import { useCalendarStore } from './calendarStore'
import TaskInbox from './components/TaskInbox.vue'
import WeekPlanner from './components/WeekPlanner.vue'
import MonthOverview from './components/MonthOverview.vue'
import ScheduleDialog from './components/ScheduleDialog.vue'
import TaskDescriptionNote from './components/TaskDescriptionNote.vue'
import DeleteTaskDialog from './components/DeleteTaskDialog.vue'
import { addDays, buildPlannerBlocks, dateKey, rangeLabel, startOfWeek, taskColor, upcomingDeadlinesByDay, validateRange } from './calendarTime'
import type { CalendarDay, ScheduleRange } from './types'

const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const taskStore = useTaskStore()
const calendarStore = useCalendarStore()
calendarStore.initialize()

const now = ref(new Date())
const todayKey = computed(() => dateKey(now.value))
const showMonth = ref(false)
const taskInbox = ref<InstanceType<typeof TaskInbox> | null>(null)
const sidebarCollapsed = ref(false)
const workbench = ref<HTMLElement | null>(null)
const workbenchWidth = ref(1232)
const sidebarFootprint = ref(252)
let workbenchObserver: ResizeObserver | undefined
// Measure the normal seven-day layout even while the sidebar is hidden.
// Freed space reveals later dates without stretching existing day columns.
const dayWidth = computed(() => Math.max(124, (workbenchWidth.value - sidebarFootprint.value - 82) / 7))
const dayCount = computed(() => sidebarCollapsed.value
  ? Math.max(7, Math.ceil((workbenchWidth.value - 82) / dayWidth.value - 0.001))
  : 7)
onMounted(() => {
  if (!workbench.value) return
  workbenchObserver = new ResizeObserver(([entry]) => {
    if (!entry || !workbench.value) return
    workbenchWidth.value = entry.contentRect.width
    const sidebarWidth = Number.parseFloat(getComputedStyle(workbench.value).getPropertyValue('--sidebar-width'))
    sidebarFootprint.value = sidebarWidth > 0 ? sidebarWidth + 12 : 0
  })
  workbenchObserver.observe(workbench.value)
})
async function toggleSidebar(): Promise<void> {
  sidebarCollapsed.value = !sidebarCollapsed.value
  if (!sidebarCollapsed.value) {
    await nextTick()
    taskInbox.value?.refreshSelection()
  }
}
const noteTaskId = ref<string | null>(null)
const deleteTaskId = ref<string | null>(null)
const deleteTarget = computed(() => deleteTaskId.value ? taskStore.getTaskById(deleteTaskId.value) : undefined)
function requestDelete(taskId: string): void {
  if (taskStore.getTaskById(taskId)) deleteTaskId.value = taskId
}
async function confirmDelete(): Promise<void> {
  const id = deleteTaskId.value
  if (!id) return
  try {
    taskStore.deleteTask(id)
    calendarStore.removeBlocksByTaskId(id)
    deleteTaskId.value = null
    showNotice('任务已删除')
    await nextTick()
    taskInbox.value?.focusSearch()
  } catch (error) {
    showNotice(error instanceof Error ? error.message : '删除失败，请重试')
  }
}
const noteTask = computed(() => noteTaskId.value ? taskStore.getTaskById(noteTaskId.value) : undefined)
const weekStart = ref(startOfWeek(now.value))
const notice = ref('')
const prepared = ref<Record<string, ScheduleRange>>({})
const draggingKey = ref<string | null>(null)
const activeRange = computed(() => draggingKey.value ? prepared.value[draggingKey.value] ?? null : null)
const pending = ref<{ taskId: string; blockId?: string; key: string; initialRange: ScheduleRange } | null>(null)
const pendingTask = computed(() => pending.value ? taskStore.getTaskById(pending.value.taskId) : undefined)
let noticeTimer: ReturnType<typeof setTimeout> | undefined
const clockTimer = setInterval(() => { now.value = new Date() }, 60_000)
onBeforeUnmount(() => {
  workbenchObserver?.disconnect()
  clearInterval(clockTimer)
  if (noticeTimer) clearTimeout(noticeTimer)
})
watch(
  () => taskStore.allTasks.map((task) => task.id).join('|'),
  () => {
    const ids = new Set(taskStore.allTasks.map((task) => task.id))
    calendarStore.pruneUnknownTasks(ids)
    if (pending.value && !ids.has(pending.value.taskId)) pending.value = null
    if (noteTaskId.value && !ids.has(noteTaskId.value)) noteTaskId.value = null
    if (deleteTaskId.value && !ids.has(deleteTaskId.value)) deleteTaskId.value = null
    for (const key of Object.keys(prepared.value)) {
      if (key.startsWith('task:') ? !ids.has(key.slice(5)) : !calendarStore.allBlocks.some((block) => block.id === key.slice(6))) {
        delete prepared.value[key]
      }
    }
  },
  { immediate: true },
)
const days = computed<CalendarDay[]>(() =>
  Array.from({ length: dayCount.value }, (_, index) => {
    const date = addDays(weekStart.value, index)
    const key = dateKey(date)
    return {
      key, weekday: WEEKDAYS[index % 7] ?? '',
      dateLabel: (date.getMonth() + 1) + '/' + date.getDate(),
      fullLabel: (date.getMonth() + 1) + '月' + date.getDate() + '日 ' + (WEEKDAYS[index % 7] ?? ''),
      isToday: key === todayKey.value,
    }
  }),
)
const deadlineDays = computed(() => upcomingDeadlinesByDay(taskStore.allTasks, todayKey.value))
async function openTaskDescription(taskId: string, blockId: string): Promise<void> {
  if (!taskStore.getTaskById(taskId)) return
  await taskInbox.value?.revealTask(taskId, blockId, false)
  if (taskStore.getTaskById(taskId)) noteTaskId.value = taskId
}
const plannerGridHeight = ref(656)
const plannerBlocks = computed(() => buildPlannerBlocks(calendarStore.allBlocks, taskStore.allTasks, days.value, plannerGridHeight.value))
const blockCounts = computed<Record<string, number>>(() => {
  const counts: Record<string, number> = {}
  calendarStore.allBlocks.forEach((block) => { counts[block.taskId] = (counts[block.taskId] ?? 0) + 1 })
  return counts
})
function showNotice(text: string): void {
  notice.value = text
  if (noticeTimer) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { notice.value = '' }, 3600)
}
function prepareSchedule(taskId: string, blockId?: string): void {
  if (!taskStore.getTaskById(taskId)) return
  draggingKey.value = null
  const key = blockId ? 'block:' + blockId : 'task:' + taskId
  const block = blockId ? calendarStore.allBlocks.find((item) => item.id === blockId) : undefined
  if (blockId && !block) { showNotice('这段排期已经移除'); return }
  const start = days.value.some((day) => day.isToday) ? new Date(now.value) : new Date(weekStart.value)
  start.setHours(9, 0, 0, 0)
  const initialRange = prepared.value[key] ?? (block ? {
    startAt: block.startAt, endAt: block.endAt, color: block.color ?? taskColor(taskId),
  } : {
    startAt: start.toISOString(), endAt: new Date(start.getTime() + 3_600_000).toISOString(), color: taskColor(taskId),
  })
  pending.value = { taskId, blockId, key, initialRange }
}
function savePrepared(range: ScheduleRange): void {
  if (!pending.value) return
  const editing = Boolean(pending.value.blockId)
  prepared.value[pending.value.key] = range
  weekStart.value = startOfWeek(new Date(range.startAt))
  pending.value = null
  showNotice(editing ? '时间已确认，请在左侧应用新时间' : '时间已确认，拖入右侧日程表即可安排')
}
function applyPrepared(key: string): void {
  const range = prepared.value[key]
  if (!range) { showNotice('请先设置时间区间，再拖入日程'); return }
  const error = validateRange(range)
  if (error) { showNotice(error); return }
  try {
    if (key.startsWith('block:')) {
      const block = calendarStore.allBlocks.find((item) => item.id === key.slice(6))
      if (!block || !taskStore.getTaskById(block.taskId)) throw new Error('这段排期已经不存在')
      calendarStore.rescheduleBlock(block.id, range)
    } else if (key.startsWith('task:')) {
      const taskId = key.slice(5)
      if (!taskStore.getTaskById(taskId)) throw new Error('任务已经不存在')
      calendarStore.scheduleTask(taskId, range)
    } else return
    delete prepared.value[key]
    draggingKey.value = null
    weekStart.value = startOfWeek(new Date(range.startAt))
    showNotice('已安排 ' + rangeLabel(range))
  } catch (error) {
    showNotice(error instanceof Error ? error.message : '排期未能保存，请重试')
  }
}
function toggleTask(taskId: string): void {
  const task = taskStore.getTaskById(taskId)
  if (!task) {
    calendarStore.removeBlocksByTaskId(taskId)
    showNotice('任务已经删除，关联日程已清理')
    return
  }
  try { taskStore.updateTask(taskId, { status: task.status === 'done' ? 'todo' : 'done' }) }
  catch (error) { showNotice(error instanceof Error ? error.message : '任务状态更新失败') }
}
function removeBlock(blockId: string): void {
  const taskId = calendarStore.allBlocks.find((block) => block.id === blockId)?.taskId
  calendarStore.removeBlock(blockId)
  delete prepared.value['block:' + blockId]
  showNotice(calendarStore.allBlocks.some((block) => block.taskId === taskId)
    ? '已移除这段排期，其他排期保留' : '已移除排期，任务已回到任务箱')
}
function previousWeek(): void { weekStart.value = addDays(weekStart.value, -7) }
function nextWeek(): void { weekStart.value = addDays(weekStart.value, 7) }
function currentWeek(): void { weekStart.value = startOfWeek(new Date()) }
</script>

<template>
  <section class="planner-page">
    <header class="planner-toolbar">
      <div class="planner-heading">
        <button type="button" class="sidebar-toggle"
          :aria-label="sidebarCollapsed ? '展开侧栏' : '收起侧栏'"
          :title="sidebarCollapsed ? '展开侧栏' : '收起侧栏'"
          :aria-expanded="!sidebarCollapsed" aria-controls="planner-sidebar" @click="toggleSidebar">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" />
            <path :d="sidebarCollapsed ? 'm13 9 3 3-3 3' : 'm16 9-3 3 3 3'" />
          </svg>
        </button>
        <h1 class="planner-title">日历</h1>
      </div>
      <div class="planner-tools">
        <div class="week-controls" aria-label="切换周">
          <button type="button" aria-label="上一周" @click="previousWeek">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          </button>
          <button type="button" class="week-controls__today" @click="currentWeek">本周</button>
          <button type="button" aria-label="下一周" @click="nextWeek">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </div>
        <button
          type="button"
          class="month-trigger"
          aria-label="打开日期概览"
          aria-haspopup="dialog"
          :aria-expanded="showMonth"
          @click="showMonth = true"
        >
          <svg class="desk-calendar" viewBox="0 0 32 32" aria-hidden="true">
            <path class="desk-calendar__paper" d="M7 6h19v20H7z" />
            <path d="M7 6h19v20H7zM11 3v6M22 3v6M7 12h19M7 6 3 28h25" />
            <path d="M12 17h3m5 0h1m-9 5h1m5 0h3" />
          </svg>
          <span>概览</span>
        </button>
      </div>
    </header>

    <p v-if="notice" class="planner-notice" role="status">{{ notice }}</p>
    <p v-if="!calendarStore.storageHealthy" class="planner-storage-error" role="alert">
      浏览器暂时无法保存日程，本次排布只保留在当前页面
    </p>

    <div ref="workbench" class="planner-workbench" :class="{ 'planner-workbench--collapsed': sidebarCollapsed }">
      <TaskInbox
        v-show="!sidebarCollapsed"
        id="planner-sidebar"
        ref="taskInbox"
        :tasks="taskStore.allTasks"
        :blocks="calendarStore.allBlocks"
        :prepared="prepared"
        :block-counts="blockCounts"
        :today-key="todayKey"
        @prepare="prepareSchedule"
        @apply="applyPrepared"
        @dragging="draggingKey = $event"
        @complete="toggleTask"
        @remove="removeBlock"
        @delete="requestDelete"
      />
      <WeekPlanner
        :days="days"
        :day-width="dayWidth"
        :blocks="plannerBlocks"
        :deadlines="deadlineDays"
        :active-range="activeRange"
        @apply="applyPrepared"
        @dragging="draggingKey = $event"
        @select="openTaskDescription"
        @grid-height="plannerGridHeight = $event"
      />
    </div>

    <TaskDescriptionNote v-if="noteTask" :task="noteTask" @close="noteTaskId = null" />
    <DeleteTaskDialog v-if="deleteTarget" :task="deleteTarget" @cancel="deleteTaskId = null" @confirm="confirmDelete" />

    <ScheduleDialog
      v-if="pending && pendingTask"
      :task="pendingTask"
      :initial-range="pending.initialRange"
      :editing="Boolean(pending.blockId)"
      @save="savePrepared"
      @close="pending = null"
    />

    <MonthOverview
      v-if="showMonth"
      :tasks="taskStore.allTasks"
      :blocks="calendarStore.allBlocks"
      :initial-month="weekStart"
      :today-key="todayKey"
      @close="showMonth = false"
    />
  </section>
</template>

<style scoped>
/* Unslop by Damir Sokolovsky, CC BY 4.0. Neutral paper, quiet controls, six soft highlighter colors. */

.planner-page {
  --paper: #fffbf6;
  --paper-line: #ddcfc0;
  --ink: #34271f;
  --ink-soft: #5d4c40;
  --ink-muted: #79685d;
  --accent: #e8590c;
  --planner-height: clamp(560px, calc(100dvh - 164px), 720px);
  min-width: 0;
  color-scheme: light;
  background: var(--paper);
  color: var(--ink-soft);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  letter-spacing: 0;
  padding: 24px;
  border: 1px solid var(--paper-line);
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(56, 37, 23, .045);
}
.planner-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; min-height: 44px; margin-bottom: 12px; }
.planner-toolbar { padding-bottom: 14px; border-bottom: 1px solid var(--paper-line); }
.planner-heading { display: flex; align-items: center; gap: 12px; }
.sidebar-toggle { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 1px solid var(--paper-line); border-radius: 8px; background: var(--paper); color: var(--ink-soft); cursor: pointer; }
.sidebar-toggle:hover { border-color: #ead9c9; background: #fdf6ef; }
.sidebar-toggle:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.sidebar-toggle svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.planner-title { margin: 0; color: var(--ink); }
.planner-title { font-family: 'STSong', 'Songti SC', 'SimSun', serif; font-size: 30px; font-weight: 700; }
.planner-tools { display: flex; flex: none; align-items: center; gap: 20px; }
.week-controls { display: flex; align-items: center; gap: 4px; }
.week-controls button, .month-trigger { display: inline-flex; height: 36px; align-items: center; justify-content: center; padding: 0 12px; border: 1px solid var(--paper-line); border-radius: 8px; background: var(--paper); color: var(--ink-soft); font: inherit; font-size: 13px; cursor: pointer; transition: background 160ms ease-out, border-color 160ms ease-out; }
.week-controls button:not(.week-controls__today) { width: 32px; padding: 0; }
.week-controls button:hover, .month-trigger:hover { border-color: #ead9c9; background: #fdf6ef; }
.week-controls button:focus-visible, .month-trigger:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.week-controls svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.month-trigger { gap: 8px; height: 44px; padding: 0 12px; border-color: transparent; background: #fdf6ef; color: #454545; }
.desk-calendar { width: 28px; height: 28px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.desk-calendar__paper { fill: #ffffff; stroke: none; }
.planner-page :deep(.week-sheet), .planner-page :deep(.task-sidebar) { border-radius: 5px; }
.planner-page :deep(.week-head) { background: #f3e9dc; }
.planner-page :deep(.period-slot), .planner-page :deep(.period-label), .planner-page :deep(.task-sidebar__footer) { background: var(--paper); }
.planner-page :deep(.day-head--today) { background: #ead8c8; }
.planner-page :deep(.inbox-switch) { background: #f3e9dc; }
.planner-workbench { --sidebar-width: 240px; display: grid; grid-template-columns: var(--sidebar-width) minmax(0, 1fr); gap: 12px; align-items: start; }
.planner-workbench--collapsed { grid-template-columns: minmax(0, 1fr); }
.planner-notice { position: fixed; z-index: 10; bottom: 24px; left: 50%; transform: translateX(-50%); max-width: calc(100vw - 48px); margin: 0; padding: 12px 20px; border: 1px solid #f3e4d7; border-radius: 10px; background: #fffaf5; box-shadow: 0 4px 16px #3b526210; color: #464646; font-size: 13px; line-height: 20px; }
.planner-storage-error { padding: 8px 12px; margin: 0 0 12px; border: 1px solid #efc9cf; border-radius: 8px; background: #fff0f3; color: #a14958; font-size: 13px; }
@media (max-width: 1080px) {
  .planner-workbench { --sidebar-width: 224px; }
}
@media (max-width: 800px) {
  .planner-workbench { --sidebar-width: 0px; grid-template-columns: minmax(0, 1fr); }
  .planner-toolbar { flex-wrap: wrap; gap: 12px; }
  .planner-tools { gap: 16px; }
}
@media (max-width: 560px) {
  .planner-page { padding: 16px; }
  .planner-title { margin: 0; color: var(--ink); }
  .planner-tools { width: 100%; justify-content: space-between; }
  .month-trigger { height: 36px; }
  .desk-calendar { width: 24px; height: 24px; }
}
@media (prefers-color-scheme: dark) {
  .planner-page {
    --paper: #211a15;
    --paper-line: #514034;
    --ink: #f2e8dc;
    --ink-soft: #e1d1c0;
    --ink-muted: #b8a697;
    --accent: #fb923c;
    color-scheme: dark;
  }
}
</style>
