# 专注模块数据接入

`FocusView.vue`（路由 `/focus`）提供番茄钟/自定义倒计时、三只宠物陪伴与点击互动、徽章墙和专注记录。

专注数据由 `focusStore.ts`（Pinia）管理，统一持久化在 `localStorage` 的 `ddl-focus-state-v1`。每条记录 `FocusRecord` 为 `{ id, minutes, petKey, finishedAt, taskId?, taskTitle? }`，`taskId`/`taskTitle` 是关联任务的 id 与标题快照。

专注页允许选择任务一起计时，但不 import 任务 Store：`taskBridge.ts` 只读 A 落盘的 `localStorage` 数据（`ddl-manager:tasks`）。合并进 main 后自动读到真实任务，所选任务写入记录的 `taskId`/`taskTitle`。

Dashboard 通过 props 接收 `focusSessions: FocusSession[]`，结构为 `{ id, startedAt, durationMinutes }`，`startedAt` 是 ISO 8601 字符串。本模块提供现成的 `focusStore.dashboardSessions`，D 直接用即可。`startedAt` 用「完成时间 − 专注时长」反推开始时间，避免跨午夜的专注算错日期。

接入时在 Dashboard 入口的 `src/App.vue` 改三行（接线层不在本模块内，由整合时负责路由的同学补上）：

```diff
- import { createDemoFocusSessions } from './views/dashboard/demoData'
+ import { useFocusStore } from './views/focus/focusStore'

- const focusSessions = createDemoFocusSessions()
+ const focus = useFocusStore()

- { tasks: allTasks, focusSessions, focusDemo: true }
+ { tasks: allTasks, focusSessions: focus.dashboardSessions, focusDemo: false }
```

第三行是 `<component :is="Component" v-bind="...">` 里的 v-bind 对象；改完 `focusDemo: false`，"模拟数据"角标自动消失。

三个页面对齐公共样式：浅灰底卡片 + 浅灰细边框，低饱和紫 `#8b5cf6` 只作点缀，深色模式下同样可读。
