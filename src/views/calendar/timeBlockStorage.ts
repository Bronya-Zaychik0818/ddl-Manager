import type { TimeBlock } from './types'

const TIME_BLOCK_STORAGE_KEY = 'ddl-manager:calendar-blocks:v1'

function isTimeBlock(value: unknown): value is TimeBlock {
  if (!value || typeof value !== 'object') {
    return false
  }

  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.taskId === 'string' &&
    typeof item.startAt === 'string' &&
    typeof item.endAt === 'string' &&
    typeof item.createdAt === 'string' &&
    typeof item.updatedAt === 'string' &&
    Number.isFinite(Date.parse(item.startAt)) &&
    Number.isFinite(Date.parse(item.endAt)) &&
    Date.parse(item.endAt) > Date.parse(item.startAt)
  )
}

export function loadTimeBlocks(): TimeBlock[] {
  try {
    const raw = localStorage.getItem(TIME_BLOCK_STORAGE_KEY)
    if (!raw) {
      return []
    }

    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isTimeBlock) : []
  } catch (error) {
    console.error('[calendarStorage] 读取日程失败，按空日程处理', error)
    return []
  }
}

export function saveTimeBlocks(blocks: TimeBlock[]): boolean {
  try {
    localStorage.setItem(TIME_BLOCK_STORAGE_KEY, JSON.stringify(blocks))
    return true
  } catch (error) {
    console.error('[calendarStorage] 保存日程失败', error)
    return false
  }
}
