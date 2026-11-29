<script setup lang="ts">
// C 模块：徽章墙。按 store 的真实解锁状态由灰变彩。
import BadgeIcon from './components/BadgeIcon.vue'
import { BADGES } from './data'
import { ensurePinia } from './ensurePinia'
import { useFocusStore } from './focusStore'

ensurePinia()
const store = useFocusStore()

const emit = defineEmits<{
  (e: 'back'): void
}>()
</script>

<template>
  <section class="wall">
    <button type="button" class="back" @click="emit('back')">← 返回专注</button>
    <h2 class="title">我的徽章</h2>
    <div class="sub">完成任务 / 累积专注，点亮全部徽章</div>

    <div class="bwall">
      <div
        v-for="b in BADGES"
        :key="b.key"
        class="badge"
        :class="{ locked: !store.isUnlocked(b.key) }"
      >
        <div class="ic">
          <BadgeIcon :badge-key="b.key" :color="b.color" />
        </div>
        <div class="bn">{{ b.name }}</div>
        <div class="bc">{{ store.isUnlocked(b.key) ? '已获得' : b.cond }}</div>
        <span v-if="!store.isUnlocked(b.key)" class="qm">?</span>
      </div>
    </div>

    <div class="hint">
      每完成一轮专注都会积累经验，经验够了徽章就会自动点亮。坚持住，把六枚徽章都收集齐吧～
    </div>
  </section>
</template>

<style scoped>
.wall { font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif; color: #4a3b2c; background: #fffdf7; border-radius: 12px; padding: 16px; }
.back { background: none; border: none; color: #a08b6e; font-size: 13px; cursor: pointer; padding: 0 0 6px; }
.back:hover { color: #c0651b; }
.title { font-size: 18px; font-weight: 800; color: #6b4e2e; text-align: center; margin-bottom: 4px; }
.sub { font-size: 12px; color: #a08b6e; text-align: center; }
.bwall { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 16px; }
.badge { background: #fffdf7; border: 2px dashed #dcc9a6; border-radius: 16px; padding: 12px 6px; text-align: center; position: relative; }
.badge.locked { filter: grayscale(1); opacity: .45; }
.ic { width: 56px; height: 56px; margin: 0 auto; }
.bn { font-size: 11px; color: #7a6549; margin-top: 6px; font-weight: 700; }
.bc { font-size: 9px; color: #a89170; margin-top: 3px; line-height: 1.3; }
.qm { position: absolute; top: 8px; right: 8px; font-size: 13px; color: #b08a5a; }
.hint { background: #fdf0de; border-left: 3px solid #c0651b; border-radius: 6px; padding: 8px 10px; font-size: 11px; color: #8a5a28; margin-top: 18px; line-height: 1.5; }
</style>
