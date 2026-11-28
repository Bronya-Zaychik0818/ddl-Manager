import type { Task } from '@/types/task'

/**
 * localStorage 中任务数组的键名。
 * 全项目只有这个文件直接碰 localStorage，组件和 Store 都走这里的函数。
 */
const TASK_STORAGE_KEY = 'ddl-manager:tasks'

/**
 * 读取已保存的任务列表。
 *
 * 三种异常都收敛成空数组，保证页面不会因为脏数据白屏：
 * - 没有存储过：返回 `[]`
 * - JSON 解析失败（手改坏了、被别的程序写脏了）：记录错误后返回 `[]`
 * - 解析出来不是数组（旧版本格式、写错了键）：记录错误后返回 `[]`
 *
 * 注意这里只做“顶层是不是数组”的校验，元素内部字段不做补全，
 * 因为默认值和字段合法性属于 Store 的职责，服务层越界会让两处逻辑打架。
 */
export function loadTasks(): Task[] {
  let raw: string | null = null

  try {
    raw = localStorage.getItem(TASK_STORAGE_KEY)
  } catch (error) {
    // 隐私模式或浏览器策略禁用存储时，getItem 也可能抛异常
    console.error('[taskStorage] 读取存储失败，按空列表处理', error)
    return []
  }

  // 空字符串和 null 都算“没有数据”
  if (!raw) {
    return []
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    console.error('[taskStorage] 任务数据不是合法 JSON，已忽略', error)
    return []
  }

  if (!Array.isArray(parsed)) {
    console.error('[taskStorage] 存储内容不是任务数组，已忽略', parsed)
    return []
  }

  // 数组形状已确认，元素字段由 Store 在 initialize 时补齐默认值
  return parsed as Task[]
}

/**
 * 整体覆盖写入任务数组。
 *
 * 只序列化任务本身，筛选条件、表单草稿、UI 状态都不进来，
 * 否则换设备或清缓存时会把临时状态当成数据带过去。
 *
 * 写入失败（超出配额、隐私模式）只记录错误，不向上抛：
 * 内存里的任务仍然是可用的，不该因为存不下就让整个操作失败。
 */
export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks))
  } catch (error) {
    console.error('[taskStorage] 任务保存失败，本次数据只留在内存中', error)
  }
}

/**
 * 清空已保存的任务。
 * 删除全部任务或需要重置数据时使用，等同把存储键移除。
 */
export function clearTasks(): void {
  try {
    localStorage.removeItem(TASK_STORAGE_KEY)
  } catch (error) {
    console.error('[taskStorage] 清空存储失败', error)
  }
}
