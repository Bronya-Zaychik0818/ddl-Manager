# DDL Manager

DDL Manager 是四人小组开发的任务与时间管理 Web 应用，提供任务管理、日历与时间块规划、专注计时及宠物互动、统计与复盘笔记。各模块通过共享任务数据关联。

## 技术栈

Vue 3、TypeScript、Vite、Vue Router、Pinia。数据保存在浏览器本地的 localStorage，项目无需后端服务。

## 环境要求

- Node.js：建议使用 22.22 或更新的 22.x 版本。锁文件中的 Vite 8 要求 Node.js 20.19+ 或 22.12+，但其中的 Chokidar 6 要求 Node.js 22.22+；本项目未声明独立的 Node.js 引擎范围。
- npm：随 Node.js 安装，仓库提供 package-lock.json（lockfileVersion 3）。本机检查环境为 Node.js 22.23.2、npm 10.9.8，不代表已验证所有版本。

可运行 `node -v` 和 `npm -v` 查看本机版本。

## 安装与运行

1. 克隆[源代码仓库](https://github.com/Bronya-Zaychik0818/ddl-Manager)，在终端进入项目根目录。
2. 按锁文件安装依赖：

   ```bash
   npm ci
   ```

3. 启动开发服务器：

   ```bash
   npm run dev
   ```

4. 用浏览器打开终端输出的 **Local** 地址。停止服务时在终端按 `Ctrl+C`。

构建生产文件并在本地预览：

```bash
npm run build
npm run preview
```

预览服务启动后，同样打开终端输出的本地地址。构建产物位于 `dist/`。

## 主要目录

```text
src/
  assets/       静态资源
  components/   共用组件
  router/       路由
  services/     任务及复盘笔记等本地存储服务
  stores/       共享任务状态
  types/        共享类型
  views/
    tasks/      任务管理
    calendar/   日历与时间块
    focus/      专注计时与宠物
    dashboard/  统计与复盘
docs/           项目文档、最终报告及演示数据
```

## 本地数据说明

任务、时间块、专注记录与复盘笔记保存在当前浏览器的 `localStorage`。换浏览器、换设备或清除站点数据后，原有记录不会自动同步或恢复。演示数据脚本见 [期末周演示数据](docs/期末周演示数据.js)，使用前请阅读脚本说明，避免覆盖自己的本地数据。

## 报告与分工

最终项目报告：[19-张毓珊-DDL-Manager.pdf](docs/19-张毓珊-DDL-Manager.pdf)。成员的具体分工及工作占比以最终 PDF 为准。

| 模块 | 主要职责 |
| --- | --- |
| 基础架构与任务管理 | 工程、路由、共享任务模型、任务增删改查与持久化 |
| 日历与时间规划 | 月/周日历、时间块及任务关联 |
| 专注计时与宠物 | 计时器、专注记录、宠物展示与奖励 |
| 统计与复盘 | Dashboard、任务统计、热力图及复盘笔记 |

视频仍在剪辑中，本仓库当前不含演示视频。课程提交截止日期为 2027 年 1 月 4 日。

## 开发协作约定

各模块共用 `src/types/` 中的任务类型及 `src/stores/` 中的任务 Store。任务持久化由 `src/services/` 处理；涉及共享字段或接口的改动，应与受影响模块同步。模块自身的组件、样式和逻辑优先放在对应的 `src/views/` 目录。

日常开发从最新 `main` 建立功能分支，完成后通过 Pull Request 合并。提交前检查相关页面、共享接口影响和临时文件；公共组件、全局样式或工程配置的变更应告知组员。GitHub Issues 和 Projects 可用于记录任务、缺陷与进度。