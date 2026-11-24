# Dashboard 接入约定

`DashboardView.vue` 通过 `tasks`、`focusSessions` 两个只读数组接收数据；`demo` 属性仅控制“模拟数据”标识。当前 `App.vue` 使用 `createDemoData()` 演示，因为仓库尚未提供共享 Store 和专注记录服务。接入真实数据时，在入口从队友的 Store 取值并传入，不需要在 Dashboard 维护另一份任务列表。

- `DashboardTask`：`id`、`title`、`status`、`createdAt` 为必需字段，与 README 中建议的共享 Task 兼容；`dueDate` 用于逾期数。
- `completedAt`：可选 ISO 时间。任务状态为 `done` 时始终计入完成总数；只有具备有效 `completedAt` 才计入今日、周/月、热力图和历史记录。当前建议的共享 Task 尚无此字段，需由任务模块提供完成事件时间或历史记录源。`updatedAt` 可能是完成后编辑时间，不能替代它。
- `FocusSession`：`id`、`startedAt`（ISO 时间）、`durationMinutes`（实际分钟数）。专注模块提供记录数组即可。

统计按浏览器本地日期归档。本周从周一开始，本月从 1 日开始；热力图展示最近 84 天。没有记录时显示零值或空状态。所有计算集中在 `metrics.ts`，不写入共享数据。
