// 对接 D 模块 Dashboard 的专注数据格式。
// 她那边定义 FocusSession = { id, startedAt(ISO 字符串), durationMinutes }（src/views/dashboard/types.ts）。
// C 分支比她的分支早，没有那个文件，所以这里镜像一份结构类型，不 import，
// 保证 C 模块独立预览能编译；TypeScript 是结构化类型，传给她的 props 时完全兼容。
import type { FocusRecord } from './types'

/** 与她 Dashboard 的 FocusSession 字段完全一致。 */
export interface DashboardFocusSession {
  id: string
  startedAt: string
  durationMinutes: number
}

/**
 * 把 C 模块的专注记录转换成 Dashboard 需要的 focusSessions。
 * 她的 todayFocus / 热力图 / 历史都按 startedAt 是哪一天来聚合，
 * 而我们只存了完成时间，所以这里用「完成时间 - 专注时长」反推开始时间，
 * 跨午夜的专注才会算在开始那天，符合 startedAt 的语义。
 */
export function toFocusSessions(records: FocusRecord[]): DashboardFocusSession[] {
  return records.map((r) => {
    const minutes = Math.max(0, r.minutes)
    const startedAt = new Date(r.finishedAt - minutes * 60_000).toISOString()
    return {
      id: r.id,
      startedAt,
      durationMinutes: minutes,
    }
  })
}
