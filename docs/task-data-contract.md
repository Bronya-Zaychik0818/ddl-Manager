# 任务数据接口说明（A 模块交接）

本文给 B（日历）、C（专注）、D（统计）三个模块用。

**基本设定：**

1. 任务类型只从 `src/types/task.ts` 导入，**不要在自己模块里重新定义一份 `Task`**。
2. 任务的读写一律走 `useTaskStore()`，**不要直接碰 `localStorage`**。存储键会变、实现会换。
3. 要加字段或改 Store 方法，先在 PR 里说明影响范围，同步 A 之后再动手。

---

## 一、数据模型

文件：`src/types/task.ts`

### Task（持久化形态）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 全局唯一，创建时生成，之后不变 |
| `title` | `string` | 是 | 标题，页面上是主信息 |
| `description` | `string` | 否 | 补充描述 |
| `dueDate` | `string` | 否 | 截止日期，ISO 字符串 |
| `priority` | `TaskPriority` | 是 | `low` / `medium` / `high`，默认 `medium` |
| `status` | `TaskStatus` | 是 | `todo` / `in-progress` / `done`，默认 `todo` |
| `dependencyIds` | `string[]` | 是 | 前置任务 id，没有依赖就是 `[]` |
| `createdAt` | `string` | 是 | 创建时间，ISO 字符串，由 Store 生成 |
| `updatedAt` | `string` | 是 | 最后更新时间，每次写操作都会更新 |
| `completedAt` | `string` | 否 | 完成时间，只在状态变为 `done` 时由 Store 写入，撤销完成时清除 |

### 输入类型

- `CreateTaskInput`：页面新建任务时提交的字段。**不含** `id`、`status`、时间戳——这些由 Store 补齐。
- `UpdateTaskInput`：任意可改字段的组合。**只改传进来的字段**，`undefined` 不会把字段清空。
- `TaskFilter`：筛选条件，全部可选。

### 取值约定

**状态** `TaskStatus`：

| 值 | 含义 | 流转 |
| --- | --- | --- |
| `todo` | 未开始 | 新建默认值 |
| `in-progress` | 进行中 | 手动或 `toggleTaskStatus()` 进入 |
| `done` | 已完成 | `updateTask(id, { status: 'done' })` |

`in-progress` 带连字符，是字符串字面量，不是枚举——可以直接存进 localStorage。

**优先级** `TaskPriority`：`low`（不急）、`medium`（默认）、`high`（优先处理）。

**日期**：一律 ISO 字符串，两种写法都合法——

- 纯日期 `2026-11-28`
- 带时间 `2026-11-28T14:30:00.000Z`

页面可以本地化显示（`2026年11月28日`），但**存进 Store 的必须是 ISO**，不要混中文日期，排序会坏。

---

## 二、Store API

文件：`src/stores/task.ts`，用法 `const store = useTaskStore()`。

### 状态

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `tasks` | `Task[]` | 全部任务，原始顺序（新增的在前）。setup store 返回的 ref 在 store 上会自动解包 |
| `allTasks` | `Task[]` | 同上，读取用 |
| `completedTasks` | `Task[]` | 仅 `status === 'done'` 的任务 |

### 方法

| 方法 | 返回 | 会写 localStorage | 说明 |
| --- | --- | --- | --- |
| `initialize()` | `void` | 否（只读） | 应用启动时调用一次，`src/main.ts` 已经调了，别处不用再调 |
| `addTask(input)` | `Task` | 是 | 新建，返回完整对象 |
| `updateTask(id, input)` | `void` | 是 | 改部分字段，**找不到任务会抛错**；`status` 变 `done` 时自动写 `completedAt`，撤销时清除 |
| `deleteTask(id)` | `void` | 是 | 删除，并清理其他任务指向它的依赖，**找不到会抛错** |
| `toggleTaskStatus(id)` | `void` | 是 | 三态循环：`todo → in-progress → done → todo`，**找不到会抛错** |
| `getTaskById(id)` | `Task \| undefined` | 否 | 按 id 查单条 |
| `filterTasks(filter?)` | `Task[]` | 否 | 筛选 + 排序，返回新数组 |
| `replaceTasks(tasks)` | `void` | 是 | 整体覆盖，导入或重置数据时用 |

### 用法示例

```ts
import { useTaskStore } from '@/stores/task'

const store = useTaskStore()

// 创建
const task = store.addTask({
  title: '复习数据库范式',
  dueDate: '2026-12-05',
  priority: 'high',
  dependencyIds: [],
})

// 读单个
const one = store.getTaskById(task.id)
if (one) {
  console.log(one.status) // 'todo'
}

// 读列表（带筛选）
const list = store.filterTasks({ status: 'todo', priority: 'high' })
```

---

## 三、读单个任务：`getTaskById()`

```ts
const task = store.getTaskById(id)
if (!task) {
  // 已被删除，或 id 拼错了，页面要给提示，不要拿 undefined 继续渲染
  return
}
```

注意它是**同步返回 undefined**，不是 Promise，也不会抛错。

---

## 四、读列表：`filterTasks()`

```ts
const result = store.filterTasks({
  keyword: '数据库',   // 标题或描述包含即可，忽略大小写、忽略首尾空格
  status: 'in-progress', // 传 'all' 或不传 = 不筛选
  priority: 'high',      // 同上
  dueDate: '2026-12-05', // 只比较日期部分（2026-12-05）
})
```

行为约定：

- **不修改原数组**，返回新数组。
- 结果已经排好序，不用再排一遍。
- 排序规则固定为：**未完成在前 → 截止日期升序（没有截止日期的排最后）→ 更新时间倒序**。
- `filterTasks()` 不带参数等同于取全部（已排序）。

---

## 五、持久化说明

文件：`src/services/taskStorage.ts`，存储键 `ddl-manager:tasks`。

- 只有 `initialize()` 读存储；`addTask` / `updateTask` / `deleteTask` / `toggleTaskStatus` / `replaceTasks` 每次成功都会立刻整体写回。
- `getTaskById()` 和 `filterTasks()` **纯读，不落盘**。
- 空数据、JSON 损坏、存储内容不是数组，都收敛成空数组并打 `console.error`，页面不会白屏。
- 只存任务数组本身，筛选条件、表单草稿不进去。
- 需要清空全部：`clearTasks()` 之后 `replaceTasks([])`。`clearTasks` 没有从 Store 暴露，因为正常流程用不到。

**给 B/C/D 的话**：如果你已经在直接读 `localStorage.getItem('ddl-manager:tasks')`，请改成 `useTaskStore()`。存储实现以后可能换 IndexedDB，直读的那份代码一定会断。

---

## 六、手动联调步骤（3 条任务）

在 `/tasks` 页面按顺序做一遍，全过就说明数据层通了：

1. **创建**
   新建任务 A：标题「完成实验报告」，截止 `2026-12-02`，优先级 `high`。
   再建任务 B：标题「复习数据库」，截止 `2026-12-05`，优先级 `medium`，依赖选 A。
   再建任务 C：标题「整理笔记」，无截止日期，优先级 `low`。

2. **排序核对**
   列表顺序应为：A（12-02）→ B（12-05）→ C（无日期）。
   把 A 勾选完成，它应掉到列表最后并出现删除线，剩下 B → C 按未完成规则重排。
   再取消勾选，A 回到最前。

3. **依赖展示**
   B 下方应显示「依赖：完成实验报告（未完成）」。

4. **筛选**
   搜索「数据库」只剩 B；状态筛「已完成」只剩 C；优先级筛「高」只剩 A；点「重置」回到三条。

5. **刷新**
   按 F5。三条任务、C 的完成状态、B 的依赖关系都还在。

6. **删除清理依赖**
   删除 A。B 的依赖标注应消失，`dependencyIds` 变空，不会留下指向已删除任务的脏 id。

7. **打开浏览器 DevTools → Application → Local Storage**，确认键 `ddl-manager:tasks` 里只有任务数组，没有筛选条件之类的东西。

---

## 七、已知边界

| 事项 | 现状 | 影响 |
| --- | --- | --- |
| 旧任务没有 `completedAt` | 该字段 2026-12-02 才加，之前完成的任务没有值 | 这类任务仍算进「已完成总数」，但按日期统计时应显示“数据不足”，**不要用 `updatedAt` 反推完成日期** |
| 删除任务不弹确认 | 确认框在页面层（`TaskView.vue` 用 `window.confirm`） | 其他模块调 `deleteTask()` 前请自己做确认 |
| 依赖只展示、不强制 | 前置任务未完成时仍可勾选完成 | 需要“阻塞”语义的模块自己判断 |
| `updateTask` 找不到任务抛错 | 不是静默失败 | 调用方必须 `try/catch` 或先 `getTaskById()` 判断 |

---

## 八、变更记录

- 2026-12-02：首版。覆盖阶段 2–5 的实际实现，补 `completedAt`、`taskBridge` 两个待议项。
- 2026-12-02：新增可选字段 `completedAt`。状态变为 `done` 时由 Store 写入，撤销完成时清除，再次完成写入新时间；旧任务保持 `undefined`，统计侧不要拿 `updatedAt` 猜。使用 `completedAt` 的模块需要重新 `npm run build` 并检查按日统计口径。
