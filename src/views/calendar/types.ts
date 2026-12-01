import type { Task } from '@/types/task'

export type HighlightColor = 'mint' | 'sky' | 'lilac' | 'rose' | 'peach' | 'lime'

export interface ScheduleRange {
  startAt: string
  endAt: string
  color: HighlightColor
}

export interface TimeBlock {
  id: string
  taskId: string
  startAt: string
  endAt: string
  color?: HighlightColor
  createdAt: string
  updatedAt: string
}

export type DayMarker = 'complete' | 'overdue' | null

export interface DeadlineSummary {
  count: number
  titles: string[]
}

export interface CalendarDay {
  key: string
  weekday: string
  dateLabel: string
  fullLabel: string
  isToday: boolean
}

export interface PlannerBlock {
  block: TimeBlock
  task: Task
  dayIndex: number
  dayKey: string
  top: number
  bottom: number
  startMinute: number
  endMinute: number
  lane: number
  laneCount: number
  continuesBefore: boolean
  continuesAfter: boolean
  compact: boolean
}

export const TASK_DRAG_MIME = 'application/x-ddl-manager-task'
