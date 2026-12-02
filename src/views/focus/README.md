# 专注模块数据接入

`FocusView.vue`（路由 `/focus`）提供番茄钟/自定义倒计时、三只宠物陪伴与点击互动、徽章墙和专注记录。完成一轮专注是唯一经验来源，经验达到阈值自动解锁徽章。徽章墙与记录作为内嵌视图在同一路由内切换，不依赖额外路由。

专注数据由 `focusStore.ts`（Pinia）管理，统一持久化在 `localStorage` 的 `ddl-focus-state-v1`。每条记录 `FocusRecord` 为 `{ id, minutes, petKey, finishedAt, taskId?, taskTitle? }`，`finishedAt` 是毫秒时间戳，`taskId`/`taskTitle` 是关联任务的 id 与标题快照（任务后来改名或删除不影响历史）。`completeSession(minutes, task?)` 是唯一写入入口，同时加经验并写记录；旧版只有统计没有明细的数据迁移时补一条 `legacy` 记录。最多保留最近 200 条，避免 localStorage 膨胀。

专注页允许选择任务一起计时，但不 import 任务 Store：`taskBridge.ts` 只读 A 落盘的 `localStorage` 数据（`ddl-manager:tasks`），提取 `id`/`title`/`status`，读不到时显示"暂无任务"而不报错。合并进 main 后自动读到真实任务，所选任务写入记录的 `taskId`/`taskTitle`。

Dashboard 通过 props 接收 `focusSessions: FocusSession[]`，结构为 `{ id, startedAt, durationMinutes }`，`startedAt` 是 ISO 8601 字符串。本模块提供 `dashboardBridge.ts` 的 `toFocusSessions(records)` 和 `focusStore.dashboardSessions`（转换好的 computed），D 无需改 Dashboard 内部，也不用 import 本模块的类型文件。每条记录的 `startedAt` 用「完成时间 − 专注时长」反推开始时间，因为 D 的 `metrics.ts` 按 `startedAt` 的本地日期聚合今日专注、柱状图与热力图，跨午夜的专注要归到开始那天。

接入时在 Dashboard 入口的 `src/App.vue` 改三行（接线层不在本模块内，由整合时负责路由的同学补上）：

```diff
- import { createDemoFocusSessions } from './views/dashboard/demoData'
+ import { useFocusStore } from './views/focus/focusStore'

- const focusSessions = createDemoFocusSessions()
+ const focus = useFocusStore()

- { tasks: allTasks, focusSessions, focusDemo: true }
+ { tasks: allTasks, focusSessions: focus.dashboardSessions, focusDemo: false }
```

第三行是 `<component :is="Component" v-bind="...">` 里的 v-bind 对象；改完 `focusDemo: false`，"模拟数据"角标自动消失。本模块只负责提供格式正确的数据，Dashboard 内部无需改动。B 的日历不读取专注数据，两边没有共享字段或接口。

三个页面对齐公共样式：浅灰底卡片 + 浅灰细边框，低饱和紫 `#8b5cf6` 只作点缀，深色模式下同样可读。
