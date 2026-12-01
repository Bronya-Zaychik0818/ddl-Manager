<script setup lang="ts">
import { computed, ref } from 'vue'
import { dailyStats, history, periodDays, summarize, type Period } from './metrics'
import type { DashboardTask, FocusSession } from './types'
import './dashboard.css'

const props = defineProps<{ tasks: DashboardTask[]; focusSessions: FocusSession[]; focusDemo?: boolean }>()
const period = ref<Period>('week')
const showAllHistory = ref(false)
const now = new Date()
const summary = computed(() => summarize(props.tasks, props.focusSessions, now))
const days = computed(() => dailyStats(props.tasks, props.focusSessions, periodDays(period.value, now)))
const heatmapDays = computed(() => dailyStats(props.tasks, props.focusSessions,
  Array.from({ length: 84 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - 83 + i))))
const records = computed(() => history(props.tasks, props.focusSessions))
const focusTotal = computed(() => days.value.reduce((sum, day) => sum + day.focusMinutes, 0))
const completedTotal = computed(() => days.value.reduce((sum, day) => sum + day.completed, 0))
const missingCompletionDates = computed(() => summary.value.undatedCompleted > 0)
const maxFocus = computed(() => Math.max(60, ...days.value.map(day => day.focusMinutes)))
const formatDate = (value: string) => new Date(value).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const heatLevel = (completed: number, minutes: number) => Math.min(4, Math.ceil((completed * 30 + minutes) / 45))
</script>

<template>
  <section class="dashboard page">
    <header class="dash-header">
      <div><h1>学习与任务复盘</h1><p class="subheading">把完成的任务和专注时间，变成看得见的进展。</p></div>
      <span v-if="focusDemo" class="badge demo-badge">任务：真实数据 · 专注：模拟数据</span>
    </header>

    <section class="summary-grid" aria-label="概览数据">
      <article class="metric-card"><span>任务总数</span><strong>{{ summary.total }}</strong><small>当前任务列表</small></article>
      <article class="metric-card"><span>已完成</span><strong>{{ summary.completed }}</strong><small>完成率 {{ summary.completionRate }}%</small></article>
      <article class="metric-card"><span>今日完成</span><strong>{{ missingCompletionDates ? '—' : summary.todayCompleted }}</strong><small>{{ missingCompletionDates ? '缺少完成时间，无法统计' : '有完成时间的任务' }}</small></article>
      <article class="metric-card"><span>今日专注</span><strong>{{ summary.todayFocus }}<em> 分钟</em></strong><small>{{ focusDemo ? '模拟专注记录' : '实际记录时长' }}</small></article>
      <article class="metric-card alert"><span>已逾期</span><strong>{{ summary.overdue }}</strong><small>未完成且截止日期已过</small></article>
    </section>

    <section class="panel trend-panel">
      <div class="section-heading"><h2>周 / 月统计</h2><div class="switch" aria-label="统计周期"><button type="button" class="btn btn-sm" :class="period === 'week' ? 'btn-primary' : 'btn-ghost'" :aria-pressed="period === 'week'" @click="period = 'week'">本周</button><button type="button" class="btn btn-sm" :class="period === 'month' ? 'btn-primary' : 'btn-ghost'" :aria-pressed="period === 'month'" @click="period = 'month'">本月</button></div></div>
      <div class="period-totals"><span>完成任务 <b>{{ missingCompletionDates ? '—' : completedTotal }}</b>{{ missingCompletionDates ? '' : ' 项' }}></span><span>{{ focusDemo ? '模拟专注时长' : '专注时长' }} <b>{{ focusTotal }}</b> 分钟</span></div>
      <div class="chart-scroll"><div class="bar-chart" :class="{ monthly: period === 'month' }">
        <div v-for="day in days" :key="day.key" class="bar-column" :title="`${day.key}：${missingCompletionDates ? '任务完成时间不足' : `完成 ${day.completed} 项`}，${focusDemo ? '模拟专注' : '专注'} ${day.focusMinutes} 分钟`">
          <span class="bar-value">{{ day.focusMinutes || '' }}</span><div class="bar-track"><div class="bar-fill" :style="{ height: `${day.focusMinutes / maxFocus * 100}%` }"></div></div><span class="bar-label">{{ period === 'week' ? ['一','二','三','四','五','六','日'][(day.date.getDay() + 6) % 7] : day.date.getDate() }}</span><span class="task-count">{{ missingCompletionDates ? '—' : day.completed ? `${day.completed} 项` : '·' }}</span>
        </div>
      </div></div><p class="chart-note">柱形：专注分钟 · 底部：完成任务数</p>
    </section>

    <section class="lower-grid">
      <article class="panel heatmap-panel"><div class="section-heading"><h2>学习 / 专注热力图</h2><span>最近 12 周</span></div><p v-if="missingCompletionDates" class="heatmap-note">任务完成时间不足；颜色仅反映{{ focusDemo ? '模拟专注' : '专注' }}记录。</p><div class="heatmap-scroll"><div class="heatmap" aria-label="最近 84 天学习活动"><div v-for="day in heatmapDays" :key="day.key" class="heat-cell" :class="`level-${heatLevel(missingCompletionDates ? 0 : day.completed, day.focusMinutes)}`" :title="`${day.key}：${missingCompletionDates ? '任务完成时间不足' : `完成 ${day.completed} 项`}，${focusDemo ? '模拟专注' : '专注'} ${day.focusMinutes} 分钟`" :aria-label="`${day.key}：${missingCompletionDates ? '任务完成时间不足' : `完成 ${day.completed} 项`}，${focusDemo ? '模拟专注' : '专注'} ${day.focusMinutes} 分钟`"></div></div></div><div class="heat-legend">少 <i v-for="level in 5" :key="level" :class="`level-${level - 1}`"></i> 多</div></article>
      <article class="panel history-panel"><div class="section-heading"><h2>历史记录</h2><span>{{ records.length }} 条活动</span></div><p v-if="summary.undatedCompleted" class="notice">{{ summary.undatedCompleted }} 项已完成任务缺少完成时间，未计入历史和周期统计。</p><ul v-if="records.length" class="history-list"><li v-for="event in (showAllHistory ? records : records.slice(0, 8))" :key="event.id"><span class="event-dot" :class="{ focus: event.kind === '专注记录' }"></span><div><strong>{{ event.label }}</strong><small>{{ focusDemo && event.kind === '专注记录' ? '模拟专注记录' : event.kind }}</small></div><time :datetime="event.at">{{ formatDate(event.at) }}</time></li></ul><button v-if="records.length > 8" type="button" class="btn btn-ghost btn-sm history-toggle" @click="showAllHistory = !showAllHistory">{{ showAllHistory ? '收起记录' : `查看全部 ${records.length} 条` }}</button><p v-if="!records.length" class="empty">暂无带时间的完成或专注记录。</p></article>
    </section>
  </section>
</template>
