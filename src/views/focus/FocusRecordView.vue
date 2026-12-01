<script setup lang="ts">
// C 模块：专注记录。展示每轮完成的专注（时长、时间、陪伴宠物），数据来自本模块 store。
import { computed } from 'vue'
import PetFigure from './components/PetFigure.vue'
import { PETS } from './data'
import { ensurePinia } from './ensurePinia'
import { useFocusStore } from './focusStore'
import type { PetKey } from './types'

ensurePinia()
const store = useFocusStore()

const emit = defineEmits<{
  (e: 'back'): void
}>()

const PET_COLOR: Record<PetKey, string> = {
  cat: '#C86A2E',
  dog: '#E0A83C',
  seal: '#5C6165',
}

function petName(key: PetKey): string {
  return PETS.find((p) => p.key === key)?.name ?? '宠物'
}

// 已完成轮数 / 累计分钟直接读 store 统计，记录列表按时间倒序（store 已 unshift）。
const sessions = computed(() => store.sessions)
const totalMinutes = computed(() => store.totalMinutes)

function formatTime(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  const today = new Date()
  const isToday = d.toDateString() === today.toDateString()
  const day = isToday
    ? '今天'
    : `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`
  return `${day} ${p(d.getHours())}:${p(d.getMinutes())}`
}
</script>

<template>
  <section class="records">
    <button type="button" class="back" @click="emit('back')">← 返回专注</button>
    <h2 class="title">专注记录</h2>
    <div class="sub">每一轮认真，都算数</div>

    <div class="stats">
      <div class="stat">
        <div class="num">{{ sessions }}</div>
        <div class="lab">完成轮数</div>
      </div>
      <div class="stat">
        <div class="num">{{ totalMinutes }}</div>
        <div class="lab">累计分钟</div>
      </div>
    </div>

    <div v-if="store.records.length === 0" class="empty">
      <div class="empty-ic">🌱</div>
      <div class="empty-t">还没有专注记录</div>
      <div class="empty-s">完成一轮专注后，这里会记下你和宠物的每一次努力</div>
    </div>

    <div v-else class="list">
      <div v-for="r in store.records" :key="r.id" class="row">
        <div class="pet" :style="{ color: PET_COLOR[r.petKey] }">
          <PetFigure :pet-key="r.petKey" :color="PET_COLOR[r.petKey]" />
        </div>
        <div class="info">
          <div class="mins">专注 {{ r.minutes }} 分钟</div>
          <div v-if="r.taskTitle" class="taskline">关联任务 · {{ r.taskTitle }}</div>
          <div class="meta">
            {{ r.legacy ? '历史专注（时间未记录）' : formatTime(r.finishedAt) }} · {{ petName(r.petKey) }} 陪伴
          </div>
        </div>
        <div class="xp">+20 经验</div>
      </div>
    </div>

    <div class="hint">每一次专注都值得被记住，回头看看，你已经坚持了这么久～</div>
  </section>
</template>

<style scoped>
.records { font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif; color: #4a3b2c; background: #fffdf7; border-radius: 12px; padding: 16px; }
.back { background: none; border: none; color: #a08b6e; font-size: 13px; cursor: pointer; padding: 0 0 6px; }
.back:hover { color: #c0651b; }
.title { font-size: 18px; font-weight: 800; color: #6b4e2e; text-align: center; margin-bottom: 4px; }
.sub { font-size: 12px; color: #a08b6e; text-align: center; }
.stats { display: flex; gap: 12px; margin-top: 16px; }
.stat { flex: 1; background: #fffdf7; border: 2px dashed #dcc9a6; border-radius: 14px; padding: 12px 8px; text-align: center; }
.num { font-size: 26px; font-weight: 800; color: #c0651b; font-variant-numeric: tabular-nums; }
.lab { font-size: 11px; color: #a08b6e; margin-top: 2px; }
.empty { text-align: center; padding: 34px 12px; margin-top: 16px; background: #fffdf7; border: 2px dashed #dcc9a6; border-radius: 16px; }
.empty-ic { font-size: 34px; }
.empty-t { font-size: 14px; font-weight: 700; color: #7a6549; margin-top: 8px; }
.empty-s { font-size: 11px; color: #a89170; margin-top: 6px; line-height: 1.5; }
.list { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; max-height: 340px; overflow-y: auto; }
.row { display: flex; align-items: center; gap: 10px; background: #fffdf7; border: 1.5px solid #e8d9bd; border-radius: 14px; padding: 10px 12px; }
.pet { width: 40px; height: 40px; flex: none; }
.info { flex: 1; min-width: 0; }
.mins { font-size: 13px; font-weight: 700; color: #6b4e2e; }
.taskline { font-size: 11px; color: #c0651b; margin-top: 3px; font-weight: 600; }
.meta { font-size: 10px; color: #a89170; margin-top: 3px; }
.xp { font-size: 11px; font-weight: 700; color: #6e9e7c; white-space: nowrap; }
.hint { background: #fdf0de; border-left: 3px solid #c0651b; border-radius: 6px; padding: 8px 10px; font-size: 11px; color: #8a5a28; margin-top: 18px; line-height: 1.5; }
</style>
