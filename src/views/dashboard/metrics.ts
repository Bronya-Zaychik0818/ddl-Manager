import type { DashboardTask, FocusSession } from './types'

export type Period = 'week' | 'month'

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function parseDate(value?: string): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function periodDays(period: Period, now: Date): Date[] {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const start = period === 'week'
    ? new Date(end.getFullYear(), end.getMonth(), end.getDate() - ((end.getDay() + 6) % 7))
    : new Date(end.getFullYear(), end.getMonth(), 1)
  const count = period === 'week' ? 7 : new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate()
  return Array.from({ length: count }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
}

export function summarize(tasks: DashboardTask[], sessions: FocusSession[], now: Date) {
  const today = dateKey(now)
  const completed = tasks.filter(task => task.status === 'done')
  return {
    total: tasks.length,
    completed: completed.length,
    completionRate: tasks.length ? Math.round(completed.length / tasks.length * 100) : 0,
    todayCompleted: completed.filter(task => { const date = parseDate(task.completedAt); return date && dateKey(date) === today }).length,
    todayFocus: Math.round(sessions.reduce((total, session) => { const date = parseDate(session.finishedAt); return total + (date && dateKey(date) === today ? Math.max(0, session.durationMinutes) : 0) }, 0)),
    overdue: tasks.filter(task => task.status !== 'done' && task.dueDate && task.dueDate.slice(0, 10) < today).length,
    undatedCompleted: completed.filter(task => !parseDate(task.completedAt)).length,
  }
}

export function dailyStats(tasks: DashboardTask[], sessions: FocusSession[], days: Date[]) {
  return days.map(day => {
    const key = dateKey(day)
    return {
      key,
      date: day,
      completed: tasks.filter(task => { const date = parseDate(task.completedAt); return task.status === 'done' && date && dateKey(date) === key }).length,
      focusMinutes: Math.round(sessions.reduce((sum, session) => { const date = parseDate(session.finishedAt); return sum + (date && dateKey(date) === key ? Math.max(0, session.durationMinutes) : 0) }, 0)),
    }
  })
}

export function history(tasks: DashboardTask[], sessions: FocusSession[]) {
  return [
    ...tasks.filter(task => task.status === 'done' && parseDate(task.completedAt)).map(task => ({ id: `task-${task.id}`, at: task.completedAt!, label: task.title, kind: '任务完成' })),
    ...sessions.filter(session => parseDate(session.finishedAt)).map(session => ({ id: `focus-${session.id}`, at: session.finishedAt, label: `专注 ${Math.round(session.durationMinutes)} 分钟`, kind: '专注记录' })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
}
