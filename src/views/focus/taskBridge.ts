// C 模块任务桥接：读取 A 的任务列表（只读），不 import A 的 store/类型。
// 原因：C 分支基点较早，独立预览时 A 的 src/stores/task.ts 并不存在，
// 直接 import 会导致 C 模块无法独立编译。这里改为读 A 落盘的任务数据，
// 合并进 main 后自然能读到真实任务，独立预览时读到空列表也不报错。

export interface FocusTaskOption {
  id: string
  title: string
  status: string
}

const TASK_STORAGE_KEY = 'ddl-manager:tasks'

/** 读取 A 保存的任务，只保留专注选择需要的字段；任何异常都收敛成空数组。 */
export function loadFocusTasks(): FocusTaskOption[] {
  try {
    const raw = localStorage.getItem(TASK_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is Record<string, unknown> => {
        if (!item || typeof item !== 'object') return false
        const t = item as Record<string, unknown>
        return typeof t.id === 'string' && typeof t.title === 'string'
      })
      .map((t) => ({
        id: t.id as string,
        title: (t.title as string).trim() || '未命名任务',
        status: typeof t.status === 'string' ? t.status : 'todo',
      }))
  } catch {
    return []
  }
}
