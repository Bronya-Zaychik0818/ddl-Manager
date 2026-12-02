// C 模块（专注计时与宠物）自用的类型定义，不触碰共享 src/types/

export type PetKey = 'cat' | 'dog' | 'seal'

export interface PetDef {
  key: PetKey
  name: string
  color: string
}

export interface BadgeDef {
  key: string
  name: string
  cond: string
  need: number
  color: string
}

// 一条专注记录：完成一轮专注时自动生成。
// 可选关联 A 的任务：只存 id 与标题快照，不持有任务对象，也不碰 A 的任务数据。
export interface FocusRecord {
  id: string
  minutes: number
  petKey: PetKey
  finishedAt: number // 完成时间戳（Date.now()）
  legacy?: boolean // 由旧版统计迁移而来（当时还没记账），时间为估算
  taskId?: string // 本轮专注关联的任务 id（来自 A 的任务数据）
  taskTitle?: string // 任务标题快照，任务后来改名/删除也不影响历史记录
}

export interface FocusSnapshot {
  petKey: PetKey
  xp: number
  totalMinutes: number
  sessions: number
  records: FocusRecord[]
}
