<script setup lang="ts">
import { computed } from 'vue'
import type { Task } from '@/types/task'
import { useTaskStore } from '@/stores/task'
import TaskItem from './TaskItem.vue'

/**
 * 列表布局：负责把任务数组渲染成列表，并把依赖 id 解析成标题。
 * 不直接读写 localStorage，数据都来自父级传进来的 tasks。
 */
const props = defineProps<{
  tasks: Task[]
  /** 列表为空时显示的文案，由父级区分“没有任务”和“没有搜索结果” */
  emptyText: string
}>()

const emit = defineEmits<{
  toggle: [task: Task]
  edit: [task: Task]
  remove: [task: Task]
}>()

const store = useTaskStore()

/** 逐条解析依赖，同时判断依赖中是否还有未完成的 */
function dependencyInfo(task: Task): { titles: string[]; blocked: boolean } {
  const titles: string[] = []
  let blocked = false

  for (const id of task.dependencyIds) {
    const dependency = store.getTaskById(id)
    if (!dependency) {
      // 依赖可能已被删除，Store 删除时一般会清理，这里再兜一层
      continue
    }
    titles.push(dependency.title)
    if (dependency.status !== 'done') {
      blocked = true
    }
  }

  return { titles, blocked }
}

const rows = computed(() =>
  props.tasks.map((task) => ({ task, ...dependencyInfo(task) })),
)
</script>

<template>
  <ul v-if="props.tasks.length" class="task-list">
    <TaskItem
      v-for="row in rows"
      :key="row.task.id"
      :task="row.task"
      :dependency-titles="row.titles"
      :blocked="row.blocked"
      @toggle="emit('toggle', $event)"
      @edit="emit('edit', $event)"
      @remove="emit('remove', $event)"
    />
  </ul>

  <p v-else class="empty-state">{{ props.emptyText }}</p>
</template>

<style scoped>
.task-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.empty-state {
  padding: 40px 16px;
  border: 1px dashed var(--border);
  border-radius: 10px;
  text-align: center;
  font-size: 14px;
  color: var(--text);
}
</style>
