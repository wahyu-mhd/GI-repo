import { NextResponse } from 'next/server'
import {
  addModule,
  getLessonByIdFile,
  getModuleByIdFile,
  readLessons,
  readModules,
  updateLessonFile,
  writeModules,
  writeLessons,
} from '@/lib/moduleLessonFileStore'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess, requireTeacherOrSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await params
  const lesson = await getLessonByIdFile(lessonId)
  if (!lesson) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const lessonModule = lesson.moduleId ? await getModuleByIdFile(lesson.moduleId) : undefined
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  if (!lessonModule) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(context, lessonModule.courseId)
  if (access) return access
  return NextResponse.json(lesson)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await params
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const existing = await getLessonByIdFile(lessonId)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const existingModule = existing.moduleId ? await getModuleByIdFile(existing.moduleId) : undefined
  if (!existingModule) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(guard.context, existingModule.courseId)
  if (access) return access

  const body = await req.json() as {
    moduleId?: string
    title?: string
    content?: string
    videoUrl?: string
    pdfUrl?: string
    courseId?: string
  }

  let moduleId = body.moduleId ?? existing.moduleId
  if (body.moduleId) {
    const lessonModule = await getModuleByIdFile(body.moduleId)
    if (!lessonModule) {
      return NextResponse.json({ error: 'Invalid moduleId' }, { status: 400 })
    }
  } else if (!moduleId && body.courseId) {
    // Create default module if both moduleId and existing module are absent
    const created = await addModule({
      courseId: body.courseId,
      title: 'General',
      order: 1,
    })
    moduleId = created.id
  }

  const updated = await updateLessonFile(lessonId, {
    moduleId,
    title: body.title ?? existing.title,
    content: body.content ?? existing.content,
    videoUrl: body.videoUrl ?? existing.videoUrl,
    pdfUrl: body.pdfUrl ?? existing.pdfUrl,
  })

  if (!updated) return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  return NextResponse.json(updated)
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ lessonId: string }> }
) {
  const { lessonId } = await params
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const lessons = await readLessons()
  const target = lessons.find(l => l.id === lessonId)
  if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const targetModule = target.moduleId ? await getModuleByIdFile(target.moduleId) : undefined
  if (!targetModule) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(guard.context, targetModule.courseId)
  if (access) return access

  const next = lessons.filter(l => l.id !== lessonId)

  // Remove the module if it no longer has lessons
  if (target.moduleId) {
    const stillHasLessons = next.some(l => l.moduleId === target.moduleId)
    if (!stillHasLessons) {
      const modules = await readModules()
      const filteredModules = modules.filter(m => m.id !== target.moduleId)
      await writeModules(filteredModules)
    }
  }

  await writeLessons(next)
  return NextResponse.json({ ok: true })
}
