# Dashboard 数据接入

`App.vue` 从共享 Task Store 的 `allTasks` 取得响应式任务列表，传给 `DashboardView.vue`。任务总数、完成总数和逾期数使用真实任务；Dashboard 不维护第二份任务列表。

共享 `Task` 已有可选 `completedAt`，状态首次变为 done 时写入、撤销完成清除、再次完成覆盖。今日、周/月、热力图和历史记录中的任务完成数按有效的 `completedAt` 归档；`updatedAt` 不代表完成时间。已完成但缺完成时间的旧任务计入完成总数，按日统计显示为“—”。

专注数据已接入真实记录源：`App.vue` 把 `focusStore.dashboardSessions` 传给 `focusSessions`，`focusDemo: false`，页面不再显示模拟标识。每条 `FocusSession` 为 `{ id, finishedAt, durationMinutes }`，`finishedAt` 是 ISO 8601 字符串，按完成时的本地日期归档。`demoData.ts` 保留仅用于需要模拟数据的场景。

统计按浏览器本地日期归档；本周从周一开始，本月从 1 日开始，热力图展示最近 84 天。计算集中在 `metrics.ts`，不写入共享数据。

柱状图和热力图中的日期是按钮，可用鼠标或键盘选择；历史记录按选中日期及任务/专注类型筛选。日期筛选可清除，周/月可切换到过去周期并返回当前周期。未来日期不可选，也不计入当前周期汇总；没有记录和筛选后无结果分别显示空状态。缺少完成时间时，按日及按周期完成数显示“—”。

复盘笔记使用独立的 Pinia Store 和 `ddl-manager:review-notes` 本地存储键，仅保存在当前浏览器。笔记有归属日期、标题、纯文本正文及创建/更新时间；日期筛选只看归属日期。图表日期优先于笔记自身的日期预设，清除图表日期后恢复预设。保存成功后编辑器清空并回到新建状态，新建日期为图表选中日期或今天；保存失败时保留输入。未保存编辑在切换筛选时保留，切换笔记、离开页面或刷新时提示确认。

开发预览：运行 `npm run dev` 后打开 `/dashboard?preview=full`（含中文长笔记、任务与专注统计）或 `/dashboard?preview=empty`（空数据）。两种模式只读取内存中的演示数据，笔记保存、删除和新增按钮禁用；不向真实本地存储写入演示数据。预览模式只在 Vite 开发环境启用。
