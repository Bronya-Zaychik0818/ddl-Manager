# C 模块：专注计时与宠物陪伴

提供番茄钟/自定义倒计时、三只宠物陪伴与点击互动、徽章墙、专注记录。完成一轮专注是本模块**唯一**的经验来源，经验达到阈值自动解锁徽章。

## 入口与页面

- `FocusView.vue`：专注页（路由 `/focus`），计时、宠物切换、任务选择、徽章/记录入口
- `BadgeWallView.vue`：徽章墙，6 枚按经验/轮数/分钟自动解锁
- `FocusRecordView.vue`：专注记录，倒序列出每轮专注及其关联任务
- `data.ts`：宠物、徽章配置与经验常量；`types.ts`：本模块类型
- `chime.ts`：Web Audio 合成完成铃声，无外部音频文件
- `components/`：内联 SVG 宠物与徽章组件（`fill="currentColor"` 上色）

## 数据：本模块自洽，不依赖共享任务 Store

`focusStore.ts` 用 Pinia 管理宠物、经验、统计与记录，统一持久化在 `localStorage` 的 `ddl-focus-state-v1`。`ensurePinia.ts` 提供无全局 Pinia 时的兜底，保证页面单独打开也能读数据。

- 完成专注 `completeSession(minutes, task?)` 才加经验（+20）并写一条记录，其他入口不加经验
- 记录结构 `FocusRecord`：`{ id, minutes, petKey, finishedAt, taskId?, taskTitle?, legacy? }`
  - `finishedAt` 是**毫秒时间戳**；`taskId`/`taskTitle` 是关联任务的 id 与标题快照
  - 旧版只有统计没有明细的数据，迁移时会补一条 `legacy` 历史记录
- 最多保留最近 200 条，避免 localStorage 膨胀

## 与 A（任务模块）的关系

专注页允许选择 A 的任务来计时，但**不 import、不重复定义** A 的 store/类型。原因：C 分支基点早于 A 的任务 Store，直接 import 会让本模块无法独立编译。

`taskBridge.ts` 改为只读 A 落盘的任务数据（`localStorage` 的 `ddl-manager:tasks`），提取 `id`/`title`/`status`。效果：

- 读不到任务数据 → 显示"暂无任务"，不报错
- 合并进 main 后 → 自动读到 A 的真实任务
- 所选任务写入专注记录的 `taskId`/`taskTitle`（存标题快照，任务后来改名/删除不影响历史）

## 与 D（Dashboard 模块）的关系

D 的 Dashboard 通过 props 接收 `focusSessions: FocusSession[]`，其结构为 `{ id, startedAt, durationMinutes }`，其中 `startedAt` 是 **ISO 8601 字符串**。本模块提供现成转换，D 无需改 Dashboard 内部：

- `dashboardBridge.ts` 的 `toFocusSessions(records)`：把 `minutes → durationMinutes`、`finishedAt → startedAt`
- `focusStore.dashboardSessions`：转换好的 computed，D 在父组件直接读即可
- `startedAt` 用「完成时间 − 专注时长」反推**开始时间**：D 的 `metrics.ts` 按 `startedAt` 的本地日期聚合出今日专注、柱状图与热力图，跨午夜的专注要归到开始那天才算对

在 Dashboard 入口（路由/包装组件，不由本模块提供）传入即可关掉模拟数据：

```vue
<DashboardView
  :tasks="tasks"
  :focus-sessions="focus.dashboardSessions"
  :focus-demo="false"
/>
```

注意：接线层不在 C 分支内，需整合时由负责路由/App.vue 的同学补上。C 只负责提供格式正确的数据。

## 与 B（日历模块）的关系

C 不读取 B 的日历与时间块数据，两边没有共享字段或接口。B 维护的是 A 的任务与时间的关联（任务排在什么日期/时段），C 维护的是专注记录，二者互不依赖。

但专注记录带有 `taskId` 和 `finishedAt`（何时、为哪个任务专注了多久），若日历需要在某天的任务旁展示当天专注时长，可复用与 D 相同的 `focusStore.dashboardSessions`（每条含 `startedAt` + `durationMinutes`），由整合层按日期传入。C 无需为此改动。

## 样式

三个页面**对齐 A/D 的公共样式**：浅灰底卡片（`--surface: #f7f7f9`）+ 浅灰细边框，低饱和紫 `#8b5cf6` 只作点缀（选中态、按钮、经验条），不再使用旧的暖黄陪伴风。宠物区与计时区左右两栏对齐、等高，高度不同时内容垂直居中；记录与徽章卡片的鼓励语移到卡片底部，用紫色淡底背景框强调。整体在深色模式下同样可读。
