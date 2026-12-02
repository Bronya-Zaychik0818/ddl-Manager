/**
 * 任务领域模型：全项目唯一的数据合同。
 *
 * A/B/C/D 四个模块都从本文件导入类型，不要各自再定义一份。
 * 任何字段增删或类型改名，都要先通知受影响的成员，再同步修改实现。
 */

/**
 * 优先级，只允许这三个值。
 * - `low`：不急，可以往后放
 * - `medium`：默认优先级，新建任务的缺省值
 * - `high`：要优先处理
 */
export type TaskPriority = 'low' | 'medium' | 'high'

/**
 * 任务状态，按“未开始 → 进行中 → 已完成”流转。
 * `in-progress` 带连字符，是字符串联合而不是枚举，
 * 避免 runtime 依赖，也能直接存进 localStorage。
 */
export type TaskStatus = 'todo' | 'in-progress' | 'done'

/**
 * 一条完整任务（持久化形态）。
 *
 * 日期字段统一用可排序的 ISO 字符串：
 * - 纯日期：`2026-11-28`
 * - 带时间：`2026-11-28T14:30:00.000Z`
 * 页面可以本地化显示，但 Store 里不要混入中文日期。
 */
export interface Task {
  /** 稳定且唯一的 id，创建时生成，之后不再改变 */
  id: string
  /** 标题，必填，页面上是主信息 */
  title: string
  /** 可选描述，补充说明用 */
  description?: string
  /** 截止日期，ISO 字符串，可选 */
  dueDate?: string
  /** 优先级，创建时必须补齐，默认 `medium` */
  priority: TaskPriority
  /** 状态，创建时必须补齐，默认 `todo` */
  status: TaskStatus
  /** 前置任务 id 列表，依赖关系用；没有依赖就是空数组 */
  dependencyIds: string[]
  /** 创建时间，ISO 字符串，由 Store 生成 */
  createdAt: string
  /** 最后更新时间，ISO 字符串，每次写操作都要更新 */
  updatedAt: string
  /**
   * 完成时间，ISO 字符串，可选。
   * 只在状态首次变为 `done` 时由 Store 写入；从 `done` 改回未完成时清除；
   * 再次完成会写入新的时间。旧数据里已完成但没有这个字段的，
   * 保持 undefined，不要用 `updatedAt` 反推。
   */
  completedAt?: string
}

/**
 * 创建任务时页面提交的输入。
 * 只包含用户能填的字段，`id`、`status`、时间戳、依赖默认值由 Store 补齐。
 */
export interface CreateTaskInput {
  /** 标题，必填 */
  title: string
  description?: string
  dueDate?: string
  /** 不传时按 `medium` 处理 */
  priority?: TaskPriority
  /** 不传时按 `[]` 处理 */
  dependencyIds?: string[]
}

/**
 * 更新任务的输入：任意可改字段的组合。
 * `status` 单独列出，因为 `CreateTaskInput` 里没有它（新建一律 `todo`）。
 */
export type UpdateTaskInput = Partial<CreateTaskInput> & {
  status?: TaskStatus
}

/**
 * 筛选条件，全部可选，`'all'` 表示该维度不过滤。
 * `dueDate` 目前按“指定日期当天”理解，具体比较逻辑在 Store 的 `filterTasks` 里实现。
 */
export interface TaskFilter {
  /** 关键字，匹配标题或描述，大小写不敏感 */
  keyword?: string
  /** 状态筛选，`'all'` 或缺省表示不限 */
  status?: TaskStatus | 'all'
  /** 优先级筛选，`'all'` 或缺省表示不限 */
  priority?: TaskPriority | 'all'
  /** 截止日期筛选，ISO 日期字符串 */
  dueDate?: string
}
