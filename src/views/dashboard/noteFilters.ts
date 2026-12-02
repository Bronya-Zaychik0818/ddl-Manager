import type { ReviewNote } from '@/types/reviewNote'

export type NotePreset = 'all' | 'today' | 'week' | 'month' | 'custom'

export interface NoteFilter {
  selectedDate: string | null
  preset: NotePreset
  today: string
  weekStart: string
  monthStart: string
  rangeStart: string
  rangeEnd: string
}

/** 始终按笔记归属日期筛选，编辑时间只用于同日排序。 */
export function filterReviewNotes(notes: ReviewNote[], filter: NoteFilter): ReviewNote[] {
  return notes.filter(note => {
    if (filter.selectedDate) return note.date === filter.selectedDate
    if (filter.preset === 'today') return note.date === filter.today
    if (filter.preset === 'week') return note.date >= filter.weekStart && note.date <= filter.today
    if (filter.preset === 'month') return note.date >= filter.monthStart && note.date <= filter.today
    if (filter.preset === 'custom') {
      if (filter.rangeStart && filter.rangeEnd && filter.rangeStart > filter.rangeEnd) return false
      return (!filter.rangeStart || note.date >= filter.rangeStart) &&
        (!filter.rangeEnd || note.date <= filter.rangeEnd)
    }
    return true
  }).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
}
