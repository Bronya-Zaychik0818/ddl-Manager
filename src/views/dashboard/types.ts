/** Dashboard 只读取这些字段；共享 Task 可结构化地直接传入。 */
export interface DashboardTask {
  id: string
  title: string
  status: 'todo' | 'in-progress' | 'done'
  createdAt: string
  dueDate?: string
  /** 缺失完成时间时，不用 updatedAt 冒充历史完成时间。 */
  completedAt?: string
}

export interface FocusSession {
  id: string
  startedAt: string
  durationMinutes: number
}
