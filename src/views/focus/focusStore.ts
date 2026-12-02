// C 模块专注 store：宠物切换 / 经验 / 徽章解锁 / 专注统计 / 专注记录
// 只管理本模块状态，不读取、不重复定义共享任务数据。
// 数据落在浏览器 localStorage，集中在此文件处理，不散落在组件里。
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { PETS, BADGES, XP_PER_SESSION } from './data'
import { toFocusSessions } from './dashboardBridge'
import type { PetKey, FocusRecord, FocusSnapshot } from './types'

const STORAGE_KEY = 'ddl-focus-state-v1'
const MAX_RECORDS = 200 // 只留最近 200 条，避免 localStorage 无限膨胀

let seq = 0
function makeId(): string {
  seq += 1
  return `${Date.now()}-${seq}`
}

function load(): FocusSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FocusSnapshot>
      const petKey = PETS.some((p) => p.key === parsed.petKey) ? (parsed.petKey as PetKey) : 'cat'
      const xp = typeof parsed.xp === 'number' && parsed.xp >= 0 ? parsed.xp : 0
      const totalMinutes = typeof parsed.totalMinutes === 'number' && parsed.totalMinutes >= 0 ? parsed.totalMinutes : 0
      const sessions = typeof parsed.sessions === 'number' && parsed.sessions >= 0 ? parsed.sessions : 0

      let records: FocusRecord[] = Array.isArray(parsed.records) ? parsed.records : []
      // 旧数据迁移：早期版本只存了统计、没有明细。若有轮数却无记录，
      // 用统计补生成一条"历史记录"（时间标记为当时，宠物按当前，标注 legacy），
      // 让统计与列表自洽；之后每轮新专注都会正常记账。
      if (records.length === 0 && sessions > 0) {
        records = [{
          id: `legacy-${sessions}-${totalMinutes}`,
          minutes: totalMinutes,
          petKey,
          finishedAt: Date.now(),
          legacy: true,
        }]
      }
      return { petKey, xp, totalMinutes, sessions, records }
    }
  } catch {
    // 数据损坏时回退到默认值，不影响使用
  }
  return { petKey: 'cat', xp: 0, totalMinutes: 0, sessions: 0, records: [] }
}

export const useFocusStore = defineStore('focus', () => {
  const saved = load()
  const petKey = ref<PetKey>(saved.petKey)
  const xp = ref<number>(saved.xp)
  const totalMinutes = ref<number>(saved.totalMinutes)
  const sessions = ref<number>(saved.sessions)
  const records = ref<FocusRecord[]>(saved.records)

  function persist(): void {
    const snap: FocusSnapshot = {
      petKey: petKey.value,
      xp: xp.value,
      totalMinutes: totalMinutes.value,
      sessions: sessions.value,
      records: records.value,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snap))
    } catch {
      // 隐私模式下写入失败时静默处理
    }
  }

  const currentPet = computed(() => PETS.find((p) => p.key === petKey.value) ?? PETS[0])

  const level = computed(() => Math.floor(xp.value / 100) + 1)
  const levelProgress = computed(() => xp.value % 100)

  // 徽章是否解锁：全部按真实条件（need 经验 / 轮数 / 分钟）判定。
  function isUnlocked(key: string): boolean {
    switch (key) {
      case 'novice':
        return sessions.value >= 1
      case 'learn':
        return totalMinutes.value >= 30
      default: {
        const badge = BADGES.find((b) => b.key === key)
        return badge ? xp.value >= badge.need : false
      }
    }
  }

  const unlockedCount = computed(() => BADGES.filter((b) => isUnlocked(b.key)).length)

  // 供 D 模块 Dashboard 直接使用：把本模块记录转成她要的 FocusSession[]。
  // 她那边读 focus.dashboardSessions 即可，不用自己转换字段或 import 我们的模块文件。
  const dashboardSessions = computed(() => toFocusSessions(records.value))

  function setPet(key: PetKey): void {
    petKey.value = key
    persist()
  }

  // 完成一轮专注：累加统计与经验、记一笔，唯一加经验入口。
  // task 可选：传入时把任务 id 与标题快照写进记录，供统计与记录页关联展示。
  function completeSession(minutes: number, task?: { id: string; title: string }): void {
    sessions.value += 1
    totalMinutes.value += minutes
    xp.value += XP_PER_SESSION
    records.value.unshift({
      id: makeId(),
      minutes,
      petKey: petKey.value,
      finishedAt: Date.now(),
      ...(task ? { taskId: task.id, taskTitle: task.title } : {}),
    })
    if (records.value.length > MAX_RECORDS) {
      records.value = records.value.slice(0, MAX_RECORDS)
    }
    persist()
  }

  return {
    petKey,
    xp,
    totalMinutes,
    sessions,
    records,
    currentPet,
    level,
    levelProgress,
    unlockedCount,
    dashboardSessions,
    isUnlocked,
    setPet,
    completeSession,
  }
})
