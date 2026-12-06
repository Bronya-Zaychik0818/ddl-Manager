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
/* 对齐 A/D 公共样式：浅灰卡片 + 细边框，橙色点缀 */
.records {
  --card: var(--bg);
  font-family: system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--text); font-size: 14px; line-height: 1.6;
  background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 28px 32px; box-sizing: border-box;
}
.records *{box-sizing:border-box;}
.back { background: none; border: none; color: var(--text); font-size: 13px; cursor: pointer; padding: 0 0 6px; font-family: inherit; }
.back:hover { color: var(--accent); }
.title { font-size: 24px; font-weight: 700; color: var(--text-h); margin: 0 0 5px; }
.sub { font-size: 14px; color: var(--text); }
.stats { display: flex; gap: 18px; margin-top: 20px; }
.stat { flex: 1; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }
.num { font-size: 30px; font-weight: 700; color: var(--text-h); font-variant-numeric: tabular-nums; line-height: 1.1; }
.lab { font-size: 12px; color: var(--text); margin-top: 6px; }
.empty { text-align: center; padding: 34px 12px; margin-top: 18px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; }
.empty-ic { font-size: 34px; }
.empty-t { font-size: 14px; font-weight: 600; color: var(--text-h); margin-top: 8px; }
.empty-s { font-size: 12px; color: var(--text); margin-top: 6px; line-height: 1.5; }
.list { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; max-height: 420px; overflow-y: auto; }
.row { display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
.pet { width: 42px; height: 42px; flex: none; }
.pet :deep(svg){width:100%;height:100%;}
.info { flex: 1; min-width: 0; }
.mins { font-size: 13px; font-weight: 600; color: var(--text-h); }
.taskline { font-size: 11px; color: var(--accent); margin-top: 3px; font-weight: 600; }
.meta { font-size: 11px; color: var(--text); margin-top: 3px; }
.xp { font-size: 11px; font-weight: 600; color: #2f9e7d; white-space: nowrap; }
.hint { display:flex;align-items:flex-start;gap:10px;background:var(--accent-bg);border-left:4px solid var(--accent);border-radius:8px;padding:11px 14px;font-size:13px;color:var(--text-h);font-weight:500;line-height:1.55;margin-top:20px; }
.title { font-family: 'STSong', 'Songti SC', 'SimSun', serif; font-size: 30px; }
.stat, .empty, .row { background: var(--card); border-radius: 5px; }
@media (max-width: 580px) { .records { padding: 18px 16px; } }
</style>
