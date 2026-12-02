import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  CreateTaskInput,
  Task,
  TaskFilter,
  TaskPriority,
  TaskStatus,
  UpdateTaskInput,
} from '@/types/task'
import { loadTasks, saveTasks } from '@/services/taskStorage'

/** 当前时间的 ISO 字符串，统一由 Store 生成，组件不要自己拼时间戳 */
function nowIso(): string {
  return new Date().toISOString()
}

/**
 * 生成稳定唯一 id。
 * 优先 `crypto.randomUUID()`，旧环境（或非 https）下降级成时间戳 + 随机串，
 * 降级方案只要求“同一浏览器内不重复”，不保证跨设备唯一。
 */
function createTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']
/** 状态流转顺序：未开始 → 进行中 → 已完成 → 未开始 */
const STATUS_CYCLE: TaskStatus[] = ['todo', 'in-progress', 'done']

/**
 * 把存储读出来的“半成品”补成完整任务。
 * 手改过 localStorage、旧版本数据、缺字段的记录都会走这里，
 * 缺什么补什么，避免页面渲染到 undefined。
 */
function normalizeTask(raw: Partial<Task>): Task {
  const timestamp = nowIso()
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : createTaskId(),
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : '未命名任务',
    description: typeof raw.description === 'string' ? raw.description : undefined,
    dueDate: typeof raw.dueDate === 'string' ? raw.dueDate : undefined,
    priority:
      raw.priority && PRIORITIES.includes(raw.priority) ? raw.priority : 'medium',
    status:
      raw.status && STATUS_CYCLE.includes(raw.status) ? raw.status : 'todo',
    dependencyIds: Array.isArray(raw.dependencyIds) ? [...raw.dependencyIds] : [],
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : timestamp,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : timestamp,
    // 旧数据没有完成时间就保持 undefined，不拿 updatedAt 去猜
    completedAt:
      typeof raw.completedAt === 'string' && raw.completedAt
        ? raw.completedAt
        : undefined,
  }
}

/**
 * 固定排序规则（指南约定，不给调用方选择）：
 * 1. 未完成的任务排在已完成之前
 * 2. 有截止日期的按日期升序，日期早的在前；没有截止日期的排最后
 * 3. 截止情况相同的时候，更新时间新的在前
 *
 * 返回新数组，不修改传入的列表。
 */
function sortTasks(list: Task[]): Task[] {
  return [...list].sort((a, b) => {
    const doneDiff =
      (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0)
    if (doneDiff !== 0) {
      return doneDiff
    }

    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate < b.dueDate ? -1 : 1
    }
    if (a.dueDate && !b.dueDate) {
      return -1
    }
    if (!a.dueDate && b.dueDate) {
      return 1
    }

    return b.updatedAt.localeCompare(a.updatedAt)
  })
}

/**
 * 全局唯一的任务 Store。
 * 组件通过它读写任务，不要直接碰 localStorage，也不要自己复制一份任务数组。
 */
export const useTaskStore = defineStore('task', () => {
  const tasks = ref<Task[]>([])

  /** 当前全部任务（原始顺序，未排序） */
  const allTasks = computed(() => tasks.value)

  /** 已完成任务，给统计和 Dashboard 用 */
  const completedTasks = computed(() =>
    tasks.value.filter((task) => task.status === 'done'),
  )

  /** 把存储里的任务读进内存并补齐默认值 */
  function initialize(): void {
    tasks.value = loadTasks().map((raw) => normalizeTask(raw))
  }

  /** 写操作统一出口：先改内存，再整体落盘 */
  function persist(): void {
    saveTasks(tasks.value)
  }

  /**
   * 新建任务，返回创建好的完整对象。
   * 表单没填的字段在这里补默认值：状态 `todo`、优先级 `medium`、依赖 `[]`。
   */
  function addTask(input: CreateTaskInput): Task {
    const timestamp = nowIso()
    const task: Task = {
      id: createTaskId(),
      title: input.title.trim(),
      description: input.description,
      dueDate: input.dueDate,
      priority: input.priority ?? 'medium',
      status: 'todo',
      dependencyIds: input.dependencyIds ? [...input.dependencyIds] : [],
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    tasks.value = [task, ...tasks.value]
    persist()
    return task
  }

  /**
   * 更新任务的部分字段。
   * 只改传进来的字段，`undefined` 不会被当成“清空”，
   * 所以表单只提交变化项也没问题。
   *
   * 找不到任务时抛错，不静默返回：调用方必须接住并给用户提示，
   * 否则页面会以为改动成功。B/C/D 调用时请先 getTaskById 判断或 try/catch。
   */
  function updateTask(id: string, input: UpdateTaskInput): void {
    const index = tasks.value.findIndex((task) => task.id === id)
    const current = index === -1 ? undefined : tasks.value[index]

    if (!current) {
      throw new Error(`[taskStore] updateTask: 找不到任务 ${id}`)
    }

    const next: Task = { ...current }
    if (input.title !== undefined) {
      next.title = input.title.trim()
    }
    if (input.description !== undefined) {
      next.description = input.description
    }
    if (input.dueDate !== undefined) {
      next.dueDate = input.dueDate
    }
    if (input.priority !== undefined) {
      next.priority = input.priority
    }
    if (input.status !== undefined) {
      // 完成时间只在状态真正变化时维护：首次完成写入，
      // 撤销完成时清除，再次完成覆盖成新的时间
      if (input.status !== current.status) {
        if (input.status === 'done') {
          next.completedAt = nowIso()
        } else {
          delete next.completedAt
        }
      }
      next.status = input.status
    }
    if (input.dependencyIds !== undefined) {
      next.dependencyIds = [...input.dependencyIds]
    }
    next.updatedAt = nowIso()

    tasks.value[index] = next
    persist()
  }

  /**
   * 删除任务。
   * 同时要把其他任务里指向它的依赖清掉，否则会留下指向“不存在的任务”的脏 id。
   * 被连带修改的任务也要刷新 updatedAt。
   *
   * 找不到任务时抛错，调用方需要接住；删除前请先在页面里做二次确认。
   */
  function deleteTask(id: string): void {
    if (!tasks.value.some((task) => task.id === id)) {
      throw new Error(`[taskStore] deleteTask: 找不到任务 ${id}`)
    }

    const timestamp = nowIso()
    tasks.value = tasks.value
      .filter((task) => task.id !== id)
      .map((task) =>
        task.dependencyIds.includes(id)
          ? {
              ...task,
              dependencyIds: task.dependencyIds.filter(
                (dependencyId) => dependencyId !== id,
              ),
              updatedAt: timestamp,
            }
          : task,
      )
    persist()
  }

  /**
   * 按 未开始 → 进行中 → 已完成 → 未开始 循环切换状态。
   * 如果页面要的是“勾选完成”，直接用 `updateTask(id, { status: 'done' })`，
   * 不要指望这里一步到位。
   */
  function toggleTaskStatus(id: string): void {
    const task = tasks.value.find((item) => item.id === id)
    if (!task) {
      throw new Error(`[taskStore] toggleTaskStatus: 找不到任务 ${id}`)
    }

    const currentIndex = STATUS_CYCLE.indexOf(task.status)
    const nextStatus = STATUS_CYCLE[(currentIndex + 1) % STATUS_CYCLE.length] ?? 'todo'

    task.status = nextStatus
    // 与 updateTask 保持同一套完成时间规则
    if (nextStatus === 'done') {
      task.completedAt = nowIso()
    } else {
      delete task.completedAt
    }
    task.updatedAt = nowIso()
    persist()
  }

  /** 按 id 查任务，找不到返回 undefined */
  function getTaskById(id: string): Task | undefined {
    return tasks.value.find((task) => task.id === id)
  }

  /**
   * 按条件筛选，返回排序后的新数组，不修改 Store 里的原始顺序。
   * - `keyword`：标题或描述包含即可，忽略大小写和首尾空格
   * - `status` / `priority`：传 `'all'` 或不传表示不过滤
   * - `dueDate`：按“截止日期是这一天”匹配，只比较日期部分
   */
  function filterTasks(filter: TaskFilter = {}): Task[] {
    const keyword = filter.keyword?.trim().toLowerCase() ?? ''

    const matched = tasks.value.filter((task) => {
      if (keyword) {
        const title = task.title.toLowerCase()
        const description = task.description?.toLowerCase() ?? ''
        if (!title.includes(keyword) && !description.includes(keyword)) {
          return false
        }
      }

      if (filter.status && filter.status !== 'all' && task.status !== filter.status) {
        return false
      }

      if (
        filter.priority &&
        filter.priority !== 'all' &&
        task.priority !== filter.priority
      ) {
        return false
      }

      if (filter.dueDate) {
        // 任务可能只存了 `2026-11-28T14:30:00.000Z`，取前 10 位就是日期部分
        const taskDay = task.dueDate?.slice(0, 10)
        if (taskDay !== filter.dueDate) {
          return false
        }
      }

      return true
    })

    return sortTasks(matched)
  }

  /**
   * 用一整套任务覆盖当前数据，导入、重置或联调外部数据时用。
   * 传入项同样会补默认值和生成自增时间戳。
   */
  function replaceTasks(nextTasks: Task[]): void {
    tasks.value = nextTasks.map((task) => normalizeTask(task))
    persist()
  }

  return {
    tasks,
    allTasks,
    completedTasks,
    initialize,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskStatus,
    getTaskById,
    filterTasks,
    replaceTasks,
  }
})
