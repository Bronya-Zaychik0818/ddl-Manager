export interface ReviewNote {
  id: string
  title: string
  body: string
  /** 笔记归属的本地日历日期，格式 YYYY-MM-DD。 */
  date: string
  createdAt: string
  updatedAt: string
}

export type ReviewNoteInput = Pick<ReviewNote, 'title' | 'body' | 'date'>
