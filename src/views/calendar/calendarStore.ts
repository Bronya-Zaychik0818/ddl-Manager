import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { loadTimeBlocks, saveTimeBlocks } from './timeBlockStorage'
import { validateRange } from './calendarTime'
import type { ScheduleRange, TimeBlock } from './types'

function nowIso(): string {
  return new Date().toISOString()
}

function createBlockId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `block-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export const useCalendarStore = defineStore('calendar', () => {
  const blocks = ref<TimeBlock[]>([])
  const initialized = ref(false)
  const storageHealthy = ref(true)

  const allBlocks = computed(() => blocks.value)

  function persist(): void {
    storageHealthy.value = saveTimeBlocks(blocks.value)
  }

  function initialize(): void {
    if (initialized.value) {
      return
    }
    blocks.value = loadTimeBlocks()
    initialized.value = true
  }

  function scheduleTask(taskId: string, range: ScheduleRange): TimeBlock {
    const error = validateRange(range)
    if (!taskId || error) throw new Error(error ?? '任务不存在')
    const startAt = new Date(range.startAt).toISOString()
    const endAt = new Date(range.endAt).toISOString()

    const existing = blocks.value.find(
      (block) => block.taskId === taskId && block.startAt === startAt && block.endAt === endAt,
    )
    if (existing) {
      return existing
    }

    const timestamp = nowIso()
    const block: TimeBlock = {
      id: createBlockId(),
      taskId,
      startAt,
      endAt,
      color: range.color,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    blocks.value = [...blocks.value, block]
    persist()
    return block
  }

  function rescheduleBlock(id: string, range: ScheduleRange): void {
    const index = blocks.value.findIndex((block) => block.id === id)
    const current = index === -1 ? undefined : blocks.value[index]
    const error = validateRange(range)
    if (!current || error) throw new Error(error ?? '日程已经不存在')
    blocks.value[index] = {
      ...current,
      startAt: new Date(range.startAt).toISOString(),
      endAt: new Date(range.endAt).toISOString(),
      color: range.color,
      updatedAt: nowIso(),
    }
    persist()
  }

  function removeBlock(id: string): void {
    blocks.value = blocks.value.filter((block) => block.id !== id)
    persist()
  }

  function removeBlocksByTaskId(taskId: string): void {
    const next = blocks.value.filter((block) => block.taskId !== taskId)
    if (next.length === blocks.value.length) {
      return
    }
    blocks.value = next
    persist()
  }

  function pruneUnknownTasks(validTaskIds: Set<string>): void {
    const next = blocks.value.filter((block) => validTaskIds.has(block.taskId))
    if (next.length === blocks.value.length) {
      return
    }
    blocks.value = next
    persist()
  }

  return {
    allBlocks,
    initialized,
    storageHealthy,
    initialize,
    scheduleTask,
    rescheduleBlock,
    removeBlock,
    removeBlocksByTaskId,
    pruneUnknownTasks,
  }
})
