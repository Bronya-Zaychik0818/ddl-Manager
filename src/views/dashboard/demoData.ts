import type { FocusSession } from './types'

/** 专注模块尚无共享记录源；仅供 Dashboard 明确标注的演示数据。 */
export function createDemoFocusSessions(now = new Date()): FocusSession[] {
  const at = (daysAgo: number, hour = 10) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour)
    return date.toISOString()
  }
  const focusSessions: FocusSession[] = Array.from({ length: 20 }, (_, index) => ({
    id: `demo-focus-${index}`,
    finishedAt: at(index * 2, 8 + index % 7),
    durationMinutes: [25, 40, 50, 30, 60][index % 5]!,
  }))
  return focusSessions
}
