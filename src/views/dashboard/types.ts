import type { Task } from '@/types/task'

/** Dashboard 直接读取共享任务模型中的字段。 */
export interface DashboardTask extends Pick<Task, 'id' | 'title' | 'status' | 'createdAt' | 'dueDate'> {
  /** 缺失完成时间时，不用 updatedAt 冒充历史完成时间。 */
  completedAt?: string
}

export interface FocusSession {
  id: string
  finishedAt: string
  durationMinutes: number
}
