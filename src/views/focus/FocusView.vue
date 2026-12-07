<script setup lang="ts">
// C 模块：专注计时与宠物（首页/路由由 A 负责，本组件仅提供专注视图）
import { ref, computed, onUnmounted, onMounted, nextTick, watch } from 'vue'
import { storeToRefs } from 'pinia'
import PetFigure from './components/PetFigure.vue'
import BadgeIcon from './components/BadgeIcon.vue'
import BadgeWallView from './BadgeWallView.vue'
import { PETS, BADGES } from './data'
import type { PetKey } from './types'
import { ensurePinia } from './ensurePinia'
import { useFocusStore } from './focusStore'
import { playChime } from './chime'
import { useTaskStore } from '@/stores/task'

// store 的 pinia 实例在 useFocusStore() 调用时才需要，故先 ensure 再取用
ensurePinia()
const store = useFocusStore()

// 任务列表直接读 A 的响应式 Task Store（main.ts 已全局 initialize），任务页改动即时联动
const taskStore = useTaskStore()
const { allTasks } = storeToRefs(taskStore)

// 视图切换：专注页 / 徽章墙（专注记录已并入主页记录卡，不再单独成页）
type View = 'focus' | 'badges'
const view = ref<View>('focus')
function goto(v: View): void {
  view.value = v
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// ---- 关联任务（读 A 的响应式 Task Store，任务页改动即时联动） ----
const selectedTaskId = ref<string>('')
// 选中项被删掉时 selectedTask 为 undefined，完成时自动不关联
const selectedTask = computed(() => allTasks.value.find((t) => t.id === selectedTaskId.value))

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

onUnmounted(() => {
  stop()
  window.removeEventListener('resize', fitRecordHeight)
})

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

// ---- 页面展示用派生数据 ----
// 状态栏：专注中 / 空闲中
const statusText = computed(() => (running.value ? '专注中' : '空闲中'))
// 今日专注分钟：按完成时间的本地日期聚合记录
const todayMinutes = computed(() => {
  const today = new Date().toDateString()
  return store.records.reduce((sum, r) => {
    return new Date(r.finishedAt).toDateString() === today ? sum + r.minutes : sum
  }, 0)
})
const todaySessions = computed(() => {
  const today = new Date().toDateString()
  return store.records.filter((r) => new Date(r.finishedAt).toDateString() === today).length
})
function recordTime(ts: number): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function petName(key: PetKey): string {
  return PETS.find((p) => p.key === key)?.name ?? '宠物'
}

// ---- 记录卡高度：按徽章卡自然高度反推列表高度，底部齐平、超出自动滚动 ----
const blocksRef = ref<HTMLElement | null>(null)
const recListRef = ref<HTMLElement | null>(null)
function fitRecordHeight(): void {
  const cards = blocksRef.value?.children
  if (!cards || cards.length < 2 || !recListRef.value) return
  const recCard = cards[0] as HTMLElement
  const badgeCard = cards[1] as HTMLElement
  const cheer = recCard.querySelector('.cheer') as HTMLElement | null
  const h3 = recCard.querySelector('h3') as HTMLElement | null
  if (!cheer || !h3) return
  // align-items:start 下徽章卡为自然高度，量它作为目标高度
  const target = badgeCard.getBoundingClientRect().height
  const pad = parseFloat(getComputedStyle(recCard).paddingTop) * 2
  const avail = target - pad
    - h3.getBoundingClientRect().height - parseFloat(getComputedStyle(h3).marginBottom)
    - cheer.getBoundingClientRect().height - parseFloat(getComputedStyle(cheer).marginTop)
  recListRef.value.style.height = Math.max(120, avail) + 'px'
}
onMounted(() => {
  nextTick(fitRecordHeight)
  window.addEventListener('resize', fitRecordHeight)
})
watch(() => store.records.length, () => nextTick(fitRecordHeight))

// ---- 供外部读取的今日专注分钟（首页统计对接用，只读） ----
defineExpose({ totalMinutes: computed(() => store.totalMinutes) })
</script>

<template>
  <section class="focus">
    <div class="toast" :class="{ on: toastOn }">{{ toast }}</div>

    <!-- 头部：标题 + 状态栏 -->
    <div class="head">
      <div>
        <h2 class="title">专注与陪伴</h2>
        <p class="subtitle">和宠物一起，把每一段专注变成看得见的成长。</p>
      </div>
      <span class="status" :class="{ running: running }">● {{ statusText }}</span>
    </div>

    <!-- 内嵌子视图：徽章墙（专注记录已并入主页记录卡，不再单独成页） -->
    <BadgeWallView v-if="view === 'badges'" @back="goto('focus')" />

    <template v-else>
    <!-- 块1：统计卡 -->
    <div class="stats">
      <div class="stat"><div class="k">今日专注</div><div class="v">{{ todayMinutes }}<small>分钟</small></div><div class="d">已完成 {{ todaySessions }} 轮</div></div>
      <div class="stat"><div class="k">累计专注</div><div class="v">{{ store.totalMinutes }}<small>分钟</small></div><div class="d">共 {{ store.sessions }} 轮</div></div>
      <div class="stat"><div class="k">宠物经验</div><div class="v">{{ store.xp }}<small>经验</small></div><div class="d">Lv.{{ store.level }} · 继续加油</div></div>
      <div class="stat"><div class="k">已解锁徽章</div><div class="v">{{ store.unlockedCount }}<small>/ 6</small></div><div class="d">集齐全部徽章</div></div>
    </div>

    <!-- 块2：宠物+经验 / 计时+任务 -->
    <div class="duo">
      <div class="col col-framed">
        <div class="card">
          <h3>你的专注伙伴</h3>
          <div class="pet-stage">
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
            <div class="pet-float" :class="{ show: bubbleOn }">{{ bubbleOn ? bubble : '加油呀，我陪着你～' }}</div>
          </div>
          <div class="pet-switch">
            <button
              v-for="p in PETS"
              :key="p.key"
              type="button"
              class="ps"
              :class="{ on: store.petKey === p.key }"
              @click="switchPet(p.key)"
            >{{ p.name }}</button>
          </div>
        </div>
        <div class="card">
          <h3>宠物经验值 <span class="lv">Lv.{{ store.level }}</span></h3>
          <div class="xplbl"><span>距离下一级</span><span><b>{{ store.levelProgress }}</b> / 100</span></div>
          <div class="xpbar"><div class="xpfill" :style="{ width: store.levelProgress + '%' }"></div></div>
          <div class="xp-note">每完成一轮专注获得经验，经验够了徽章就会自动点亮。</div>
        </div>
      </div>
      <div class="col">
        <div class="card">
          <h3>计时器</h3>
          <div class="tnum">{{ timeText }}</div>
          <div class="tlbl">专注时长</div>
          <div class="presets">
            <button
              v-for="m in PRESETS"
              :key="m"
              type="button"
              class="pre"
              :class="{ on: activePreset === m }"
              @click="selectMinutes(m)"
            >{{ m }} 分</button>
          </div>
          <div class="custom">
            <span>自定义</span>
            <input v-model="customMin" type="number" min="1" max="180" placeholder="分钟" @keydown.enter="applyCustom" />
            <button type="button" @click="applyCustom">设定</button>
          </div>
          <div class="ctrls">
            <button type="button" class="btn btn-primary" @click="toggle">{{ startLabel }}</button>
            <button type="button" class="btn btn-ghost" @click="reset">重置</button>
          </div>
        </div>
        <div class="card">
          <div class="tp-head"><h3>这次专注做什么？</h3></div>
          <div v-if="allTasks.length === 0" class="tp-empty">暂无任务可选，直接专注也可以～ 在「任务」页添加后就能在这里关联了。</div>
          <div v-else class="tp-list">
            <button type="button" class="tp-item" :class="{ on: selectedTaskId === '' }" @click="selectedTaskId = ''">不关联任务</button>
            <button
              v-for="t in allTasks"
              :key="t.id"
              type="button"
              class="tp-item"
              :class="{ on: selectedTaskId === t.id }"
              @click="selectedTaskId = t.id"
            >{{ t.title }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 块3：专注记录 / 徽章解锁（记录全部展示、超出自动滚动，不再单独成页） -->
    <div class="duo blocks" ref="blocksRef">
      <div class="card">
        <h3>专注记录 <span class="count">共 {{ store.records.length }} 条</span></h3>
        <div ref="recListRef" class="rec-list">
          <div v-if="store.records.length === 0" class="rec-empty">还没有记录，完成一轮专注后这里会记下你的努力～</div>
          <div v-for="r in store.records" :key="r.id" class="rec">
            <span class="dot"></span>
            <div class="info">
              <div class="t">专注 {{ r.minutes }} 分钟</div>
              <div class="s">{{ petName(r.petKey) }} 陪伴<span v-if="r.taskTitle"> · {{ r.taskTitle }}</span></div>
            </div>
            <div class="time">{{ recordTime(r.finishedAt) }}</div>
          </div>
        </div>
        <div class="cheer"><span class="ic">🌱</span><span class="tx">每一次专注都值得被记住，回头看看，你已经坚持了这么久～</span></div>
      </div>
      <div class="card">
        <h3>徽章解锁 <span class="more">{{ store.unlockedCount }} / {{ BADGES.length }}</span></h3>
        <div class="badges">
          <div v-for="b in BADGES" :key="b.key" class="b" :class="{ lock: !store.isUnlocked(b.key) }">
            <BadgeIcon :badge-key="b.key" :color="b.color" />
            <div class="bn">{{ b.name }}</div>
            <div class="bs">{{ store.isUnlocked(b.key) ? '已完成' : '未解锁' }}</div>
          </div>
        </div>
        <div class="cheer"><span class="ic">✨</span><span class="tx">每完成一轮专注都会积累经验，经验够了徽章就会自动点亮。坚持住，把六枚徽章都收集齐吧～</span></div>
      </div>
    </div>
    </template>
  </section>
</template>

<style scoped>
/* 对齐 A/D 公共样式：浅灰卡片 + 细边框，橙色点缀 */
.focus {
  --card: var(--bg);
  font-family: system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--text); font-size: 14px; line-height: 1.6;
  background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 28px 32px; position: relative;
  box-sizing: border-box;
}
.focus *{box-sizing:border-box;}

/* 头部 */
.head{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:22px;}
.title{font-size:26px;font-weight:700;color:var(--text-h);margin:0 0 5px;}
.subtitle{margin:0;font-size:14px;color:var(--text);}
.status{background:var(--accent-bg);color:var(--accent);border-radius:999px;padding:5px 14px;font-size:12px;font-weight:600;white-space:nowrap;}
.status.running{background:color-mix(in srgb, var(--success) 12%, transparent);color:var(--success);}

/* 统计卡 */
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-bottom:18px;}
.stat{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:18px 20px;}
.stat .k{font-size:12px;color:var(--text);margin-bottom:7px;}
.stat .v{font-size:26px;font-weight:700;color:var(--text-h);line-height:1.1;}
.stat .v small{font-size:13px;font-weight:400;color:var(--text);margin-left:2px;}
.stat .d{font-size:11px;color:var(--text);margin-top:7px;}

/* 左右两栏 */
.duo{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:stretch;margin-bottom:18px;}
.col{display:flex;flex-direction:column;gap:18px;justify-content:center;}
.col-framed{border:1px solid var(--border);border-radius:12px;padding:16px;background:var(--surface);}
.card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px;}
.card h3{font-size:15px;font-weight:600;color:var(--text-h);margin:0 0 16px;display:flex;align-items:center;justify-content:space-between;}
.card h3 .lv{font-size:12px;font-weight:400;color:var(--text);}
.card h3 .more{font-size:12px;font-weight:400;color:var(--text);cursor:pointer;}

/* 宠物 */
.pet-stage{position:relative;display:flex;justify-content:center;align-items:center;padding:6px 0 4px;}
.pet{width:142px;height:142px;object-fit:contain;cursor:pointer;transform-origin:center bottom;}
.pet.shake{animation:shake .6s ease;}
@keyframes shake{0%,100%{transform:rotate(0)}20%{transform:rotate(-8deg)}40%{transform:rotate(7deg)}60%{transform:rotate(-5deg)}80%{transform:rotate(3deg)}}
.pet-float{position:absolute;left:calc(50% + 80px);top:28px;background:#fff;border:1px solid var(--border);border-radius:10px;padding:8px 12px;font-size:12px;color:var(--text-h);white-space:nowrap;box-shadow:0 2px 10px rgba(20,10,40,.09);opacity:0;transform:scale(.85);transition:.2s;pointer-events:none;z-index:3;}
.pet-float.show{opacity:1;transform:scale(1);}
.pet-float::before{content:"";position:absolute;left:-6px;top:14px;width:0;height:0;border-top:6px solid transparent;border-bottom:6px solid transparent;border-right:6px solid #fff;}
.pet-switch{display:flex;gap:8px;justify-content:center;margin-top:12px;}
.ps{border:1px solid var(--border);background:#fff;border-radius:999px;padding:5px 16px;font-size:12px;color:var(--text);cursor:pointer;font-family:inherit;}
.ps.on{border-color:var(--accent);color:var(--accent);background:var(--accent-bg);font-weight:600;}

/* 计时器 */
.tnum{font-size:56px;font-weight:700;color:var(--text-h);text-align:center;letter-spacing:2px;font-variant-numeric:tabular-nums;line-height:1.1;}
.tlbl{text-align:center;font-size:12px;color:var(--text);margin:6px 0 18px;}
.presets{display:flex;gap:9px;justify-content:center;}
.pre{border:1px solid var(--border);background:#fff;border-radius:8px;padding:7px 18px;font-size:13px;color:var(--text);cursor:pointer;font-family:inherit;}
.pre.on{background:var(--accent);color:#fff;border-color:var(--accent);}
.custom{display:flex;gap:8px;justify-content:center;align-items:center;margin-top:14px;font-size:12px;color:var(--text);}
.custom input{width:62px;border:1px solid var(--border);border-radius:8px;padding:6px;text-align:center;font-size:13px;font-family:inherit;}
.custom button{border:1px solid var(--accent-border);background:var(--accent-bg);color:var(--accent);border-radius:8px;padding:6px 12px;font-size:12px;cursor:pointer;font-family:inherit;}
.ctrls{display:flex;gap:12px;justify-content:center;margin-top:20px;}
.btn{padding:10px 28px;border:1px solid transparent;border-radius:8px;font-size:14px;cursor:pointer;font-family:inherit;}
.btn-primary{background:var(--accent);color:#fff;}
.btn-ghost{background:#fff;border-color:var(--border);color:var(--text);}

/* 经验 */
.xplbl{display:flex;justify-content:space-between;font-size:12px;color:var(--text);margin-bottom:10px;}
.xplbl b{color:var(--text-h);}
.xpbar{height:9px;background:#fff;border-radius:999px;overflow:hidden;}
.xpfill{height:100%;border-radius:999px;background:var(--accent);transition:width .4s ease;}
.xp-note{font-size:11px;color:var(--text);margin-top:9px;}

/* 任务 */
.tp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;}
.tp-head h3{margin:0;}
.tp-empty{font-size:12px;color:var(--text);line-height:1.6;}
/* 竖排无框，但高度封顶、超出滚动，避免任务多时把卡片撑大 */
.tp-list{display:flex;flex-direction:column;gap:2px;max-height:180px;overflow-y:auto;padding-right:2px;}
.tp-list::-webkit-scrollbar{width:6px;}
.tp-list::-webkit-scrollbar-thumb{background:var(--border);border-radius:999px;}
.tp-item{border:none;border-bottom:1px solid var(--border);background:transparent;border-radius:0;padding:9px 6px;font-size:13px;color:var(--text-h);text-align:left;cursor:pointer;font-family:inherit;flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.tp-item:last-child{border-bottom:none;}
.tp-item.on{color:var(--accent);background:var(--accent-bg);font-weight:600;border-radius:6px;border-bottom-color:transparent;}

/* 记录 */
.duo.blocks{align-items:start;}
.duo > .card{display:flex;flex-direction:column;min-height:0;}
.duo > .card .cheer{margin-top:16px;flex:none;}
.card h3 .count{font-size:12px;font-weight:400;color:var(--text);}
/* 列表高度由 JS 按徽章卡反推，超出自动滚动 */
.rec-list{overflow-y:auto;padding-right:2px;min-height:120px;}
.rec-list::-webkit-scrollbar{width:6px;}
.rec-list::-webkit-scrollbar-thumb{background:var(--border);border-radius:999px;}
.rec{display:flex;align-items:center;gap:11px;padding:11px 0;border-bottom:1px solid var(--border);}
.rec:last-child{border-bottom:none;}
.dot{width:8px;height:8px;border-radius:50%;background:var(--accent);flex:none;}
.rec .info{flex:1;min-width:0;}
.rec .t{font-size:13px;color:var(--text-h);font-weight:500;}
.rec .s{font-size:11px;color:var(--text);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.rec .time{font-size:11px;color:var(--text);white-space:nowrap;}
.rec-empty{text-align:center;font-size:13px;color:var(--text);padding:28px 0;}

/* 徽章方块 */
.badges{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;}
.b{aspect-ratio:1;border-radius:12px;background:#fff;border:1px solid var(--border);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:10px;}
.b :deep(svg){width:46px;height:46px;}
.b.lock :deep(svg){filter:grayscale(1);opacity:.3;}
.b .bn{font-size:11px;color:var(--text-h);font-weight:600;}
.b.lock .bn{color:#b8a89c;}
.b .bs{font-size:10px;color:var(--text);}
.b.lock .bs{color:#cfc0b4;}

/* 鼓励语（底部、橙色淡底背景框） */
.cheer{display:flex;align-items:flex-start;gap:10px;background:linear-gradient(90deg,rgba(232,89,12,.12),rgba(232,89,12,.03));border-left:4px solid var(--accent);border-radius:8px;padding:11px 14px;margin-top:16px;}
.cheer .ic{font-size:16px;line-height:1.3;flex:none;}
.cheer .tx{font-size:13px;color:var(--text-h);font-weight:500;line-height:1.55;}

.toast{position:absolute;left:50%;top:30%;transform:translateX(-50%) scale(.8);background:var(--text-h);color:var(--bg);padding:10px 18px;border-radius:20px;font-size:13px;font-weight:600;opacity:0;transition:.25s;z-index:20;pointer-events:none;white-space:nowrap;}
.toast.on{opacity:1;transform:translateX(-50%) scale(1);}

@media(max-width:1000px){.duo{grid-template-columns:1fr;}.stats{grid-template-columns:repeat(2,1fr);}}
@media(max-width:1000px){.stat:nth-child(2){border-right:0;}.stat:nth-child(n+3){border-top:1px solid var(--border);}}
.head { padding-bottom: 18px; border-bottom: 1px solid var(--border); }
.title { font-family: 'STSong', 'Songti SC', 'SimSun', serif; font-size: 30px; letter-spacing: 0; }
.stats { gap: 0; border-bottom: 1px solid var(--border); margin-bottom: 24px; }
.stat { padding: 14px 18px 18px; border: 0; border-right: 1px solid var(--border); border-radius: 0; background: transparent; }
.stat:last-child { border-right: 0; }
.stat .v { font-variant-numeric: tabular-nums; }
.col-framed { padding: 0; border: 0; background: transparent; }
.card { border-radius: 5px; background: var(--card); }
.card h3 { padding-bottom: 10px; border-bottom: 1px solid var(--border); font-family: 'STSong', 'Songti SC', 'SimSun', serif; font-size: 19px; }
.ps, .pre, .b, .btn-ghost { background: var(--surface); }
.pet-float { background: var(--surface); }
.pet-float::before { border-right-color: var(--surface); }
.xpbar { background: var(--surface); }
.pre.on, .btn-primary { color: var(--on-accent); }
@media (max-width: 580px) { .focus { padding: 18px 16px; } .stat:nth-child(2) { border-right: 0; } .stat:nth-child(n+3) { border-top: 1px solid var(--border); } }
@media (max-width: 580px) {
  .pet-float { left: 50%; top: -12px; max-width: min(260px, 90%); white-space: normal; transform: translateX(-50%) scale(.85); }
  .pet-float.show { transform: translateX(-50%) scale(1); }
  .pet-float::before { display: none; }
}
</style>
