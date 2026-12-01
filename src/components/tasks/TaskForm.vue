<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { CreateTaskInput, Task, TaskPriority } from '@/types/task'

/**
 * 任务表单：只负责输入和校验，提交时把整理好的 CreateTaskInput 交给父级。
 * 新增和编辑共用同一个表单，编辑时由父级传入 task 预填。
 */
const props = defineProps<{
  /** 编辑时传入原任务；新增时为 null 或不传 */
  task?: Task | null
  /** 可选作依赖的任务，父级已经排除掉当前任务自己 */
  availableTasks: Task[]
}>()

const emit = defineEmits<{
  submit: [input: CreateTaskInput]
  cancel: []
}>()

const form = reactive({
  title: '',
  description: '',
  dueDate: '',
  priority: 'medium' as TaskPriority,
  dependencyIds: [] as string[],
})

const errorMessage = ref('')

/** 把 props.task 或空值写回表单，切换编辑对象时不会残留上一条的数据 */
function resetForm(): void {
  form.title = props.task?.title ?? ''
  form.description = props.task?.description ?? ''
  form.dueDate = props.task?.dueDate?.slice(0, 10) ?? ''
  form.priority = props.task?.priority ?? 'medium'
  form.dependencyIds = [...(props.task?.dependencyIds ?? [])]
  errorMessage.value = ''
}

watch(() => props.task, resetForm, { immediate: true })

function handleSubmit(): void {
  const title = form.title.trim()
  if (!title) {
    errorMessage.value = '标题不能为空'
    return
  }

  emit('submit', {
    title,
    // 空描述和空日期不写入任务对象，避免出现空字符串字段
    description: form.description.trim() || undefined,
    dueDate: form.dueDate || undefined,
    priority: form.priority,
    dependencyIds: [...form.dependencyIds],
  })
}
</script>

<template>
  <form class="task-form" @submit.prevent="handleSubmit">
    <div class="task-form__grid">
      <div class="field task-form__title">
        <label for="task-title">标题 <span class="required">*</span></label>
        <input
          id="task-title"
          v-model="form.title"
          type="text"
          placeholder="例如：完成操作系统实验报告"
        />
      </div>

      <div class="field">
        <label for="task-priority">优先级</label>
        <select id="task-priority" v-model="form.priority">
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>
      </div>

      <div class="field">
        <label for="task-due">截止日期</label>
        <input id="task-due" v-model="form.dueDate" type="date" />
      </div>
    </div>

    <div class="field">
      <label for="task-desc">描述</label>
      <textarea
        id="task-desc"
        v-model="form.description"
        rows="2"
        placeholder="可选，补充任务细节"
      />
    </div>

    <div class="field">
      <span class="field-label">依赖任务</span>
      <p v-if="availableTasks.length === 0" class="field-hint">
        还没有其他任务可以依赖。
      </p>
      <div v-else class="task-form__deps">
        <label
          v-for="candidate in availableTasks"
          :key="candidate.id"
          class="dep-option"
        >
          <input
            v-model="form.dependencyIds"
            type="checkbox"
            :value="candidate.id"
          />
          <span>{{ candidate.title }}</span>
        </label>
      </div>
      <p class="field-hint">依赖没完成时，列表里会给这条任务标出来。</p>
    </div>

    <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>

    <div class="task-form__actions">
      <button type="submit" class="btn btn-primary">
        {{ props.task ? '保存修改' : '创建任务' }}
      </button>
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">
        取消
      </button>
    </div>
  </form>
</template>

<style scoped>
.task-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}

.task-form__grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 12px;
}

.task-form__title {
  grid-column: span 1;
}

.task-form__deps {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  max-height: 132px;
  overflow-y: auto;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.dep-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  cursor: pointer;
}

.task-form__actions {
  display: flex;
  gap: 8px;
  padding-top: 4px;
}

@media (max-width: 720px) {
  .task-form__grid {
    grid-template-columns: 1fr;
  }
}
</style>
