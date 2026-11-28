# DDL Manager

DDL Manager 是一个四人小组开发的任务与时间管理 Web 应用。项目目标是提供任务管理、日历时间规划、专注记录和数据复盘等功能，并通过统一的数据层连接各模块。


## 技术栈

- Vue 3
- Vite
- TypeScript
- Vue Router
- Pinia
- 浏览器本地持久化（本轮优先使用 `localStorage` 或 IndexedDB，不依赖后端）

## 环境要求

- Node.js：20.19+ 或 22.12+
- npm：随 Node.js 安装
- GitHub Desktop
- Visual Studio Code（推荐）

检查本机版本：

```bash
node -v
npm -v
```

## 本地运行

1. 在 GitHub Desktop 中克隆仓库。
2. 打开仓库目录，在 VS Code 的终端中运行：

   ```bash
   npm install
   npm run dev
   ```

3. 打开终端显示的本地地址。停止开发服务器可在终端按 `Ctrl+C`。

依赖由 `package.json` 和 `package-lock.json` 管理。克隆后执行 `npm install` 即可安装；不要提交 `node_modules`。

## 模块分工

| 负责人 | 模块 | 主要内容 |
| --- | --- | --- |
| A | 基础架构与任务管理 | Vue 工程、路由、Pinia、共享任务模型、任务增删改查、筛选、依赖、持久化 |
| B | 日历与时间规划 | 月/周日历、时间块、任务与时间关联 |
| C | 专注计时与宠物 | 计时器、专注记录、宠物展示与奖励 |
| D | 数据可视化与复盘 | Dashboard、任务统计、热力图、历史复盘 |

先保证 P0 核心流程可以运行，再做优化项。可选功能应在核心流程稳定且团队确认有余量后再开始。

## 目录约定

```text
src/
  assets/       图片、图标等静态资源
  components/   跨模块共用的 UI 组件
  router/       路由配置
  services/     持久化及基础数据服务
  stores/       Pinia 共享状态
  types/        跨模块共享的 TypeScript 类型
  views/
    tasks/      A：任务管理
    calendar/   B：日历与时间规划
    focus/      C：专注与宠物
    dashboard/  D：统计与复盘
```

模块内部组件、样式和逻辑尽量放在自己的模块目录中。只有多个模块都会使用的内容才放入 `components/`、`stores/`、`services/` 或 `types/`。

## 共享数据约定

所有模块使用同一份任务类型和 Pinia Store，不要在 B/C/D 内重复定义任务结构或自行维护一份任务列表。A 负责维护共享任务接口；其他模块需要新字段或方法时，先通过 Issue、PR 或组内讨论提出，并在改动前通知受影响的组员。

当前建议的任务核心字段：

```ts
export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'todo' | 'in-progress' | 'done'

export interface Task {
  id: string
  title: string
  description?: string
  dueDate?: string
  priority: TaskPriority
  status: TaskStatus
  dependencyIds: string[]
  createdAt: string
  updatedAt: string
}
```

Store 的方法名和持久化细节以 `src/types/`、`src/stores/`、`src/services/` 中的实际实现为准。接口发生变化时，更新相关模块并在 PR 中说明影响范围。

## Git 分支规则

- `main`：稳定、可运行、可演示的集成版本。不要直接在 `main` 上开发。
- 功能分支：从最新的 `main` 创建，一条分支尽量只处理一项明确工作，完成后通过 Pull Request 合并回 `main`。
- 分支命名：`类型/简短描述`，例如 `feat/task-filter`、`fix/calendar-date`、`docs/readme`、`chore/project-setup`。

类型说明：

| 前缀 | 用途 | 示例 |
| --- | --- | --- |
| `feat/` | 新功能 | `feat/task-crud` |
| `fix/` | 修复问题 | `fix/task-filter` |
| `docs/` | 文档 | `docs/readme` |
| `chore/` | 工程配置和维护 | `chore/project-setup` |

这些名称是分支命名示例，不代表每个人都要长期维护一条分支。每项独立工作完成并合并后，从最新 `main` 创建下一条分支。不要多人同时直接提交到同一条功能分支。

## 使用 GitHub Desktop 协作

### 开始一项工作

1. 在 GitHub Desktop 选择本仓库。
2. 切到 `main`，点击 **Fetch origin**，再点击 **Pull origin** 获取最新代码。
3. 点击 **Current Branch → New Branch**，从 `main` 创建自己的工作分支，例如 `feat/task-crud`。
4. 确认顶部显示的是新分支，再用 VS Code 修改代码。

### 提交并上传

1. 在 **Changes** 查看改动；确认没有临时文件、个人配置或 `node_modules`。
2. 填写简短、具体的提交说明，例如 `feat: add task filtering`。
3. 点击 **Commit to <branch>**。
4. 点击 **Push origin** 上传分支。

建议提交说明格式：

```text
feat: add task filtering
fix: preserve task after refresh
docs: describe pull request workflow
chore: configure project structure
```

### 发起 Pull Request

1. 在 GitHub Desktop 点击 **Create Pull Request**，或在 GitHub 仓库页面创建 PR。
2. 目标分支选 `main`，来源分支选自己的功能分支。
3. 在 PR 描述中写明改动内容、如何确认功能、是否修改共享类型/API。
4. 至少请一位组员检查；接口或公共组件有变化时，通知相关模块负责人。
5. 讨论和检查通过后合并 PR。合并后删除已完成的临时功能分支。

### 开始下一项工作

先切回 `main` 并拉取最新内容，再新建下一条工作分支。不要基于旧功能分支连续创建后续工作。

## Pull Request 描述模板

```markdown
## 做了什么
- 说明改动内容

## 如何确认
- [ ] `npm run dev` 可以启动
- [ ] 手动检查了相关功能

## 共享接口影响
- [ ] 无
- [ ] 有（说明字段、Store 方法或组件变化）：

## 截图（涉及界面时）
```

## 开发约定

- 使用 Vue 单文件组件（`.vue`）和 `<script setup lang="ts">`。
- TypeScript 类型优先放在共享 `src/types/` 或模块自身目录；不要随意使用 `any`。
- 共享状态通过 Pinia Store 管理；组件不要绕过 Store 各自维护同一份任务数据。
- 任务持久化通过 `src/services/` 的统一服务处理，避免组件直接散落调用 `localStorage`。
- 每位成员负责自己模块的结构、样式和交互；公共 UI 或全局样式调整先同步团队。
- 暂不引入账号系统、实时同步或后端数据库，除非团队另行决定。
- 修改公共接口、依赖或工程配置时，在 PR 中说明原因，并通知全组。

## 合并前自查

- [ ] 从最新 `main` 开始开发，且改动范围与当前工作项一致
- [ ] 页面可以正常启动，相关交互已手动检查
- [ ] 没有提交 `node_modules`、构建产物或本机专属配置
- [ ] 修改共享接口时已同步受影响模块并更新类型/文档
- [ ] PR 描述完整，目标分支为 `main`

## Issue 与任务看板

GitHub Issues 用于记录功能、缺陷和接口讨论；GitHub Projects 看板用于跟踪 `Todo`、`In Progress`、`Review`、`Done` 状态。任务尽量小而明确，并注明负责人、优先级、验收条件和依赖关系。开始工作前将卡片移入 `In Progress`，开 PR 后移入 `Review`，合并后移入 `Done`。
