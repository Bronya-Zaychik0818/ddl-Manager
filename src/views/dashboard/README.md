# Dashboard 数据接入

`App.vue` 从共享 Task Store 的 `allTasks` 取得响应式任务列表，传给 `DashboardView.vue`。任务总数、完成总数和逾期数使用真实任务；Dashboard 不维护第二份任务列表。

共享 `Task` 目前没有 `completedAt`，Store 也没有完成事件记录。因此已完成任务计入完成总数，但今日、周/月、热力图和历史记录中的任务完成数只接受有效的 `completedAt`。`updatedAt` 不代表完成时间。待任务模块提供完成时间或历史事件源后，才能显示这些按时间归档的真实任务统计。

专注模块目前没有共享记录源。`demoData.ts` 仅生成模拟专注记录，页面顶部、专注指标和历史记录均标明模拟属性。接入专注记录源时，在入口替换 `focusSessions` 并关闭 `focusDemo` 标识。

统计按浏览器本地日期归档；本周从周一开始，本月从 1 日开始，热力图展示最近 84 天。计算集中在 `metrics.ts`，不写入共享数据。
