<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Task } from '@/types/task'
import type { DayMarker, TimeBlock } from '../types'
import HandMark from './HandMark.vue'
import { intersectsDay, upcomingDeadlinesByDay } from '../calendarTime'

const props = defineProps<{
  tasks: Task[]
  blocks: TimeBlock[]
  initialMonth: Date
  todayKey: string
}>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const month = ref(new Date(props.initialMonth.getFullYear(), props.initialMonth.getMonth(), 1))
const weekdayLabels = ['一', '二', '三', '四', '五', '六', '日']
const title = computed(() => month.value.getFullYear() + '年 ' + (month.value.getMonth() + 1) + '月')

function dateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

const deadlines = computed(() => upcomingDeadlinesByDay(props.tasks, props.todayKey))
const monthDays = computed(() => {
  const dayCount = new Date(month.value.getFullYear(), month.value.getMonth() + 1, 0).getDate()
  const offset = (month.value.getDay() + 6) % 7
  const cellCount = Math.ceil((dayCount + offset) / 7) * 7
  const tasksById = new Map(props.tasks.map((task) => [task.id, task]))
  const taskIdsByDay = new Map<string, Set<string>>()
  function includeTask(key: string, id: string): void {
    const set = taskIdsByDay.get(key) ?? new Set<string>()
    set.add(id)
    taskIdsByDay.set(key, set)
  }
  props.tasks.forEach((task) => {
    if (task.dueDate) includeTask(task.dueDate.slice(0, 10), task.id)
  })
  // 逐个检查本月日期，跨午夜/跨月排期会计入每个实际覆盖日。
  for (let number = 1; number <= dayCount; number++) {
    const key = dateKey(new Date(month.value.getFullYear(), month.value.getMonth(), number))
    props.blocks.forEach((block) => { if (intersectsDay(block, key)) includeTask(key, block.taskId) })
  }

  return Array.from({ length: cellCount }, (_, index) => {
    const dayNumber = index - offset + 1
    if (dayNumber < 1 || dayNumber > dayCount) return null
    const key = dateKey(new Date(month.value.getFullYear(), month.value.getMonth(), dayNumber))
    const dayTasks = [...(taskIdsByDay.get(key) ?? [])]
      .map((id) => tasksById.get(id))
      .filter((task): task is Task => Boolean(task))
    let marker: DayMarker = null
    // 标记反映共享 Task 的当前状态；不把 updatedAt 猜作历史完成时间。
    const hasOverdue = key <= props.todayKey && dayTasks.some((task) =>
      task.status !== 'done' && Boolean(task.dueDate && task.dueDate.slice(0, 10) < props.todayKey),
    )
    if (hasOverdue) marker = 'overdue'
    else if (dayTasks.length && dayTasks.every((task) => task.status === 'done')) marker = 'complete'
    return { key, number: dayNumber, marker, deadlineCount: deadlines.value[key]?.count ?? 0, isToday: key === props.todayKey }
  })
})

function changeMonth(offset: number): void {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + offset, 1)
}
function close(): void { dialog.value?.close() }
function onBackdropClick(event: MouseEvent): void {
  if (event.target === dialog.value) close()
}

onMounted(() => dialog.value?.showModal())
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="month-overview"
      aria-labelledby="month-overview-title"
      @close="emit('close')"
      @click="onBackdropClick"
    >
      <div class="month-paper">
        <header class="month-paper__header">
          <button type="button" class="month-button" aria-label="上个月" @click="changeMonth(-1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
          </button>
          <h2 id="month-overview-title">{{ title }}</h2>
          <button type="button" class="month-button" aria-label="下个月" @click="changeMonth(1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
          </button>
          <button type="button" class="month-button month-button--close" aria-label="关闭日期概览" autofocus @click="close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div class="month-grid" role="table" aria-label="每月完成和截止概览">
          <div class="month-grid__weekdays" role="row">
            <span v-for="day in weekdayLabels" :key="day" role="columnheader">{{ day }}</span>
          </div>
          <div class="month-grid__dates">
            <div
              v-for="(day, index) in monthDays"
              :key="day?.key ?? 'blank-' + index"
              class="month-day"
              :class="{ 'month-day--today': day?.isToday }"
              :data-date="day?.key"
              :aria-label="day ? day.key + (day.marker === 'complete' ? '，任务全部完成' : day.marker === 'overdue' ? '，有逾期未完成任务' : '') + (day.deadlineCount ? '，有 ' + day.deadlineCount + ' 项任务截止' : '') : undefined"
            >
              <template v-if="day">
                <span class="month-day__number" :aria-current="day.isToday ? 'date' : undefined">{{ day.number }}</span>
                <div class="month-day__marks">
                  <HandMark v-if="day.marker" :kind="day.marker" />
                  <span v-if="day.deadlineCount" class="month-deadline" role="img"
                    :aria-label="day.deadlineCount + ' 项任务截止'" :title="day.deadlineCount + ' 项未完成任务在当天截止'">!</span>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.month-overview { width: min(520px, calc(100vw - 32px)); max-height: calc(100dvh - 48px); margin: auto; padding: 0; border: 1px solid #f0e2d5; border-radius: 20px; background: #ffffff; color: #242424; box-shadow: 0 16px 64px #354b6026; color-scheme: light; font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; overflow: auto; }
.month-overview::backdrop { background: #354b6033; }
:global(body:has(.month-overview[open])) { overflow: hidden; }
.month-paper { padding: 28px 24px 24px; }
.month-paper__header { position: relative; display: flex; align-items: center; justify-content: center; gap: 16px; padding: 0 32px 24px; }
.month-paper__header h2 { margin: 0; color: #242424; font-size: 22px; font-weight: 500; line-height: 28px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.month-button { display: flex; width: 32px; height: 32px; flex: none; align-items: center; justify-content: center; padding: 0; border: none; border-radius: 8px; background: transparent; color: #555555; cursor: pointer; }
.month-button:hover { background: #fdf6ef; }
.month-button:focus-visible { outline: 2px solid #e8590c; outline-offset: -2px; }
.month-button svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.month-button--close { position: absolute; top: -12px; right: -12px; }
.month-grid__weekdays, .month-grid__dates { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.month-grid__weekdays { padding-bottom: 12px; border-bottom: 1px solid #f2e7dc; text-align: center; color: #666666; font-size: 13px; }
.month-day { display: flex; min-height: 76px; align-items: center; justify-content: flex-start; flex-direction: column; gap: 4px; padding: 8px 0 4px; box-sizing: border-box; }
.month-day__number { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; font-size: 15px; line-height: 20px; font-variant-numeric: tabular-nums; }
.month-day--today .month-day__number { border-radius: 50%; background: #fbf1e8; color: #444444; }
.month-day__marks { display: flex; align-items: center; justify-content: center; gap: 0; min-height: 28px; }
.month-deadline { display: inline-flex; width: 28px; height: 28px; align-items: center; justify-content: center; color: #c74653; font-family: 'Segoe Print', 'Comic Sans MS', cursive; font-size: 30px; font-weight: 700; line-height: 28px; }
.month-day :deep(.hand-mark) { width: 32px; height: 28px; }
@media (max-width: 560px) { .month-paper { padding: 24px 12px 16px; } .month-paper__header { gap: 8px; padding: 8px 20px 24px; } .month-paper__header h2 { font-size: 20px; } .month-button--close { right: 0; } .month-day { min-height: 68px; } }
</style>
