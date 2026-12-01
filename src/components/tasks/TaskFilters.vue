<script setup lang="ts">
import type { TaskPriority, TaskStatus } from '@/types/task'

/**
 * 筛选控件只负责把用户的选择交给父级，不复制任务数据、不做过滤。
 * 三个 v-model 分别对应：关键词、状态、优先级。
 */
const keyword = defineModel<string>('keyword', { required: true })
const status = defineModel<TaskStatus | 'all'>('status', { required: true })
const priority = defineModel<TaskPriority | 'all'>('priority', { required: true })

const emit = defineEmits<{ reset: [] }>()
</script>

<template>
  <div class="task-filters">
    <input
      v-model="keyword"
      class="task-filters__search"
      type="search"
      placeholder="搜索标题或描述…"
      aria-label="搜索任务"
    />

    <select v-model="status" aria-label="按状态筛选">
      <option value="all">全部状态</option>
      <option value="todo">未开始</option>
      <option value="in-progress">进行中</option>
      <option value="done">已完成</option>
    </select>

    <select v-model="priority" aria-label="按优先级筛选">
      <option value="all">全部优先级</option>
      <option value="high">高优先级</option>
      <option value="medium">中优先级</option>
      <option value="low">低优先级</option>
    </select>

    <button type="button" class="btn btn-ghost btn-sm" @click="emit('reset')">
      重置
    </button>
  </div>
</template>

<style scoped>
.task-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 16px;
}

.task-filters__search {
  flex: 1 1 240px;
  min-width: 0;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font: inherit;
  font-size: 14px;
}

.task-filters select {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font: inherit;
  font-size: 14px;
}

.task-filters__search:focus,
.task-filters select:focus {
  outline: 2px solid var(--accent-border);
  outline-offset: 1px;
}

@media (max-width: 640px) {
  .task-filters > * {
    flex: 1 1 100%;
  }
}
</style>
