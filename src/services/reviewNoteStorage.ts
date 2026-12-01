import type { ReviewNote } from '@/types/reviewNote'

const STORAGE_KEY = 'ddl-manager:review-notes'
const isDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00`)
  return !Number.isNaN(date.getTime()) &&
    date.getFullYear() === Number(value.slice(0, 4)) &&
    date.getMonth() + 1 === Number(value.slice(5, 7)) &&
    date.getDate() === Number(value.slice(8, 10))
}

/** 与任务存储一样使用 localStorage，但采用独立键，不触碰任务数据。 */
export function loadReviewNotes(): ReviewNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is ReviewNote =>
      item !== null && typeof item === 'object' &&
      typeof item.id === 'string' && typeof item.title === 'string' &&
      typeof item.body === 'string' && isDate(item.date) &&
      typeof item.createdAt === 'string' && typeof item.updatedAt === 'string')
  } catch (error) {
    console.error('[reviewNoteStorage] 读取笔记失败', error)
    return []
  }
}

export function saveReviewNotes(notes: ReviewNote[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
    return true
  } catch (error) {
    console.error('[reviewNoteStorage] 保存笔记失败', error)
    return false
  }
}
