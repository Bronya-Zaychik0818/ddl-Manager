import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loadReviewNotes, saveReviewNotes } from '@/services/reviewNoteStorage'
import type { ReviewNote, ReviewNoteInput } from '@/types/reviewNote'

export const useReviewNoteStore = defineStore('reviewNotes', () => {
  const notes = ref<ReviewNote[]>(loadReviewNotes())

  function persist(next: ReviewNote[]): void {
    if (!saveReviewNotes(next)) throw new Error('浏览器未能保存笔记，请检查存储空间或权限。')
    notes.value = next
  }

  function addNote(input: ReviewNoteInput): ReviewNote {
    const timestamp = new Date().toISOString()
    const note: ReviewNote = {
      id: typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `note-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title: input.title.trim(), body: input.body.trim(), date: input.date,
      createdAt: timestamp, updatedAt: timestamp,
    }
    persist([note, ...notes.value])
    return note
  }

  function updateNote(id: string, input: ReviewNoteInput): void {
    if (!notes.value.some(note => note.id === id)) throw new Error('笔记不存在或已删除。')
    persist(notes.value.map(note => note.id === id
      ? { ...note, title: input.title.trim(), body: input.body.trim(), date: input.date, updatedAt: new Date().toISOString() }
      : note))
  }

  function deleteNote(id: string): void {
    if (!notes.value.some(note => note.id === id)) throw new Error('笔记不存在或已删除。')
    persist(notes.value.filter(note => note.id !== id))
  }

  return { notes, addNote, updateNote, deleteNote }
})
