import type { ReviewNote } from '@/types/reviewNote'
import { dateKey } from './metrics'
import type { DashboardTask, FocusSession } from './types'

/** Read-only fixtures for /dashboard?preview=full and ?preview=empty. */
export function dashboardPreview(now = new Date()): {
  tasks: DashboardTask[]
  focusSessions: FocusSession[]
  notes: ReviewNote[]
} {
  const day = (offset: number, hour = 16) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset, hour).toISOString()
  const tasks: DashboardTask[] = [
    { id: 'preview-1', title: '整理线性代数第二章错题与易混概念', status: 'done', createdAt: day(9), dueDate: dateKey(now), completedAt: day(0, 11) },
    { id: 'preview-2', title: '完成数据库课程的小组汇报提纲', status: 'done', createdAt: day(8), dueDate: dateKey(now), completedAt: day(1) },
    { id: 'preview-3', title: '复查概率论期中练习中的条件概率题', status: 'done', createdAt: day(7), dueDate: dateKey(now), completedAt: day(3) },
    { id: 'preview-4', title: '阅读论文并写下三条方法上的疑问', status: 'done', createdAt: day(6), dueDate: dateKey(now), completedAt: day(5) },
    { id: 'preview-5', title: '准备下周的英语口头展示', status: 'todo', createdAt: day(2), dueDate: dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)) },
    { id: 'preview-6', title: '提交课程项目的第一版报告', status: 'todo', createdAt: day(5), dueDate: dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) },
  ]
  const focusSessions: FocusSession[] = [0, 1, 2, 3, 5, 8, 11, 15, 19, 27, 34, 41].map((offset, i) => ({
    id: `preview-focus-${i}`, finishedAt: day(offset, 10 + i % 7), durationMinutes: [45, 25, 60, 40, 50][i % 5]!,
  }))
  const notes: ReviewNote[] = [
    {
      id: 'preview-note-1', date: dateKey(now), title: '本周复盘：把难题拆成能开始的小步骤',
      body: '这周最明显的进展不是任务数量，而是开始处理那些一直想回避的难题。周二整理线性代数错题时，我把每道题的卡点写成一句话，再回到定义和例题核对。这样做比反复看答案慢一些，却更容易发现自己究竟是概念没理解，还是计算时漏掉条件。\n\n下周希望继续保留每天一段完整的专注时间。遇到做不出来的题，先写下已知条件、目标和尝试过的方法；如果二十分钟后仍没有思路，就去查资料或请教同学，而不是一直停在同一个地方。',
      createdAt: day(0, 19), updatedAt: day(0, 19),
    },
    { id: 'preview-note-2', date: dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3)), title: '概率论练习后的两个问题', body: '条件概率的分母需要先确定样本空间。明天再用树状图复查第三题。', createdAt: day(3, 20), updatedAt: day(3, 20) },
  ]
  return { tasks, focusSessions, notes }
}
