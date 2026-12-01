<script setup lang="ts">
// C 模块：专注计时与宠物（首页/路由由 A 负责，本组件仅提供专注视图）
import { ref, computed, onUnmounted } from 'vue'
import PetFigure from './components/PetFigure.vue'
import { PETS } from './data'
import type { PetKey } from './types'
import { ensurePinia } from './ensurePinia'
import { useFocusStore } from './focusStore'
import { playChime } from './chime'
import { loadFocusTasks, type FocusTaskOption } from './taskBridge'

// store 的 pinia 实例在 useFocusStore() 调用时才需要，故先 ensure 再取用
ensurePinia()
const store = useFocusStore()

const emit = defineEmits<{
  (e: 'open-badges'): void
  (e: 'open-records'): void
}>()

// ---- 关联任务（只读 A 的任务数据，不依赖 A 的 store 文件） ----
const tasks = ref<FocusTaskOption[]>(loadFocusTasks())
const selectedTaskId = ref<string>('')
const selectedTask = computed(() => tasks.value.find((t) => t.id === selectedTaskId.value))

function refreshTasks(): void {
  tasks.value = loadFocusTasks()
  // 当前选中项若已不存在（任务被删/改），清空选择，避免记录关联到无效任务
  if (selectedTaskId.value && !tasks.value.some((t) => t.id === selectedTaskId.value)) {
    selectedTaskId.value = ''
  }
}

// ---- 计时器状态 ----
const PRESETS = [25, 45, 60]
const total = ref(25 * 60)
const left = ref(25 * 60)
const running = ref(false)
let timerId: number | undefined

const timeText = computed(() => {
  const m = Math.floor(left.value / 60)
  const s = left.value % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})

const activePreset = computed(() => PRESETS.find((m) => m * 60 === total.value) ?? null)
const startLabel = computed(() => {
  if (running.value) return '暂停'
  if (left.value < total.value) return '继续专注'
  return '开始专注'
})

function selectMinutes(m: number): void {
  if (running.value) stop()
  total.value = m * 60
  left.value = total.value
}

const customMin = ref('')
function applyCustom(): void {
  const n = Number(customMin.value)
  if (!Number.isInteger(n) || n < 1 || n > 180) {
    toast.value = '请输入 1-180 之间的分钟'
    showToast()
    return
  }
  selectMinutes(n)
  toast.value = `已设为 ${n} 分钟`
  showToast()
}

function start(): void {
  if (running.value) return
  running.value = true
  playChime()
  timerId = window.setInterval(() => {
    left.value -= 1
    if (left.value <= 0) {
      left.value = 0
      stop()
      onComplete()
    }
  }, 1000)
}

function stop(): void {
  running.value = false
  if (timerId !== undefined) {
    window.clearInterval(timerId)
    timerId = undefined
  }
}

function toggle(): void {
  if (running.value) stop()
  else start()
}

function reset(): void {
  stop()
  left.value = total.value
}

function onComplete(): void {
  const minutes = Math.round(total.value / 60)
  const task = selectedTask.value
  store.completeSession(minutes, task ? { id: task.id, title: task.title } : undefined)
  playChime()
  toast.value = task ? `「${task.title}」专注完成！+20 经验` : '专注完成！+20 经验'
  showToast()
  left.value = total.value
}

onUnmounted(() => stop())

// ---- 宠物互动 ----
const quotes = ['加油呀，我陪着你~', '专注的样子最好看啦', '别走神哦，我盯着你呢', '再坚持一下就完成啦', '你超棒的，继续！']
const quoteIdx = ref(0)
const bubble = ref('')
const bubbleOn = ref(false)
const shaking = ref(false)
let bubbleTimer: number | undefined

function petTap(): void {
  shaking.value = false
  window.setTimeout(() => { shaking.value = true }, 0)
  window.setTimeout(() => { shaking.value = false }, 620)
  bubble.value = quotes[quoteIdx.value % quotes.length]
  quoteIdx.value += 1
  bubbleOn.value = true
  if (bubbleTimer !== undefined) window.clearTimeout(bubbleTimer)
  bubbleTimer = window.setTimeout(() => { bubbleOn.value = false }, 2200)
}

function switchPet(key: PetKey): void {
  store.setPet(key)
}

// ---- 轻提示 ----
const toast = ref('')
const toastOn = ref(false)
let toastTimer: number | undefined
function showToast(): void {
  toastOn.value = true
  if (toastTimer !== undefined) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => { toastOn.value = false }, 1800)
}

// ---- 供外部读取的今日专注分钟（首页统计对接用，只读） ----
defineExpose({ totalMinutes: computed(() => store.totalMinutes) })
</script>

<template>
  <section class="focus">
    <div class="toast" :class="{ on: toastOn }">{{ toast }}</div>

    <h2 class="title">专注模式</h2>

    <!-- 宠物舞台 -->
    <div class="petstage">
      <div class="bubble" :class="{ show: bubbleOn }">{{ bubble }}</div>
      <div
        class="pet"
        :class="{ shake: shaking }"
        role="button"
        tabindex="0"
        aria-label="点击宠物互动"
        @click="petTap"
        @keydown.enter="petTap"
      >
        <PetFigure :pet-key="store.petKey" :color="store.currentPet.color" />
      </div>
      <div class="petswitch">
        <button
          v-for="p in PETS"
          :key="p.key"
          type="button"
          class="ps"
          :class="{ on: store.petKey === p.key }"
          @click="switchPet(p.key)"
        >
          {{ p.name }}
        </button>
      </div>
    </div>

    <!-- 关联任务 -->
    <div class="taskpick">
      <div class="tp-head">
        <span class="tp-title">这次专注做什么？</span>
        <button type="button" class="tp-refresh" @click="refreshTasks">刷新任务</button>
      </div>
      <div v-if="tasks.length === 0" class="tp-empty">
        暂无任务可选，直接专注也可以～ 在「任务」页添加后，回来点刷新就能关联了。
      </div>
      <div v-else class="tp-list">
        <button
          type="button"
          class="tp-item"
          :class="{ on: selectedTaskId === '' }"
          @click="selectedTaskId = ''"
        >
          不关联任务
        </button>
        <button
          v-for="t in tasks"
          :key="t.id"
          type="button"
          class="tp-item"
          :class="{ on: selectedTaskId === t.id }"
          @click="selectedTaskId = t.id"
        >
          {{ t.title }}
        </button>
      </div>
    </div>

    <!-- 计时器 -->
    <div class="timer">
      <div class="tnum">{{ timeText }}</div>
      <div class="tlbl">专注时长 · 点开始后宠物陪你一起</div>
      <div class="presets">
        <button
          v-for="m in PRESETS"
          :key="m"
          type="button"
          class="pre"
          :class="{ on: activePreset === m }"
          @click="selectMinutes(m)"
        >
          {{ m }} 分
        </button>
      </div>
      <div class="custom">
        <span>自定义</span>
        <input v-model="customMin" type="number" min="1" max="180" placeholder="分钟" @keydown.enter="applyCustom" />
        <button type="button" @click="applyCustom">设定</button>
      </div>
      <div class="ctrls">
        <button type="button" class="ctrl" @click="toggle">{{ startLabel }}</button>
        <button type="button" class="ctrl sec" @click="reset">重置</button>
      </div>
    </div>

    <!-- 经验 -->
    <div class="xp">
      <div class="xplbl">
        <span>宠物经验值 · Lv.{{ store.level }}</span>
        <span>{{ store.levelProgress }} / 100</span>
      </div>
      <div class="xpbar"><div class="xpfill" :style="{ width: store.levelProgress + '%' }"></div></div>
      <div class="hint">每完成一轮专注才能获得经验，经验达到阈值后徽章会自动点亮。坚持专注，集齐所有徽章吧～</div>
    </div>

    <button type="button" class="badgeEntry" @click="emit('open-badges')">
      <span class="l">🏅 我的徽章</span>
      <span class="r">已解锁 {{ store.unlockedCount }} / 6　→</span>
    </button>

    <button type="button" class="badgeEntry" @click="emit('open-records')">
      <span class="l">📖 专注记录</span>
      <span class="r">共 {{ store.sessions }} 轮 · {{ store.totalMinutes }} 分钟　→</span>
    </button>
  </section>
</template>

<style scoped>
.focus {
  font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
  color: #4a3b2c;
  background: #fffdf7;
  border-radius: 12px;
  padding: 16px;
}
.title { font-size: 18px; font-weight: 800; color: #6b4e2e; text-align: center; }
.petstage {
  display: flex; flex-direction: column; align-items: center;
  background: radial-gradient(circle at 50% 40%, #fff9ec, #f6e9d2);
  border: 2px dashed #dcc9a6; border-radius: 20px; padding: 14px; margin-top: 12px; position: relative;
}
.pet { width: 170px; height: 170px; cursor: pointer; transform-origin: center bottom; }
.pet.shake { animation: shake .6s ease; }
@keyframes shake { 0%,100%{transform:rotate(0)} 20%{transform:rotate(-8deg)} 40%{transform:rotate(7deg)} 60%{transform:rotate(-5deg)} 80%{transform:rotate(3deg)} }
.bubble {
  position: absolute; top: 18px; right: 6px; background: #fffdf7; border: 2px solid #c0651b;
  border-radius: 14px; padding: 8px 12px; font-size: 12px; color: #7a4e22; max-width: 150px;
  opacity: 0; transform: scale(.8); transition: .2s; pointer-events: none; z-index: 3;
}
.bubble.show { opacity: 1; transform: scale(1); }
.petswitch { display: flex; gap: 8px; margin-top: 10px; }
.ps { border: 2px solid #e5d5b8; background: #fffdf7; border-radius: 20px; padding: 6px 12px; font-size: 12px; color: #8a7355; cursor: pointer; }
.ps.on { border-color: #c0651b; color: #c0651b; font-weight: 700; background: #fdf0de; }
.taskpick { background: #fffdf7; border: 2px dashed #dcc9a6; border-radius: 16px; padding: 12px; margin-top: 14px; }
.tp-head { display: flex; align-items: center; justify-content: space-between; }
.tp-title { font-size: 13px; font-weight: 700; color: #6b4e2e; }
.tp-refresh { border: 1px solid #e0cdb0; background: #fdf6e9; color: #8a5a28; border-radius: 8px; padding: 4px 10px; font-size: 11px; cursor: pointer; }
.tp-refresh:hover { border-color: #c0651b; color: #c0651b; }
.tp-empty { font-size: 11px; color: #a89170; line-height: 1.6; margin-top: 10px; }
.tp-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; max-height: 120px; overflow-y: auto; }
.tp-item { border: 1.5px solid #e0cdb0; background: #fffdf7; border-radius: 12px; padding: 6px 12px; font-size: 12px; color: #7a6549; cursor: pointer; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tp-item.on { background: #c0651b; color: #fff; border-color: #c0651b; }
.timer { text-align: center; margin-top: 14px; }
.tnum { font-size: 52px; font-weight: 800; color: #6b4e2e; letter-spacing: 2px; font-variant-numeric: tabular-nums; }
.tlbl { font-size: 11px; color: #a08b6e; margin-top: 2px; }
.presets { display: flex; gap: 8px; justify-content: center; margin-top: 10px; }
.pre { border: 1.5px solid #e0cdb0; background: #fffdf7; border-radius: 12px; padding: 6px 14px; font-size: 12px; color: #7a6549; cursor: pointer; }
.pre.on { background: #c0651b; color: #fff; border-color: #c0651b; }
.custom { display: flex; gap: 6px; justify-content: center; align-items: center; margin-top: 10px; font-size: 12px; color: #8a7355; }
.custom input { width: 56px; border: 1.5px solid #e0cdb0; border-radius: 8px; padding: 5px; text-align: center; font-size: 12px; }
.custom button { border: 1.5px solid #c0651b; background: #fdf0de; color: #c0651b; border-radius: 8px; padding: 5px 10px; font-size: 12px; cursor: pointer; }
.ctrls { display: flex; gap: 10px; justify-content: center; margin-top: 12px; }
.ctrl { background: #c0651b; color: #fff; border: none; border-radius: 12px; padding: 9px 22px; font-size: 13px; font-weight: 700; cursor: pointer; }
.ctrl.sec { background: #f0e2cb; color: #8a5a28; }
.xp { margin-top: 14px; }
.xplbl { display: flex; justify-content: space-between; font-size: 12px; color: #8a7355; }
.xpbar { height: 14px; background: #efe2cb; border-radius: 10px; margin-top: 6px; overflow: hidden; border: 1px solid #e0cdb0; }
.xpfill { height: 100%; background: linear-gradient(90deg, #e0a83c, #c0651b); border-radius: 10px; transition: width .4s ease; }
.hint { background: #fdf0de; border-left: 3px solid #c0651b; border-radius: 6px; padding: 8px 10px; font-size: 11px; color: #8a5a28; margin-top: 10px; line-height: 1.5; }
.badgeEntry { display: flex; align-items: center; justify-content: space-between; width: 100%; background: #fffdf7; border: 2px dashed #dcc9a6; border-radius: 14px; padding: 12px 14px; margin-top: 14px; cursor: pointer; }
.badgeEntry .l { font-size: 13px; font-weight: 700; color: #6b4e2e; }
.badgeEntry .r { font-size: 11px; color: #a08b6e; }
.toast { position: absolute; left: 50%; top: 30%; transform: translateX(-50%) scale(.8); background: #6b4e2e; color: #fff6e8; padding: 10px 18px; border-radius: 20px; font-size: 13px; font-weight: 700; opacity: 0; transition: .25s; z-index: 20; pointer-events: none; white-space: nowrap; }
.toast.on { opacity: 1; transform: translateX(-50%) scale(1); }
</style>
