import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { Lesson, Module } from './mockData'

type ModuleRow = { id: string; course_id: string; title: string; sort_order: number }
type LessonRow = { id: string; module_id: string; title: string; content: string; video_url: string | null; pdf_url: string | null }

function mapModule(row: ModuleRow): Module { return { id: row.id, courseId: row.course_id, title: row.title, order: row.sort_order } }
function mapLesson(row: LessonRow): Lesson { return { id: row.id, moduleId: row.module_id, title: row.title, content: row.content, videoUrl: row.video_url ?? undefined, pdfUrl: row.pdf_url ?? undefined } }

export async function readModules(): Promise<Module[]> {
  const { data, error } = await createSupabaseAdminClient().from('modules').select('id, course_id, title, sort_order').order('sort_order')
  if (error) throw new Error(`Failed to read modules: ${error.message}`)
  return (data ?? []).map(mapModule)
}

export async function getModulesByCourseFile(courseId: string): Promise<Module[]> {
  const { data, error } = await createSupabaseAdminClient().from('modules').select('id, course_id, title, sort_order').eq('course_id', courseId).order('sort_order')
  if (error) throw new Error(`Failed to read course modules: ${error.message}`)
  return (data ?? []).map(mapModule)
}

export async function addModule(data: Omit<Module, 'id'>): Promise<Module> {
  const { data: row, error } = await createSupabaseAdminClient().from('modules').insert({ course_id: data.courseId, title: data.title, sort_order: data.order }).select('id, course_id, title, sort_order').single()
  if (error || !row) throw new Error(`Failed to create module: ${error?.message ?? 'no row returned'}`)
  return mapModule(row)
}

export async function getModuleByIdFile(id: string): Promise<Module | undefined> {
  const { data, error } = await createSupabaseAdminClient().from('modules').select('id, course_id, title, sort_order').eq('id', id).maybeSingle()
  if (error) throw new Error(`Failed to read module: ${error.message}`)
  return data ? mapModule(data) : undefined
}

export async function deleteModule(id: string): Promise<void> {
  const { error } = await createSupabaseAdminClient().from('modules').delete().eq('id', id)
  if (error) throw new Error(`Failed to delete module: ${error.message}`)
}

export async function readLessons(): Promise<Lesson[]> {
  const { data, error } = await createSupabaseAdminClient().from('lessons').select('id, module_id, title, content, video_url, pdf_url').order('sort_order')
  if (error) throw new Error(`Failed to read lessons: ${error.message}`)
  return (data ?? []).map(mapLesson)
}

export async function getLessonsByModuleFile(moduleId: string): Promise<Lesson[]> {
  const { data, error } = await createSupabaseAdminClient().from('lessons').select('id, module_id, title, content, video_url, pdf_url').eq('module_id', moduleId).order('sort_order')
  if (error) throw new Error(`Failed to read module lessons: ${error.message}`)
  return (data ?? []).map(mapLesson)
}

export async function getLessonsByCourseFile(courseId: string): Promise<Lesson[]> {
  const modules = await getModulesByCourseFile(courseId)
  if (!modules.length) return []
  const { data, error } = await createSupabaseAdminClient().from('lessons').select('id, module_id, title, content, video_url, pdf_url').in('module_id', modules.map(module => module.id)).order('sort_order')
  if (error) throw new Error(`Failed to read course lessons: ${error.message}`)
  return (data ?? []).map(mapLesson)
}

export async function getLessonByIdFile(id: string): Promise<Lesson | undefined> {
  const { data, error } = await createSupabaseAdminClient().from('lessons').select('id, module_id, title, content, video_url, pdf_url').eq('id', id).maybeSingle()
  if (error) throw new Error(`Failed to read lesson: ${error.message}`)
  return data ? mapLesson(data) : undefined
}

export async function addLesson(data: Omit<Lesson, 'id'>): Promise<Lesson> {
  const { data: row, error } = await createSupabaseAdminClient().from('lessons').insert({ module_id: data.moduleId, title: data.title, content: data.content, video_url: data.videoUrl ?? null, pdf_url: data.pdfUrl ?? null }).select('id, module_id, title, content, video_url, pdf_url').single()
  if (error || !row) throw new Error(`Failed to create lesson: ${error?.message ?? 'no row returned'}`)
  return mapLesson(row)
}

export async function updateLessonFile(id: string, patch: Partial<Omit<Lesson, 'id'>>): Promise<Lesson | undefined> {
  const payload: Record<string, string | null | undefined> = { module_id: patch.moduleId, title: patch.title, content: patch.content, video_url: patch.videoUrl, pdf_url: patch.pdfUrl }
  Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key])
  const { data, error } = await createSupabaseAdminClient().from('lessons').update(payload).eq('id', id).select('id, module_id, title, content, video_url, pdf_url').maybeSingle()
  if (error) throw new Error(`Failed to update lesson: ${error.message}`)
  return data ? mapLesson(data) : undefined
}

export async function deleteLesson(id: string): Promise<void> {
  const { error } = await createSupabaseAdminClient().from('lessons').delete().eq('id', id)
  if (error) throw new Error(`Failed to delete lesson: ${error.message}`)
}
