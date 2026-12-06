<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useTaskStore } from '@/stores/task'
import type {
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskStatus,
} from '@/types/task'
import TaskFilters from '@/components/tasks/TaskFilters.vue'
import TaskForm from '@/components/tasks/TaskForm.vue'
import TaskList from '@/components/tasks/TaskList.vue'

/**
 * 任务中心页面：组合表单、筛选和列表，维护页面级筛选条件。
 * 所有数据读写都走 useTaskStore，页面不直接碰 localStorage。
 */
const store = useTaskStore()

const keyword = ref('')
const statusFilter = ref<TaskStatus | 'all'>('all')
const priorityFilter = ref<TaskPriority | 'all'>('all')

const showForm = ref(false)
const editingTask = ref<Task | null>(null)

const toast = ref<{ type: 'ok' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | undefined

/** Store 已固定排序规则（未完成优先 → 截止日期 → 更新时间），这里不再排序 */
const filteredTasks = computed(() =>
  store.filterTasks({
    keyword: keyword.value,
    status: statusFilter.value,
    priority: priorityFilter.value,
  }),
)

const hasTasks = computed(() => store.allTasks.length > 0)

const emptyText = computed(() =>
  hasTasks.value
    ? '没有符合筛选条件的任务，换个条件试试。'
    : '还没有任务。点右上角「新建任务」开始安排。',
)

/** 编辑时不能依赖自己，所以要把当前任务从候选里排除 */
const dependencyCandidates = computed(() =>
  store.allTasks.filter((task) => task.id !== editingTask.value?.id),
)

function openCreate(): void {
  editingTask.value = null
  showForm.value = true
}

function openEdit(task: Task): void {
  editingTask.value = task
  showForm.value = true
}

function closeForm(): void {
  showForm.value = false
  editingTask.value = null
}

function showToast(type: 'ok' | 'error', text: string): void {
  toast.value = { type, text }
  if (toastTimer) {
    clearTimeout(toastTimer)
  }
  toastTimer = setTimeout(() => {
    toast.value = null
  }, 3000)
}

function handleSubmit(input: CreateTaskInput): void {
  try {
    if (editingTask.value) {
      store.updateTask(editingTask.value.id, input)
      showToast('ok', '任务已更新')
    } else {
      store.addTask(input)
      showToast('ok', '任务已创建')
    }
    closeForm()
  } catch (error) {
    // updateTask 找不到任务会抛错，这里给用户明确提示，不假装成功
    showToast('error', error instanceof Error ? error.message : '保存失败，请重试')
  }
}

/** 勾选 = 直接完成；取消勾选 = 回到未开始，不走三态循环 */
function handleToggle(task: Task): void {
  try {
    store.updateTask(task.id, {
      status: task.status === 'done' ? 'todo' : 'done',
    })
  } catch (error) {
    showToast('error', error instanceof Error ? error.message : '状态更新失败')
  }
}

function handleRemove(task: Task): void {
  const confirmed = window.confirm(
    `确定删除「${task.title}」吗？删除后不可恢复，其他任务对它的依赖也会被清理。`,
  )
  if (!confirmed) {
    return
  }

  try {
    store.deleteTask(task.id)
    if (editingTask.value?.id === task.id) {
      closeForm()
    }
    showToast('ok', '任务已删除')
  } catch (error) {
    showToast('error', error instanceof Error ? error.message : '删除失败')
  }
}

function resetFilters(): void {
  keyword.value = ''
  statusFilter.value = 'all'
  priorityFilter.value = 'all'
}

onBeforeUnmount(() => {
  if (toastTimer) {
    clearTimeout(toastTimer)
  }
})
</script>

<template>
  <section class="page task-page">
    <header class="task-page__head">
      <div>
        <h1>任务中心</h1>
        <p class="task-page__summary">
          共 {{ store.allTasks.length }} 条任务，其中
          {{ store.completedTasks.length }} 条已完成。
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">
        ＋ 新建任务
      </button>
    </header>

    <div v-if="toast" class="toast" :class="`toast--${toast.type}`" role="status">
      <span>{{ toast.text }}</span>
      <button
        type="button"
        class="toast__close"
        aria-label="关闭提示"
        @click="toast = null"
      >
        ×
      </button>
    </div>

    <TaskForm
      v-if="showForm"
      :task="editingTask"
      :available-tasks="dependencyCandidates"
      @submit="handleSubmit"
      @cancel="closeForm"
    />

    <TaskFilters
      v-model:keyword="keyword"
      v-model:status="statusFilter"
      v-model:priority="priorityFilter"
      @reset="resetFilters"
    />

    <TaskList
      :tasks="filteredTasks"
      :empty-text="emptyText"
      @toggle="handleToggle"
      @edit="openEdit"
      @remove="handleRemove"
    />
  </section>
</template>

<style scoped>
.task-page {
  padding: 28px 32px 36px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  box-shadow: 0 10px 28px rgba(56, 37, 23, .045);
}
.task-page h1 { font-family: 'STSong', 'Songti SC', 'SimSun', serif; font-size: 30px; letter-spacing: 0; }
.task-page__head {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 18px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border);
}
.task-page :deep(.task-filters) { padding: 13px 0 16px; border-bottom: 1px solid var(--border); }
.task-page :deep(.task-item) { border-radius: 5px; background: var(--bg); transition: border-color 160ms ease-out, background 160ms ease-out; }
.task-page :deep(.task-item:hover) { border-color: var(--accent-border); }
.task-page :deep(.task-form) { border-radius: 5px; background: var(--bg); }
.task-page :deep(.empty-state) { border-radius: 5px; background: var(--bg); }
@media (max-width: 580px) { .task-page { padding: 18px 16px 24px; } }

.task-page__summary {
  margin-top: 4px;
  font-size: 14px;
}

.toast {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  margin-bottom: 16px;
  border-radius: 8px;
  font-size: 14px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-h);
}

.toast--ok {
  border-color: rgba(47, 133, 90, 0.45);
  background: rgba(47, 133, 90, 0.1);
}

.toast--error {
  border-color: rgba(209, 67, 67, 0.45);
  background: rgba(209, 67, 67, 0.1);
}

.toast__close {
  border: none;
  background: none;
  color: inherit;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  opacity: 0.7;
}

.toast__close:hover {
  opacity: 1;
}
</style>
