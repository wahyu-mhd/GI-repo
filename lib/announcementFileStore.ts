import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { Announcement, AnnouncementComment } from './mockData'

type AnnouncementRow = { id: string; course_id: string; author_name: string; message: string; created_at: string }
type CommentRow = { id: string; announcement_id: string; author_name: string; message: string; created_at: string }
function mapAnnouncement(row: AnnouncementRow): Announcement { return { id: row.id, courseId: row.course_id, authorName: row.author_name, message: row.message, createdAt: row.created_at } }
function mapComment(row: CommentRow): AnnouncementComment { return { id: row.id, announcementId: row.announcement_id, authorName: row.author_name, message: row.message, createdAt: row.created_at } }

export async function readAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await createSupabaseAdminClient().from('announcements').select('id, course_id, author_name, message, created_at').order('created_at', { ascending: false })
  if (error) throw new Error(`Failed to read announcements: ${error.message}`)
  return (data ?? []).map(mapAnnouncement)
}

export async function addAnnouncement(data: Omit<Announcement, 'id' | 'createdAt'> & { createdAt?: string; authorId?: string }): Promise<Announcement> {
  const { data: row, error } = await createSupabaseAdminClient().from('announcements').insert({ course_id: data.courseId, author_id: data.authorId ?? null, author_name: data.authorName, message: data.message, created_at: data.createdAt ?? new Date().toISOString() }).select('id, course_id, author_name, message, created_at').single()
  if (error || !row) throw new Error(`Failed to create announcement: ${error?.message ?? 'no row returned'}`)
  return mapAnnouncement(row)
}

export async function getAnnouncementsByCourseFile(courseId: string): Promise<Announcement[]> {
  return (await readAnnouncements()).filter(announcement => announcement.courseId === courseId)
}

export async function getAnnouncementByIdFile(announcementId: string): Promise<Announcement | undefined> {
  const { data, error } = await createSupabaseAdminClient().from('announcements').select('id, course_id, author_name, message, created_at').eq('id', announcementId).maybeSingle()
  if (error) throw new Error(`Failed to read announcement: ${error.message}`)
  return data ? mapAnnouncement(data) : undefined
}

export async function addAnnouncementComment(data: Omit<AnnouncementComment, 'id' | 'createdAt'> & { authorId?: string }): Promise<AnnouncementComment> {
  const { data: row, error } = await createSupabaseAdminClient().from('announcement_comments').insert({ announcement_id: data.announcementId, author_id: data.authorId ?? null, author_name: data.authorName, message: data.message }).select('id, announcement_id, author_name, message, created_at').single()
  if (error || !row) throw new Error(`Failed to create announcement comment: ${error?.message ?? 'no row returned'}`)
  return mapComment(row)
}

export async function getCommentsForAnnouncementFile(announcementId: string): Promise<AnnouncementComment[]> {
  const { data, error } = await createSupabaseAdminClient().from('announcement_comments').select('id, announcement_id, author_name, message, created_at').eq('announcement_id', announcementId).order('created_at')
  if (error) throw new Error(`Failed to read announcement comments: ${error.message}`)
  return (data ?? []).map(mapComment)
}

export type AnnouncementThread = Announcement & { comments: AnnouncementComment[] }
export async function getAnnouncementThreadByCourse(courseId: string): Promise<AnnouncementThread[]> {
  const announcements = await getAnnouncementsByCourseFile(courseId)
  return Promise.all(announcements.map(async announcement => ({ ...announcement, comments: await getCommentsForAnnouncementFile(announcement.id) })))
}
