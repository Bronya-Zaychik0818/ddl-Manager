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
/* 对齐 A/D 公共样式：浅灰卡片 + 细边框，橙色点缀 */
.wall {
  --card: var(--bg);
  font-family: system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--text); font-size: 14px; line-height: 1.6;
  background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 28px 32px; box-sizing: border-box;
}
.wall *{box-sizing:border-box;}
.back { background: none; border: none; color: var(--text); font-size: 13px; cursor: pointer; padding: 0 0 6px; font-family: inherit; }
.back:hover { color: var(--accent); }
.title { font-size: 24px; font-weight: 700; color: var(--text-h); margin: 0 0 5px; }
.sub { font-size: 14px; color: var(--text); }
.bwall { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 20px; }
.badge { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 18px 8px; text-align: center; position: relative; }
.badge.locked { filter: grayscale(1); opacity: .45; }
.ic { width: 56px; height: 56px; margin: 0 auto; }
.ic :deep(svg){width:100%;height:100%;}
.bn { font-size: 12px; color: var(--text-h); margin-top: 8px; font-weight: 600; }
.bc { font-size: 10px; color: var(--text); margin-top: 4px; line-height: 1.4; }
.qm { position: absolute; top: 8px; right: 8px; font-size: 13px; color: var(--text); }
.hint { display:flex;align-items:flex-start;gap:10px;background:var(--accent-bg);border-left:4px solid var(--accent);border-radius:8px;padding:11px 14px;font-size:13px;color:var(--text-h);font-weight:500;line-height:1.55;margin-top:20px; }
.title { font-family: 'STSong', 'Songti SC', 'SimSun', serif; font-size: 30px; }
.badge { border-radius: 5px; }
@media (max-width: 580px) { .wall { padding: 18px 16px; } }
</style>
