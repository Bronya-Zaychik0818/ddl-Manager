# 专注模块数据接入

`FocusView.vue`（路由 `/focus`）提供番茄钟/自定义倒计时、三只宠物陪伴与点击互动、徽章墙和专注记录。

专注数据由 `focusStore.ts`（Pinia）管理，统一持久化在 `localStorage` 的 `ddl-focus-state-v1`。每条记录 `FocusRecord` 为 `{ id, minutes, petKey, finishedAt, taskId?, taskTitle? }`，`taskId`/`taskTitle` 是关联任务的 id 与标题快照。

专注页直接读 A 的响应式任务 Store（`useTaskStore`），任务页的改动即时联动，无需手动刷新。所选任务写入记录的 `taskId`/`taskTitle`（标题快照）。

Dashboard 通过 props 接收 `focusSessions: FocusSession[]`，结构为 `{ id, finishedAt, durationMinutes }`，`finishedAt` 是 ISO 8601 字符串。本模块提供现成的 `focusStore.dashboardSessions`，D 直接用即可。专注统一按完成时的本地日期归档，`finishedAt` 直接取记录的完成时间，不用反推开始时间。

Dashboard 入口的 `src/App.vue` 已接好真实数据：引入 `useFocusStore`，把 `focusSessions: focus.dashboardSessions` 传给 `<component :is>` 的 v-bind，`focusDemo: false`，"模拟数据"角标不再显示。若需重新接回，改这三行即可：

```diff
- import { createDemoFocusSessions } from './views/dashboard/demoData'
+ import { useFocusStore } from './views/focus/focusStore'

- const focusSessions = createDemoFocusSessions()
+ const focus = useFocusStore()

- { tasks: allTasks, focusSessions, focusDemo: true }
+ { tasks: allTasks, focusSessions: focus.dashboardSessions, focusDemo: false }
```

UI 对齐公共样式，深色模式下同样可读。
