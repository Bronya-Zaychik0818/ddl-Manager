<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { dateKey } from './metrics'
import { useReviewNoteStore } from '@/stores/reviewNote'
import type { ReviewNote } from '@/types/reviewNote'
import { filterReviewNotes, type NotePreset } from './noteFilters'

const props = defineProps<{ selectedDate: string | null; preview?: boolean; previewNotes?: ReviewNote[] }>()
const emit = defineEmits<{ clearDate: [] }>()
const today = new Date()
const todayKey = dateKey(today)
const store = useReviewNoteStore()
const notesSource = computed(() => props.preview ? props.previewNotes ?? [] : store.notes)
const preset = ref<NotePreset>('all')
const rangeStart = ref('')
const rangeEnd = ref('')
const firstPreviewNote = props.previewNotes?.[0]
const editingId = ref<string | null>(props.preview ? firstPreviewNote?.id ?? null : null)
const title = ref(props.preview ? firstPreviewNote?.title ?? '' : '')
const body = ref(props.preview ? firstPreviewNote?.body ?? '' : '')
const noteDate = ref(props.preview ? firstPreviewNote?.date ?? todayKey : todayKey)
const savedDraft = ref({ title: title.value, body: body.value, date: noteDate.value })
const message = ref('')
const error = ref('')

const dirty = computed(() =>
  title.value !== savedDraft.value.title ||
  body.value !== savedDraft.value.body ||
  noteDate.value !== savedDraft.value.date)
const weekStart = dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7)))
const monthStart = dateKey(new Date(today.getFullYear(), today.getMonth(), 1))
const invalidRange = computed(() => preset.value === 'custom' && !!rangeStart.value && !!rangeEnd.value && rangeStart.value > rangeEnd.value)
const filterLabel = computed(() => {
  if (props.selectedDate) return `图表日期：${props.selectedDate}`
  if (preset.value === 'today') return `今天：${todayKey}`
  if (preset.value === 'week') return `本周：${weekStart} 至 ${todayKey}`
  if (preset.value === 'month') return `本月：${monthStart} 至 ${todayKey}`
  if (preset.value === 'custom') return `自定义：${rangeStart.value || '不限'} 至 ${rangeEnd.value || '不限'}`
  return '全部日期'
})
const filteredNotes = computed(() => filterReviewNotes(notesSource.value, {
  selectedDate: props.selectedDate, preset: preset.value, today: todayKey,
  weekStart, monthStart, rangeStart: rangeStart.value, rangeEnd: rangeEnd.value,
}))
const selectedNote = computed(() => notesSource.value.find(note => note.id === editingId.value))

function confirmDiscard(): boolean {
  return !dirty.value || window.confirm('当前笔记有未保存的修改。确定放弃修改吗？')
}
function useDraft(next: { title: string; body: string; date: string }, id: string | null): void {
  editingId.value = id
  title.value = next.title
  body.value = next.body
  noteDate.value = next.date
  savedDraft.value = { ...next }
  message.value = ''
  error.value = ''
}
function newNote(): void {
  if (!confirmDiscard()) return
  useDraft({ title: '', body: '', date: props.selectedDate ?? todayKey }, null)
}
function editNote(note: ReviewNote): void {
  if (editingId.value === note.id || !confirmDiscard()) return
  useDraft({ title: note.title, body: note.body, date: note.date }, note.id)
}
function saveNote(): void {
  if (props.preview) return
  error.value = ''
  if (!title.value.trim() || !body.value.trim() || !noteDate.value) {
    error.value = '请填写归属日期、标题和正文。'
    return
  }
  try {
    const input = { title: title.value, body: body.value, date: noteDate.value }
    if (editingId.value) store.updateNote(editingId.value, input)
    else store.addNote(input)
    useDraft({ title: '', body: '', date: props.selectedDate ?? todayKey }, null)
    message.value = '笔记已保存到当前浏览器。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '保存失败，请重试。'
  }
}
function deleteNote(note: ReviewNote): void {
  if (props.preview) return
  if (!window.confirm(`确定删除「${note.title}」吗？删除后无法恢复。`)) return
  if (editingId.value === note.id && !confirmDiscard()) return
  try {
    store.deleteNote(note.id)
    if (editingId.value === note.id) useDraft({ title: '', body: '', date: props.selectedDate ?? todayKey }, null)
    message.value = '笔记已删除。'
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '删除失败，请重试。'
  }
}
function beforeUnload(event: BeforeUnloadEvent): void {
  if (!dirty.value) return
  event.preventDefault()
  event.returnValue = ''
}
window.addEventListener('beforeunload', beforeUnload)
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload))
onBeforeRouteLeave(() => confirmDiscard())
</script>

<template>
  <section class="panel notes-panel" aria-labelledby="notes-heading">
    <div class="section-heading">
      <div><h2 id="notes-heading">复盘笔记</h2><p class="notes-hint">纯文本笔记仅保存在当前浏览器。</p></div>
      <button type="button" class="btn btn-primary btn-sm" :disabled="preview" @click="newNote">新增笔记</button>
    </div>
    <div class="notes-filters">
      <div class="notes-presets" aria-label="笔记日期筛选">
        <button v-for="option in [{ value: 'all', label: '全部' }, { value: 'today', label: '今天' }, { value: 'week', label: '本周' }, { value: 'month', label: '本月' }, { value: 'custom', label: '自定义' }] as const" :key="option.value" type="button" class="btn btn-sm" :class="!selectedDate && preset === option.value ? 'btn-primary' : 'btn-ghost'" :aria-pressed="!selectedDate && preset === option.value" @click="preset = option.value">{{ option.label }}</button>
      </div>
      <div v-if="preset === 'custom'" class="notes-range">
        <label class="field">起始日期<input v-model="rangeStart" type="date" /></label>
        <label class="field">结束日期<input v-model="rangeEnd" type="date" /></label>
      </div>
      <p v-if="invalidRange && !selectedDate" class="form-error">起始日期不能晚于结束日期。</p>
      <div class="notes-filter-status"><span>当前筛选：{{ filterLabel }}</span><button v-if="selectedDate" type="button" class="btn btn-ghost btn-sm" @click="emit('clearDate')">清除图表日期</button><button v-else-if="preset !== 'all'" type="button" class="btn btn-ghost btn-sm" @click="preset = 'all'; rangeStart = ''; rangeEnd = ''">清除筛选</button></div>
    </div>
    <div class="notes-layout">
      <div class="notes-list-wrap">
        <p class="notes-count">{{ filteredNotes.length }} 条笔记</p>
        <ul v-if="filteredNotes.length" class="notes-list">
          <li v-for="note in filteredNotes" :key="note.id">
            <button type="button" class="notes-item" :class="{ active: editingId === note.id }" @click="editNote(note)">
              <time :datetime="note.date">{{ note.date }}</time><strong>{{ note.title }}</strong><span>{{ note.body }}</span>
            </button>
          </li>
        </ul>
        <p v-else class="empty">{{ notesSource.length ? '当前日期筛选没有笔记。' : '还没有复盘笔记。' }}</p>
      </div>
      <form class="notes-editor" @submit.prevent="saveNote">
        <div class="notes-editor-head"><h3>{{ editingId ? '编辑笔记' : '新笔记' }}</h3><span v-if="dirty" class="badge">未保存</span></div>
        <p v-if="editingId && !filteredNotes.some(note => note.id === editingId)" class="notes-hint">正在编辑的笔记不在当前筛选结果中，草稿已保留。</p>
        <label class="field">归属日期<input v-model="noteDate" type="date" required :disabled="preview" /></label>
        <label class="field">标题<input v-model="title" type="text" maxlength="120" required :readonly="preview" placeholder="写下复盘主题" /></label>
        <label class="field">正文<textarea v-model="body" :rows="preview ? 12 : 7" required :readonly="preview" placeholder="记录进展、问题和下一步"></textarea></label>
        <p v-if="selectedNote" class="notes-meta">创建：{{ new Date(selectedNote.createdAt).toLocaleString('zh-CN') }} · 更新：{{ new Date(selectedNote.updatedAt).toLocaleString('zh-CN') }}</p>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <p v-if="message" class="notes-success" role="status">{{ message }}</p>
        <div class="notes-actions"><button type="submit" class="btn btn-primary btn-sm" :disabled="preview">保存笔记</button><button v-if="selectedNote" type="button" class="btn btn-danger btn-sm" :disabled="preview" @click="deleteNote(selectedNote)">删除</button></div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.notes-panel { margin-top: 0; }
.notes-hint, .notes-count, .notes-meta { color: var(--text); font-size: 12px; }
.notes-filters { margin-bottom: 16px; }
.notes-presets, .notes-range, .notes-filter-status, .notes-actions, .notes-editor-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.notes-presets { margin-bottom: 10px; }
.notes-range { gap: 12px; margin-bottom: 10px; }
.notes-range .field { min-width: 150px; }
.notes-filter-status { color: var(--text-h); font-size: 13px; }
.notes-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 16px; }
.notes-list-wrap, .notes-editor { min-width: 0; }
.notes-count { margin-bottom: 8px; }
.notes-list { list-style: none; padding: 0; margin: 0; max-height: 380px; overflow-y: auto; }
.notes-list li + li { margin-top: 6px; }
.notes-item { display: flex; flex-direction: column; width: 100%; min-width: 0; padding: 10px; text-align: left; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); cursor: pointer; }
.notes-item:hover, .notes-item.active { border-color: var(--accent-border); background: var(--accent-bg); }
.notes-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.notes-item time { font-size: 11px; }
.notes-item strong { color: var(--text-h); font-size: 14px; }
.notes-item span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 12px; }
.notes-editor { display: flex; flex-direction: column; gap: 10px; }
.notes-editor-head { justify-content: space-between; }
.notes-editor h3 { margin: 0; color: var(--text-h); font-size: 16px; }
.notes-editor .field { width: 100%; }
.notes-editor textarea { resize: vertical; }
.notes-actions { margin-top: 4px; }
.notes-success { color: #2f855a; font-size: 13px; }
.notes-filters { padding: 10px 12px; border-radius: 8px; background: var(--surface); }
.notes-presets { gap: 4px; }
.notes-filter-status { justify-content: space-between; gap: 8px; }
.notes-layout { grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 12px; }
.notes-list-wrap { padding-right: 12px; border-right: 1px solid var(--border); }
.notes-count { font-weight: 600; color: var(--text-h); }
.notes-item { gap: 3px; padding: 9px 11px; border-color: transparent; border-bottom-color: var(--border); border-radius: 6px; }
.notes-item:hover, .notes-item.active { border-color: var(--accent-border); }
.notes-item time { color: var(--text); font-variant-numeric: tabular-nums; }
.notes-item strong { font-weight: 600; }
.notes-editor { gap: 9px; }
.notes-editor-head { padding-bottom: 8px; border-bottom: 1px solid var(--border); }
.notes-editor h3 { font-size: 17px; }
.notes-actions { padding-top: 4px; }
@media (max-width: 700px) {
  .notes-layout { grid-template-columns: minmax(0, 1fr); }
  .notes-list { max-height: 240px; }
  .notes-list-wrap { padding-right: 0; padding-bottom: 12px; border-right: 0; border-bottom: 1px solid var(--border); }
}
</style>
