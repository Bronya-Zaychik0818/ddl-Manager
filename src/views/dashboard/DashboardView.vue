<script setup lang="ts">
import { computed, ref } from 'vue'
import { dailyStats, dateKey, history, parseDate, periodDays, summarize, type Period } from './metrics'
import type { DashboardTask, FocusSession } from './types'
import ReviewNotes from './ReviewNotes.vue'
import { dashboardPreview } from './previewFixtures'
import './dashboard.css'

const props = defineProps<{ tasks: DashboardTask[]; focusSessions: FocusSession[]; focusDemo?: boolean }>()
type HistoryFilter = 'all' | 'task' | 'focus'

const today = new Date()
const previewMode = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('preview') : null
const isPreview = previewMode === 'full' || previewMode === 'empty'
const previewData = previewMode === 'full' ? dashboardPreview(today) : null
const tasks = computed(() => isPreview ? previewData?.tasks ?? [] : props.tasks)
const focusSessions = computed(() => isPreview ? previewData?.focusSessions ?? [] : props.focusSessions)
const todayKey = dateKey(today)
const period = ref<Period>('week')
const periodAnchor = ref(new Date(today.getFullYear(), today.getMonth(), today.getDate()))
const selectedDate = ref<string | null>(null)
const historyFilter = ref<HistoryFilter>('all')
const showAllHistory = ref(false)

const summary = computed(() => summarize(tasks.value, focusSessions.value, today))
const missingCompletionDates = computed(() => summary.value.undatedCompleted > 0)
const days = computed(() => dailyStats(tasks.value, focusSessions.value, periodDays(period.value, periodAnchor.value)))
const elapsedDays = computed(() => days.value.filter(day => day.key <= todayKey))
const heatmapDays = computed(() => dailyStats(tasks.value, focusSessions.value,
  Array.from({ length: 84 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 83 + i))))
const focusTotal = computed(() => elapsedDays.value.reduce((sum, day) => sum + day.focusMinutes, 0))
const completedTotal = computed(() => elapsedDays.value.reduce((sum, day) => sum + day.completed, 0))
const maxFocus = computed(() => Math.max(60, ...elapsedDays.value.map(day => day.focusMinutes)))
const periodLabel = computed(() => {
  const dates = periodDays(period.value, periodAnchor.value)
  if (period.value === 'month') return `${dates[0]!.getFullYear()} 年 ${dates[0]!.getMonth() + 1} 月`
  return `${dateKey(dates[0]!)} 至 ${dateKey(dates[6]!)}`
})
const isCurrentPeriod = computed(() => periodDays(period.value, periodAnchor.value).some(day => dateKey(day) === todayKey))
const selectedStats = computed(() => selectedDate.value
  ? dailyStats(tasks.value, focusSessions.value, [new Date(`${selectedDate.value}T00:00:00`)])[0]
  : null)
const allRecords = computed(() => history(tasks.value, focusSessions.value).filter(event => {
  const date = parseDate(event.at)
  return date && dateKey(date) <= todayKey
}))
const filteredRecords = computed(() => allRecords.value.filter(event => {
  if (selectedDate.value && dateKey(new Date(event.at)) !== selectedDate.value) return false
  if (historyFilter.value === 'task') return event.kind === '任务完成'
  if (historyFilter.value === 'focus') return event.kind === '专注记录'
  return true
}))
const visibleRecords = computed(() => showAllHistory.value ? filteredRecords.value : filteredRecords.value.slice(0, 8))

function changePeriod(next: Period): void {
  period.value = next
  showAllHistory.value = false
}
function shiftPeriod(direction: -1 | 1): void {
  const anchor = periodAnchor.value
  periodAnchor.value = period.value === 'week'
    ? new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + direction * 7)
    : new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1)
}
function resetPeriod(): void {
  periodAnchor.value = new Date(today.getFullYear(), today.getMonth(), today.getDate())
}
function selectDay(key: string): void {
  if (key > todayKey) return
  selectedDate.value = key
  showAllHistory.value = false
}
function clearSelection(): void {
  selectedDate.value = null
  showAllHistory.value = false
}
const formatDate = (value: string) => new Date(value).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const heatLevel = (completed: number, minutes: number) => Math.min(4, Math.ceil((completed * 30 + minutes) / 45))
const dayDescription = (key: string, completed: number, minutes: number) =>
  `${key}：${missingCompletionDates.value ? '任务完成时间不足' : `完成 ${completed} 项`}，${props.focusDemo ? '模拟专注' : '专注'} ${minutes} 分钟`
</script>

<template>
  <section class="dashboard page">
    <header class="dash-header">
      <div class="dash-title"><p class="dash-kicker">学习手账 <span>／</span> 数据复盘</p><h1>学习与任务复盘</h1><p class="subheading">把完成的任务和专注时间，变成看得见的进展。</p></div>
      <div class="dash-header-side"><time :datetime="todayKey">{{ today.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }) }}</time><span v-if="focusDemo && !isPreview" class="badge demo-badge">任务：真实数据 · 专注：模拟数据</span></div>
    </header>
    <nav v-if="isPreview" class="preview-switch" aria-label="Dashboard 预览状态"><span>只读预览 · 不写入本地数据</span><a href="/dashboard?preview=full" :aria-current="previewMode === 'full' ? 'page' : undefined">有数据</a><a href="/dashboard?preview=empty" :aria-current="previewMode === 'empty' ? 'page' : undefined">空数据</a><a href="/dashboard">返回真实数据</a></nav>

    <section class="summary-grid" aria-label="概览数据">
      <article class="metric-card"><span>任务总数</span><strong>{{ summary.total }}</strong><small>当前任务列表</small></article>
      <article class="metric-card metric-card--lead"><span>已完成</span><strong>{{ summary.completed }}</strong><small>完成率 {{ summary.completionRate }}%</small></article>
      <article class="metric-card"><span>今日完成</span><strong>{{ missingCompletionDates ? '—' : summary.todayCompleted }}</strong><small>{{ missingCompletionDates ? '缺少完成时间，无法统计' : '有完成时间的任务' }}</small></article>
      <article class="metric-card metric-card--focus"><span>今日专注</span><strong>{{ summary.todayFocus }}<em> 分钟</em></strong><small>{{ focusDemo ? '模拟专注记录' : '实际记录时长' }}</small></article>
      <article class="metric-card alert"><span>已逾期</span><strong>{{ summary.overdue }}</strong><small>未完成且截止日期已过</small></article>
    </section>

    <section class="panel trend-panel">
      <div class="section-heading"><h2>周 / 月统计</h2><div class="switch" aria-label="统计周期">
        <button type="button" class="btn btn-sm" :class="period === 'week' ? 'btn-primary' : 'btn-ghost'" :aria-pressed="period === 'week'" @click="changePeriod('week')">本周</button>
        <button type="button" class="btn btn-sm" :class="period === 'month' ? 'btn-primary' : 'btn-ghost'" :aria-pressed="period === 'month'" @click="changePeriod('month')">本月</button>
      </div></div>
      <div class="period-nav">
        <button type="button" class="btn btn-ghost btn-sm" aria-label="上一周期" @click="shiftPeriod(-1)">上一{{ period === 'week' ? '周' : '月' }}</button>
        <span aria-live="polite">{{ periodLabel }}</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="isCurrentPeriod" aria-label="下一周期" @click="shiftPeriod(1)">下一{{ period === 'week' ? '周' : '月' }}</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="isCurrentPeriod" @click="resetPeriod">返回当前{{ period === 'week' ? '周' : '月' }}</button>
      </div>
      <div class="period-totals"><span>完成任务 <b>{{ missingCompletionDates ? '—' : completedTotal }}</b>{{ missingCompletionDates ? '' : ' 项' }}</span><span>{{ focusDemo ? '模拟专注时长' : '专注时长' }} <b>{{ focusTotal }}</b> 分钟</span></div>
      <div class="chart-scroll"><div class="bar-chart" :class="{ monthly: period === 'month' }" aria-label="按日期查看统计">
        <button v-for="day in days" :key="day.key" type="button" class="bar-column" :class="{ selected: selectedDate === day.key, future: day.key > todayKey }" :disabled="day.key > todayKey" :aria-pressed="selectedDate === day.key" :aria-label="day.key > todayKey ? `${day.key}：未来日期` : dayDescription(day.key, day.completed, day.focusMinutes)" :title="day.key > todayKey ? '未来日期' : dayDescription(day.key, day.completed, day.focusMinutes)" @click="selectDay(day.key)">
          <span class="bar-value">{{ day.key > todayKey ? '' : day.focusMinutes || '' }}</span><span class="bar-track"><span class="bar-fill" :style="{ height: day.key > todayKey ? '0%' : `${day.focusMinutes / maxFocus * 100}%` }"></span></span><span class="bar-label">{{ period === 'week' ? ['一','二','三','四','五','六','日'][(day.date.getDay() + 6) % 7] : day.date.getDate() }}</span><span class="task-count">{{ day.key > todayKey ? '未来' : missingCompletionDates ? '—' : day.completed ? `${day.completed} 项` : '·' }}</span>
        </button>
      </div></div><p class="chart-note">点击日期查看当天记录；柱形：{{ focusDemo ? '模拟专注' : '专注' }}分钟 · 底部：完成任务数</p>
    </section>

    <section v-if="selectedDate" class="panel selected-panel" aria-live="polite">
      <div class="section-heading"><h2>{{ selectedDate }} 当天汇总</h2><button type="button" class="btn btn-ghost btn-sm" @click="clearSelection">清除日期筛选</button></div>
      <div class="period-totals"><span>完成任务 <b>{{ missingCompletionDates ? '—' : selectedStats?.completed }}</b>{{ missingCompletionDates ? '' : ' 项' }}</span><span>{{ focusDemo ? '模拟专注' : '专注' }} <b>{{ selectedStats?.focusMinutes }}</b> 分钟</span></div>
      <p v-if="missingCompletionDates" class="heatmap-note">真实任务缺少完成时间，无法确定当天完成数。</p>
    </section>

    <section class="lower-grid">
      <article class="panel heatmap-panel">
        <div class="section-heading"><h2>学习 / 专注热力图</h2><span>最近 12 周</span></div>
        <p v-if="missingCompletionDates" class="heatmap-note">任务完成时间不足；颜色仅反映{{ focusDemo ? '模拟专注' : '专注' }}记录。</p>
        <div class="heatmap-scroll"><div class="heatmap" aria-label="最近 84 天学习活动">
          <button v-for="day in heatmapDays" :key="day.key" type="button" class="heat-cell" :class="[`level-${heatLevel(missingCompletionDates ? 0 : day.completed, day.focusMinutes)}`, { selected: selectedDate === day.key }]" :aria-pressed="selectedDate === day.key" :aria-label="dayDescription(day.key, day.completed, day.focusMinutes)" :title="dayDescription(day.key, day.completed, day.focusMinutes)" @click="selectDay(day.key)"></button>
        </div></div><div class="heat-legend">少 <i v-for="level in 5" :key="level" :class="`level-${level - 1}`"></i> 多</div>
      </article>
      <article class="panel history-panel">
        <div class="section-heading"><h2>历史记录</h2><span>{{ filteredRecords.length }} 条活动</span></div>
        <p v-if="summary.undatedCompleted" class="notice">{{ summary.undatedCompleted }} 项已完成任务缺少完成时间，未计入历史和周期统计。</p>
        <div class="history-filters" aria-label="历史记录类型">
          <button v-for="option in [{ value: 'all', label: '全部' }, { value: 'task', label: '任务' }, { value: 'focus', label: '专注' }] as const" :key="option.value" type="button" class="btn btn-sm" :class="historyFilter === option.value ? 'btn-primary' : 'btn-ghost'" :aria-pressed="historyFilter === option.value" @click="historyFilter = option.value; showAllHistory = false">{{ option.label }}</button>
        </div>
        <ul v-if="filteredRecords.length" class="history-list"><li v-for="event in visibleRecords" :key="event.id"><span class="event-dot" :class="{ focus: event.kind === '专注记录' }"></span><div><strong>{{ event.label }}</strong><small>{{ focusDemo && event.kind === '专注记录' ? '模拟专注记录' : event.kind }}</small></div><time :datetime="event.at">{{ formatDate(event.at) }}</time></li></ul>
        <button v-if="filteredRecords.length > 8" type="button" class="btn btn-ghost btn-sm history-toggle" @click="showAllHistory = !showAllHistory">{{ showAllHistory ? '收起记录' : `查看全部 ${filteredRecords.length} 条` }}</button>
        <p v-if="!filteredRecords.length" class="empty">{{ selectedDate || historyFilter !== 'all' ? '当前筛选没有记录。' : '暂无带时间的完成或专注记录。' }}</p>
      </article>
    </section>
    <ReviewNotes :selected-date="selectedDate" :preview="isPreview" :preview-notes="previewData?.notes ?? []" @clear-date="clearSelection" />
  </section>
</template>
