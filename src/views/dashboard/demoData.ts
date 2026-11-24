import type { DashboardTask, FocusSession } from './types'

export function createDemoData(now = new Date()): { tasks: DashboardTask[]; focusSessions: FocusSession[] } {
  const at = (daysAgo: number, hour = 10) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour)
    return date.toISOString()
  }
  const names = ['完成课程笔记', '整理项目需求', '复习算法练习', '提交实验报告', '阅读论文', '规划下周任务', '检查日历安排', '更新学习计划', '完成前端练习', '整理错题']
  const tasks: DashboardTask[] = names.map((title, index) => ({
    id: `demo-task-${index}`,
    title,
    status: index < 7 ? 'done' : index === 7 ? 'in-progress' : 'todo',
    createdAt: at(14 - index),
    ...(index < 7 ? { completedAt: at(index * 2, 9 + index) } : { dueDate: at(index === 8 ? 2 : -2) }),
  }))
  const focusSessions: FocusSession[] = Array.from({ length: 20 }, (_, index) => ({
    id: `demo-focus-${index}`,
    startedAt: at(index * 2, 8 + index % 7),
    durationMinutes: [25, 40, 50, 30, 60][index % 5]!,
  }))
  return { tasks, focusSessions }
}
