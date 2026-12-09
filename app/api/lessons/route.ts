import { NextResponse } from 'next/server'
import { addLesson, addModule, getModuleByIdFile, getModulesByCourseFile } from '@/lib/moduleLessonFileStore'
import { requireCourseAccess, requireTeacherOrSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const body = await req.json() as { moduleId?: string; courseId?: string; title?: string; content?: string; videoUrl?: string; pdfUrl?: string }
  if (!body.title) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 })
  }
  let moduleId = body.moduleId
  if (body.courseId) {
    const access = await requireCourseAccess(guard.context, body.courseId)
    if (access) return access
  }

  if (!moduleId) {
    if (!body.courseId) {
      return NextResponse.json({ error: 'courseId is required when moduleId is missing' }, { status: 400 })
    }
    const existing = await getModulesByCourseFile(body.courseId)
    const order = existing.length + 1
    const createdModule = await addModule({ courseId: body.courseId, title: 'General', order })
    moduleId = createdModule.id
  } else {
    const lessonModule = await getModuleByIdFile(moduleId)
    if (!lessonModule) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    const access = await requireCourseAccess(guard.context, lessonModule.courseId)
    if (access) return access
  }

  const lesson = await addLesson({
    moduleId,
    title: body.title,
    content: body.content ?? '',
    videoUrl: body.videoUrl,
    pdfUrl: body.pdfUrl,
  })
  return NextResponse.json(lesson, { status: 201 })
}
