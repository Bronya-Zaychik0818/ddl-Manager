import type { Task } from '@/types/task'
import type { CalendarDay, DeadlineSummary, HighlightColor, PlannerBlock, ScheduleRange, TimeBlock } from './types'

export const PERIODS = [
  { id: 'dawn', label: '凌晨', start: 0, end: 420, range: '00:00–07:00' },
  { id: 'morning', label: '上午', start: 420, end: 780, range: '07:00–13:00' },
  { id: 'afternoon', label: '下午', start: 780, end: 1080, range: '13:00–18:00' },
  { id: 'evening', label: '晚间', start: 1080, end: 1440, range: '18:00–24:00' },
] as const

export const HIGHLIGHTS: { id: HighlightColor; name: string; wash: string; edge: string }[] = [
  { id: 'mint', name: '薄荷', wash: '#c9f2df', edge: '#a7d8c0' },
  { id: 'sky', name: '晴空', wash: '#f6dfc4', edge: '#e0bc94' },
  { id: 'lilac', name: '暖砂', wash: '#efe0d0', edge: '#d3b99f' },
  { id: 'rose', name: '樱粉', wash: '#ffd5e6', edge: '#eab6cb' },
  { id: 'peach', name: '蜜桃', wash: '#ffe0c8', edge: '#ebc4a6' },
  { id: 'lime', name: '青柠', wash: '#e6f3b7', edge: '#c7db92' },
]

export function taskColor(taskId: string): HighlightColor {
  const hash = [...taskId].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0)
  return HIGHLIGHTS[hash % HIGHLIGHTS.length]?.id ?? 'sky'
}

export function highlightStyle(color: HighlightColor | undefined, taskId: string): Record<string, string> {
  const highlight = HIGHLIGHTS.find((item) => item.id === (color ?? taskColor(taskId))) ?? HIGHLIGHTS[1]!
  return { '--task-wash': highlight.wash, '--task-edge': highlight.edge }
}

export function dateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function dateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1)
}

export function startOfWeek(date: Date): Date {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  result.setDate(result.getDate() - (result.getDay() + 6) % 7)
  return result
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function timeLabel(date: Date): string {
  return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0')
}

export function rangeLabel(range: Pick<ScheduleRange, 'startAt' | 'endAt'>, includeDate = true): string {
  const start = new Date(range.startAt)
  const end = new Date(range.endAt)
  const startDay = dateKey(start)
  const endDay = dateKey(end)
  const prefix = includeDate ? (start.getMonth() + 1) + '/' + start.getDate() + ' ' : ''
  const endPrefix = endDay === startDay ? '' : (end.getMonth() + 1) + '/' + end.getDate() + ' '
  return prefix + timeLabel(start) + '–' + endPrefix + timeLabel(end)
}

export function validateRange(range: ScheduleRange): string | null {
  const start = Date.parse(range.startAt)
  const end = Date.parse(range.endAt)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return '请选择有效的开始和结束时间'
  if (end <= start) return '结束时间需要晚于开始时间'
  if (!HIGHLIGHTS.some((item) => item.id === range.color)) return '请选择一种任务颜色'
  return null
}

export function intersectsDay(range: Pick<ScheduleRange, 'startAt' | 'endAt'>, dayKey: string): boolean {
  const dayStart = dateFromKey(dayKey)
  return Date.parse(range.startAt) < addDays(dayStart, 1).getTime() && Date.parse(range.endAt) > dayStart.getTime()
}

/** 四个时段等高；每段内部再按分钟定位，结束点不包含在区间内。 */
export function minutePosition(minute: number): number {
  if (minute >= 1440) return 100
  const index = PERIODS.findIndex((period) => minute < period.end)
  const period = PERIODS[Math.max(0, index)]!
  return (Math.max(0, index) + (Math.max(0, minute) - period.start) / (period.end - period.start)) * 25
}

export function buildPlannerBlocks(blocks: TimeBlock[], tasks: Task[], days: CalendarDay[], gridHeight = 656): PlannerBlock[] {
  const taskMap = new Map(tasks.map((task) => [task.id, task]))
  const output: PlannerBlock[] = []
  days.forEach((day, dayIndex) => {
    const dayStart = dateFromKey(day.key)
    const dayEnd = addDays(dayStart, 1)
    const segments: PlannerBlock[] = []
    blocks.forEach((block) => {
      const task = taskMap.get(block.taskId)
      if (!task || !intersectsDay(block, day.key)) return
      const rawStart = new Date(block.startAt)
      const rawEnd = new Date(block.endAt)
      const startMinute = rawStart <= dayStart ? 0 : rawStart.getHours() * 60 + rawStart.getMinutes()
      const endMinute = rawEnd >= dayEnd ? 1440 : rawEnd.getHours() * 60 + rawEnd.getMinutes()
      const exactTop = minutePosition(startMinute)
      const exactBottom = minutePosition(endMinute)
      // 短任务保留可读高度；布局分栏也使用显示区间，避免短卡互相盖住。
      const spansMidnight = rawStart < dayStart || rawEnd > dayEnd
      // 用实际像素保护文字和完成印记，缩短时段或调整窗口时仍然可读。
      const minimumPixels = task.status === 'done' ? (spansMidnight ? 120 : 100) : spansMidnight ? 80 : 60
      const minimumHeight = Math.min(24.5, minimumPixels / Math.max(gridHeight, 1) * 100)
      const endPeriod = PERIODS.findIndex((period) => endMinute <= period.end)
      const periodBottom = (Math.max(0, endPeriod) + 1) * 25
      const top = Math.min(exactTop, periodBottom - minimumHeight)
      const bottom = Math.min(100, Math.max(exactBottom, top + minimumHeight))
      segments.push({
        block, task, dayIndex, dayKey: day.key, top, bottom, startMinute, endMinute,
        lane: 0, laneCount: 1, continuesBefore: rawStart < dayStart, continuesAfter: rawEnd > dayEnd,
        compact: (bottom - top) / 100 * gridHeight - 8 < (spansMidnight ? 88 : 70),
      })
    })
    segments.sort((a, b) => a.top - b.top || b.bottom - a.bottom)
    let cluster: PlannerBlock[] = []
    let laneEnds: number[] = []
    let clusterEnd = 0
    const flush = () => {
      cluster.forEach((item) => { item.laneCount = laneEnds.length })
      output.push(...cluster)
      cluster = []
      laneEnds = []
    }
    segments.forEach((item) => {
      if (cluster.length && item.top >= clusterEnd) flush()
      let lane = laneEnds.findIndex((end) => end <= item.top)
      if (lane < 0) lane = laneEnds.length
      laneEnds[lane] = item.bottom
      item.lane = lane
      cluster.push(item)
      clusterEnd = Math.max(...laneEnds)
    })
    flush()
  })
  return output
}

/** 截止日期按共享接口的本地日期读取，今天尚未结束，仍属于待到期提醒。 */
export function upcomingDeadlinesByDay(tasks: Task[], todayKey: string): Record<string, DeadlineSummary> {
  const deadlines: Record<string, DeadlineSummary> = {}
  tasks.forEach((task) => {
    if (task.status === 'done' || !task.dueDate) return
    const key = task.dueDate.slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || dateKey(dateFromKey(key)) !== key || key < todayKey) return
    const day = deadlines[key] ?? { count: 0, titles: [] }
    day.count++
    day.titles.push(task.title)
    deadlines[key] = day
  })
  return deadlines
}
