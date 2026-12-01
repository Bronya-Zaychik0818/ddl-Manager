<script setup lang="ts">
import type { Task, TaskPriority } from '@/types/task'

/**
 * 单条任务：只负责展示和触发事件，不直接调 Store、不改数据。
 * 依赖标题由父级解析好传进来，避免组件各自去查任务表。
 */
const props = defineProps<{
  task: Task
  /** 依赖任务的标题，已经由父级把 id 解析成可读文字 */
  dependencyTitles: string[]
  /** 依赖里还有未完成的任务 */
  blocked: boolean
}>()

const emit = defineEmits<{
  toggle: [task: Task]
  edit: [task: Task]
  remove: [task: Task]
}>()

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

const STATUS_LABELS: Record<Task['status'], string> = {
  todo: '未开始',
  'in-progress': '进行中',
  done: '已完成',
}
</script>

<template>
  <li class="task-item" :class="{ 'task-item--done': props.task.status === 'done' }">
    <input
      class="task-item__check"
      type="checkbox"
      :checked="props.task.status === 'done'"
      :aria-label="`切换「${props.task.title}」的完成状态`"
      @change="emit('toggle', props.task)"
    />

    <div class="task-item__body">
      <div class="task-item__head">
        <span class="task-item__title">{{ props.task.title }}</span>
        <span class="badge" :class="`badge--priority-${props.task.priority}`">
          {{ PRIORITY_LABELS[props.task.priority] }}
        </span>
        <span class="badge" :class="`badge--${props.task.status}`">
          {{ STATUS_LABELS[props.task.status] }}
        </span>
      </div>

      <p v-if="props.task.description" class="task-item__desc">
        {{ props.task.description }}
      </p>

      <div class="task-item__meta">
        <span v-if="props.task.dueDate">
          截止 {{ props.task.dueDate.slice(0, 10) }}
        </span>
        <span v-if="props.dependencyTitles.length">
          依赖：{{ props.dependencyTitles.join('、') }}
          <span v-if="props.blocked" class="task-item__blocked">（未完成）</span>
        </span>
      </div>
    </div>

    <div class="task-item__actions">
      <button type="button" class="btn btn-ghost btn-sm" @click="emit('edit', props.task)">
        编辑
      </button>
      <button type="button" class="btn btn-danger btn-sm" @click="emit('remove', props.task)">
        删除
      </button>
    </div>
  </li>
</template>

<style scoped>
.task-item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg);
}

.task-item--done {
  opacity: 0.62;
}

.task-item--done .task-item__title {
  text-decoration: line-through;
}

.task-item__check {
  width: 18px;
  height: 18px;
  margin-top: 3px;
  flex: none;
  accent-color: var(--accent);
  cursor: pointer;
}

.task-item__body {
  flex: 1;
  min-width: 0;
}

.task-item__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.task-item__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-h);
  overflow-wrap: anywhere;
}

.task-item__desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text);
  overflow-wrap: anywhere;
}

.task-item__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 6px;
  font-size: 12px;
  color: var(--text);
}

.task-item__blocked {
  color: #b7791f;
}

.task-item__actions {
  display: flex;
  gap: 6px;
  flex: none;
}

@media (max-width: 640px) {
  .task-item {
    flex-wrap: wrap;
  }

  .task-item__actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
