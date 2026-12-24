// 期末周视频专用演示数据。复制整个文件内容到本项目页面的 DevTools Console 执行。
// 仅在四个项目存储键均不存在时写入；请使用专用浏览器配置文件或新建浏览器用户。
(() => {
  const keys = {
    tasks: 'ddl-manager:tasks',
    focus: 'ddl-focus-state-v1',
    blocks: 'ddl-manager:calendar-blocks:v1',
    notes: 'ddl-manager:review-notes',
  }
  const occupied = Object.values(keys).filter((key) => localStorage.getItem(key) !== null)
  if (occupied.length) {
    throw new Error('演示导入已停止：这些项目键已有数据：' + occupied.join(', ') + '。不要覆盖；请使用全新浏览器用户。')
  }

  const today = new Date()
  const defaultDay = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-')
  const input = prompt('输入全组约定的实际录制日（YYYY-MM-DD）', defaultDay)
  if (input === null) return
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input)
  if (!match) throw new Error('日期格式应为 YYYY-MM-DD')
  const base = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (base.getFullYear() !== Number(match[1]) || base.getMonth() + 1 !== Number(match[2]) || base.getDate() !== Number(match[3])) {
    throw new Error('录制日期无效')
  }
  const at = (daysAgo, hour = 18) => new Date(base.getFullYear(), base.getMonth(), base.getDate() - daysAgo, hour)
  const day = (daysAgo) => {
    const d = at(daysAgo)
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
  }
  const iso = (daysAgo, hour = 18) => at(daysAgo, hour).toISOString()
  const completed = [
    ['整理高等数学期末错题', 18, 'high', 17],
    ['完成数据库课程实验', 15, 'medium', 14],
    ['梳理英语展示提纲', 11, 'low', 10],
    ['复习计算机网络重点', 8, 'high', 7],
    ['提交操作系统实验报告', 5, 'medium', 4],
    ['整理前端组件清单', 3, 'medium', 2],
    ['检查课程设计页面文案', 1, 'low', 1],
  ].map(([title, offset, priority, due], index) => ({
    id: 'demo-final-done-' + (index + 1), title: '【演示】' + title,
    description: '期末周视频演示数据', dueDate: day(due), priority, status: 'done',
    dependencyIds: [], createdAt: iso(offset + 2, 9), updatedAt: iso(offset),
    completedAt: iso(offset),
  }))
  const open = [
    { id: 'demo-final-overdue', title: '【演示】补交课程阅读记录', dueDate: day(1), priority: 'high', status: 'todo' },
    { id: 'demo-final-progress', title: '【演示】复习概率统计习题', dueDate: day(-1), priority: 'medium', status: 'in-progress' },
    { id: 'demo-final-later', title: '【演示】整理下周学习计划', dueDate: day(-7), priority: 'low', status: 'todo' },
  ].map((task) => ({
    ...task, description: '期末周视频演示数据', dependencyIds: [],
    createdAt: iso(2, 9), updatedAt: iso(2, 9),
  }))
  const tasks = [...completed, ...open]
  const focusOffsets = [0, 1, 3, 5, 8, 11, 15]
  const minutes = [25, 45, 25, 50, 30, 25, 40]
  const records = focusOffsets.map((offset, index) => ({
    id: 'demo-final-focus-' + (index + 1), minutes: minutes[index],
    petKey: 'cat', finishedAt: at(offset, offset === 0 ? 0 : 20).getTime(),
    taskId: completed[Math.min(index, completed.length - 1)].id,
    taskTitle: completed[Math.min(index, completed.length - 1)].title,
  }))
  const focus = {
    petKey: 'cat', xp: records.length * 20, totalMinutes: minutes.reduce((a, b) => a + b, 0),
    sessions: records.length, records,
  }
  const payload = {
    [keys.tasks]: JSON.stringify(tasks),
    [keys.focus]: JSON.stringify(focus),
    [keys.blocks]: JSON.stringify([]),
    [keys.notes]: JSON.stringify([]),
  }
  try {
    for (const [key, value] of Object.entries(payload)) localStorage.setItem(key, value)
  } catch (error) {
    for (const key of Object.keys(payload)) localStorage.removeItem(key)
    throw error
  }
  console.info('期末周演示数据已导入：录制日 ' + input + '；任务 10 条（已完成 7、未完成 3，其中逾期 1），专注记录 7 条。刷新页面查看。')
})()
