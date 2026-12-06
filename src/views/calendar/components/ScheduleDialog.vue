<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Task } from '@/types/task'
import type { HighlightColor, ScheduleRange } from '../types'
import { dateKey, HIGHLIGHTS, rangeLabel, timeLabel, validateRange } from '../calendarTime'

const props = defineProps<{ task: Task; initialRange: ScheduleRange; editing: boolean }>()
const emit = defineEmits<{ save: [range: ScheduleRange]; close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const start = new Date(props.initialRange.startAt)
const end = new Date(props.initialRange.endAt)
const startDate = ref(dateKey(start))
const startTime = ref(timeLabel(start))
const endDate = ref(dateKey(end))
const endTime = ref(timeLabel(end))
const color = ref<HighlightColor>(props.initialRange.color)
const error = ref('')

function localIso(day: string, time: string): string | null {
  if (!day || !time) return null
  const parsed = new Date(day + 'T' + time + ':00')
  if (!Number.isFinite(parsed.getTime()) || dateKey(parsed) !== day || timeLabel(parsed) !== time) return null
  return parsed.toISOString()
}

const candidate = computed<ScheduleRange | null>(() => {
  const startAt = localIso(startDate.value, startTime.value)
  const endAt = localIso(endDate.value, endTime.value)
  return startAt && endAt ? { startAt, endAt, color: color.value } : null
})
const duration = computed(() => {
  if (!candidate.value || validateRange(candidate.value)) return '请选择完整的时间区间'
  const minutes = (Date.parse(candidate.value.endAt) - Date.parse(candidate.value.startAt)) / 60_000
  const hours = Math.floor(minutes / 60)
  return (hours ? hours + ' 小时' : '') + (minutes % 60 ? ' ' + (minutes % 60) + ' 分钟' : '')
})
function save(): void {
  const range = candidate.value
  error.value = range ? validateRange(range) ?? '' : '请选择有效的开始和结束时间'
  if (error.value || !range) return
  dialog.value?.close()
  emit('save', range)
}
function close(): void { dialog.value?.close() }
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="schedule-dialog" aria-labelledby="schedule-dialog-title" aria-describedby="schedule-dialog-help"
      @close="emit('close')" @click="($event.target === dialog) && close()">
      <form class="schedule-form" novalidate @submit.prevent="save">
        <header class="schedule-form__header">
          <div>
            <h2 id="schedule-dialog-title">{{ editing ? '调整时间区间' : '给任务留一段时间' }}</h2>
            <p>{{ task.title }}</p>
          </div>
          <button type="button" class="dialog-close" aria-label="关闭时间设置" @click="close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div class="range-fields">
          <fieldset>
            <legend>开始</legend>
            <label><span>开始日期</span><input v-model="startDate" type="date" name="start-date" aria-label="开始日期" autofocus /></label>
            <label><span>开始时间</span><input v-model="startTime" type="time" name="start-time" aria-label="开始时间" /></label>
          </fieldset>
          <fieldset>
            <legend>结束</legend>
            <label><span>结束日期</span><input v-model="endDate" type="date" name="end-date" aria-label="结束日期" /></label>
            <label><span>结束时间</span><input v-model="endTime" type="time" name="end-time" aria-label="结束时间" /></label>
          </fieldset>
        </div>
        <p class="range-duration">{{ duration }}</p>
        <p class="range-tip">跨午夜时，将结束日期选为次日。00:00 即前一日的 24:00。</p>
        <fieldset class="color-field">
          <legend>任务颜色</legend>
          <div class="color-options">
            <label v-for="item in HIGHLIGHTS" :key="item.id" class="color-option">
              <input v-model="color" type="radio" name="highlight" :value="item.id" :aria-label="item.name" />
              <span class="color-option__swatch" :style="{ background: item.wash, borderColor: item.edge }">
                <svg v-if="color === item.id" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-9" /></svg>
              </span>
            </label>
          </div>
        </fieldset>
        <p id="schedule-dialog-help" class="schedule-form__help">确认后拖入日程表，将按所选日期和时段归位。</p>
        <p v-if="error" class="schedule-form__error" role="alert">{{ error }}</p>
        <footer class="schedule-form__footer">
          <span v-if="candidate && !validateRange(candidate)">{{ rangeLabel(candidate) }}</span>
          <div>
            <button type="button" class="dialog-secondary" @click="close">取消</button>
            <button type="submit" class="dialog-primary">确认时间</button>
          </div>
        </footer>
      </form>
    </dialog>
  </Teleport>
</template>

<style scoped>
.schedule-dialog { width: min(480px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 0; margin: auto; border: 1px solid #f0e2d5; border-radius: 18px; background: #fff; color: #242424; box-shadow: 0 20px 64px #354b6026; color-scheme: light; font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; overflow: auto; }
.schedule-dialog::backdrop { background: #354b6033; }
:global(body:has(.schedule-dialog[open])) { overflow: hidden; }
.schedule-form { padding: 28px; }
.schedule-form__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 28px; }
.schedule-form__header h2 { margin: 0; color: #242424; font-size: 20px; line-height: 28px; font-weight: 500; }
.schedule-form__header p { margin: 8px 0 0; font-size: 14px; color: #565656; line-height: 22px; overflow-wrap: anywhere; }
.dialog-close { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border: 0; border-radius: 8px; background: #fffaf5; color: #666666; cursor: pointer; }
.dialog-close svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
.range-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
legend { margin-bottom: 12px; padding: 0; font-size: 14px; font-weight: 500; }
.range-fields label { display: block; margin-top: 8px; }
.range-fields label > span { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; }
.range-fields input { box-sizing: border-box; width: 100%; min-width: 0; height: 44px; padding: 8px 10px; border: 1px solid #f5e8dc; border-radius: 8px; background: #ffffff; color: #242424; font: inherit; font-size: 14px; font-variant-numeric: tabular-nums; }
.range-fields input:focus-visible { outline: 2px solid #c08a5e; outline-offset: 2px; }
.range-duration { margin: 16px 0 6px; color: #555555; font-size: 14px; }
.range-tip { margin: 0; color: #737373; font-size: 12px; line-height: 20px; }
.color-field { margin-top: 24px; }
.color-options { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
.color-option { position: relative; display: grid; place-items: center; min-height: 44px; cursor: pointer; }
.color-option input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.color-option__swatch { display: grid; place-items: center; width: 40px; height: 36px; border: 1px solid; border-radius: 7px 9px 8px 6px; color: #3e3e3e; }
.color-option input:focus-visible + span { outline: 2px solid #c08a5e; outline-offset: -2px; }
.color-option svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.schedule-form__help { margin: 24px 0 0; font-size: 12px; line-height: 20px; color: #565656; }
.schedule-form__error { margin: 12px 0 0; color: #a74760; font-size: 13px; }
.schedule-form__footer { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; margin-top: 24px; padding-top: 20px; border-top: 1px solid #f2e7dc; }
.schedule-form__footer > span { font-size: 12px; color: #565656; font-variant-numeric: tabular-nums; }
.schedule-form__footer > div { display: flex; gap: 8px; margin-left: auto; }
.dialog-secondary, .dialog-primary { padding: 9px 16px; border: 1px solid #f5e8dc; border-radius: 8px; background: #fff; color: #555555; font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }
.dialog-primary { border-color: #e0c6ad; background: #fbf1e8; color: #424242; }
button:hover { filter: brightness(.98); }
button:focus-visible { outline: 2px solid #c08a5e; outline-offset: 3px; }
@media (max-width: 480px) { .schedule-form { padding: 24px 20px; } .range-fields { gap: 12px; } .color-options { gap: 6px; } }
</style>
