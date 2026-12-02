// 对接 D 模块 Dashboard 的专注数据格式（src/views/dashboard/types.ts）。
// 字段与她的 FocusSession 完全一致，TypeScript 结构化类型，传 props 时兼容。
import type { FocusRecord } from './types'

/** 与她 Dashboard 的 FocusSession 字段完全一致。 */
export interface DashboardFocusSession {
  id: string
  finishedAt: string
  durationMinutes: number
}

/**
 * 把 C 模块的专注记录转换成 Dashboard 需要的 focusSessions。
 * 统一按「专注完成时的本地日期」归档：直接用记录里的 finishedAt，
 * 不再用「完成时间 - 时长」反推不存在的开始时间。
 */
export function toFocusSessions(records: FocusRecord[]): DashboardFocusSession[] {
  return records.map((r) => {
    const minutes = Math.max(0, r.minutes)
    return {
      id: r.id,
      finishedAt: new Date(r.finishedAt).toISOString(),
      durationMinutes: minutes,
    }
  })
}
