<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { TASK_DRAG_MIME, type CalendarDay, type DeadlineSummary, type PlannerBlock, type ScheduleRange } from '../types'
import { addDays, dateFromKey, highlightStyle, PERIODS, rangeLabel } from '../calendarTime'

const props = defineProps<{
  days: CalendarDay[]
  dayWidth: number
  blocks: PlannerBlock[]
  deadlines: Record<string, DeadlineSummary>
  activeRange: ScheduleRange | null
}>()
const emit = defineEmits<{
  apply: [key: string]
  dragging: [key: string | null]
  select: [taskId: string, blockId: string]
  gridHeight: [height: number]
}>()
const gridElement = ref<HTMLDivElement | null>(null)
let gridObserver: ResizeObserver | undefined
onMounted(() => {
  if (!gridElement.value) return
  gridObserver = new ResizeObserver((entries) => {
    const height = entries[0]?.contentRect.height
    if (height && height > 0) emit('gridHeight', height)
  })
  gridObserver.observe(gridElement.value)
})
onBeforeUnmount(() => gridObserver?.disconnect())
function handleDragOver(event: DragEvent): void {
  if (!event.dataTransfer?.types.includes(TASK_DRAG_MIME)) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}
function handleDrop(event: DragEvent): void {
  const taskId = event.dataTransfer?.getData(TASK_DRAG_MIME)
  if (!taskId) return
  event.preventDefault()
  emit('apply', 'task:' + taskId)
  emit('dragging', null)
}
function blockStyle(item: PlannerBlock): Record<string, string> {
  return {
    ...highlightStyle(item.block.color, item.task.id),
    top: 'calc(' + item.top + '% + 4px)',
    height: 'calc(' + (item.bottom - item.top) + '% - 8px)',
    width: 'calc((100% - 8px) / ' + item.laneCount + ' - 4px)',
    left: 'calc(6px + ' + item.lane + ' * ((100% - 8px) / ' + item.laneCount + '))',
  }
}
function isTarget(day: string, startMinute: number, endMinute: number): boolean {
  if (!props.activeRange) return false
  const start = dateFromKey(day)
  const end = endMinute === 1440 ? addDays(start, 1) : dateFromKey(day)
  start.setMinutes(startMinute)
  if (endMinute !== 1440) end.setMinutes(endMinute)
  return Date.parse(props.activeRange.startAt) < end.getTime() && Date.parse(props.activeRange.endAt) > start.getTime()
}
function segmentTime(item: PlannerBlock): string {
  const format = (minute: number) => String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  return format(item.startMinute) + '–' + format(item.endMinute)
}
function deadlineLabel(key: string): string {
  const deadline = props.deadlines[key]
  return deadline ? key + ' 有 ' + deadline.count + ' 项任务截止：' + deadline.titles.join('、') : ''
}
</script>

<template>
  <section class="week-sheet" aria-label="日程表"
    :style="{ '--day-width': props.dayWidth + 'px', '--day-count': props.days.length }">
    <div class="week-sheet__scroll" @dragover="handleDragOver" @drop="handleDrop">
      <div class="week-head">
        <div class="week-head__corner">时段</div>
        <div v-for="day in props.days" :key="day.key" class="day-head" :data-date="day.key"
          :class="{ 'day-head--today': day.isToday, 'day-head--deadline': deadlines[day.key] }">
          <span class="day-head__weekday">
            {{ day.weekday }}
            <span v-if="deadlines[day.key]" class="day-head__deadline-mark" role="img" :aria-label="deadlineLabel(day.key)" :title="deadlineLabel(day.key)">
              !
            </span>
          </span>
          <strong :aria-current="day.isToday ? 'date' : undefined">{{ day.dateLabel }}</strong>
        </div>
      </div>
      <div ref="gridElement" class="planner-grid">
        <div class="period-gutter">
          <div v-for="period in PERIODS" :key="period.id" class="period-label" :data-period="period.id">
            <strong>{{ period.label }}</strong>
            <span>{{ period.range }}</span>
            <small v-if="period.id === 'dawn'">前日24点起</small>
          </div>
        </div>
        <div v-for="(day, dayIndex) in props.days" :key="day.key" class="day-column" :data-date="day.key">
          <div class="period-cells">
            <div v-for="period in PERIODS" :key="period.id" class="period-slot"
              :class="{ 'period-slot--today': day.isToday, 'period-slot--target': isTarget(day.key, period.start, period.end) }"
              :data-date="day.key" :data-period="period.id"
              :aria-label="day.fullLabel + ' ' + period.label + ' ' + period.range" />
          </div>
          <div v-if="deadlines[day.key]" class="deadline-line" role="img" :data-date="day.key"
            :aria-label="deadlineLabel(day.key)" :title="deadlineLabel(day.key)" />
          <button v-for="item in props.blocks.filter((block) => block.dayIndex === dayIndex)" :key="item.block.id"
            type="button" class="schedule-card"
            :class="{
              'schedule-card--done': item.task.status === 'done',
              'schedule-card--compact': item.compact,
              'schedule-card--narrow': item.laneCount > 1,
              'schedule-card--from-previous': item.continuesBefore,
              'schedule-card--to-next': item.continuesAfter,
            }"
            :style="blockStyle(item)" :data-task-id="item.task.id" :data-block-id="item.block.id"
            :data-date="day.key" :data-start-minute="item.startMinute" :data-end-minute="item.endMinute"
            :title="item.task.title + ' ' + rangeLabel(item.block) + '，点击查看任务描述'"
            :aria-label="'查看任务描述：' + item.task.title + (item.task.status === 'done' ? '，已完成' : '')"
            draggable="false" @click="emit('select', item.task.id, item.block.id)">
            <span class="schedule-card__copy">
              <strong class="schedule-card__title">{{ item.task.title }}</strong>
              <span class="schedule-card__time">{{ segmentTime(item) }}</span>
              <small v-if="item.continuesBefore || item.continuesAfter" class="schedule-card__continuation">
                {{ item.continuesBefore ? '续上日' : '' }}{{ item.continuesBefore && item.continuesAfter ? '，' : '' }}{{ item.continuesAfter ? '至次日' : '' }}
              </small>
            </span>
            <span v-if="item.task.status === 'done'" class="schedule-card__clear" aria-hidden="true">Clear!</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.week-sheet { height: var(--planner-height); min-width: 0; overflow: auto; border: 1px solid var(--paper-line); border-radius: 14px; background: var(--paper); box-sizing: border-box; scrollbar-width: thin; scrollbar-color: #e8d5c4 #ffffff; overscroll-behavior: contain; }
.week-sheet__scroll { min-width: calc(80px + var(--day-count) * var(--day-width)); }
.week-head, .planner-grid { display: grid; grid-template-columns: 80px repeat(var(--day-count), var(--day-width)); }
.week-head { position: sticky; top: 0; z-index: 5; border-bottom: 1px solid var(--paper-line); background: #fffaf5; }
.week-head__corner, .day-head { min-height: 56px; box-sizing: border-box; }
.week-head__corner { display: flex; align-items: center; justify-content: center; color: var(--ink-muted); font-size: 12px; }
.day-head { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 8px 12px; border-inline-start: 1px solid var(--paper-line); text-align: center; }
.day-head__weekday { display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--ink-muted); font-size: 12px; line-height: 16px; }
.day-head strong { color: var(--ink); font-size: 16px; font-variant-numeric: tabular-nums; font-weight: 500; line-height: 20px; }
.day-head--today { background: #fbf1e8; box-shadow: inset 0 -2px #e4c8ac; }
.day-head--today .day-head__weekday { color: #505050; }
.day-head__deadline-mark { color: #c74653; font-family: 'Segoe Print', 'Comic Sans MS', cursive; font-size: 19px; font-weight: 700; line-height: 16px; }
.day-head--deadline::after, .deadline-line { position: absolute; z-index: 3; top: 0; right: 2px; bottom: 0; width: 2px; background: #d35460; pointer-events: none; }
.day-head--deadline::after { content: ''; }
.planner-grid { position: relative; isolation: isolate; height: calc(var(--planner-height) - 64px); }
.period-gutter { display: grid; grid-template-rows: repeat(4, 1fr); }
.period-label { display: flex; flex-direction: column; justify-content: flex-start; gap: 4px; padding: 12px 4px; box-sizing: border-box; border-bottom: 1px solid var(--paper-line); background: #ffffff; text-align: center; color: #666666; }
.period-label strong { color: #555555; font-size: 13px; font-weight: 500; line-height: 20px; }
.period-label span { font-size: 11px; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.period-label small { font-size: 9px; line-height: 14px; color: #777777; }
.day-column { position: relative; min-width: 0; border-inline-start: 1px solid var(--paper-line); }
.period-cells { position: absolute; inset: 0; display: grid; grid-template-rows: repeat(4, 1fr); }
.period-slot { border-bottom: 1px solid var(--paper-line); background: #fff; transition: background 140ms ease-out; }
.period-slot:nth-child(even) { background: #ffffff; }
.period-slot--today, .period-slot--today:nth-child(even) { background: #ffffff; }
.period-slot--target, .period-slot--target:nth-child(even) { background: #ffffff; box-shadow: inset 0 0 0 2px #d6a97f; }
.schedule-card { position: absolute; z-index: 2; display: flex; flex-direction: column; align-items: flex-start; justify-content: flex-start; margin: 0; padding: 8px; box-sizing: border-box; overflow: hidden; border: 1px solid var(--task-edge); border-radius: 7px 10px 8px 9px; background: var(--task-wash); color: #333333; text-align: left; font: inherit; cursor: pointer; transition: box-shadow 160ms ease-out; }
.schedule-card:hover { box-shadow: 0 2px 8px #41586a1c; }
.schedule-card:focus-visible { outline: 2px solid #e8590c; outline-offset: 1px; }
.schedule-card--from-previous { border-top-style: dashed; border-top-left-radius: 3px; border-top-right-radius: 3px; }
.schedule-card--to-next { border-bottom-style: dashed; border-bottom-left-radius: 3px; border-bottom-right-radius: 3px; }
.schedule-card__copy { display: block; min-width: 0; }
.schedule-card__title { display: -webkit-box; color: inherit; font-size: 12px; font-weight: 500; line-height: 17px; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.schedule-card--compact .schedule-card__title, .schedule-card--done .schedule-card__title { -webkit-line-clamp: 1; }
.schedule-card__time { display: block; margin-top: 3px; font-size: 10px; line-height: 14px; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #555555; }
.schedule-card__continuation { display: block; margin-top: 4px; font-size: 10px; line-height: 14px; color: #646464; }
.schedule-card__clear { position: absolute; right: 8px; bottom: 14px; color: #c74653; font-family: 'Segoe Print', 'Comic Sans MS', cursive; font-size: 17px; font-weight: 700; line-height: 22px; transform: rotate(-30deg); transform-origin: center; pointer-events: none; }
.schedule-card--narrow .schedule-card__clear { right: 5px; bottom: 12px; font-size: 14px; line-height: 20px; }
@media (max-width: 800px) { .week-sheet { --planner-height: 620px; } }
@media (prefers-reduced-motion: reduce) { .period-slot, .schedule-card { transition: none; } }
</style>
