import { NextResponse } from 'next/server'
import { getLessonsByCourseFile } from '@/lib/moduleLessonFileStore'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const access = await requireCourseAccess(context, courseId)
  if (access) return access
  const lessons = await getLessonsByCourseFile(courseId)
  return NextResponse.json(lessons)
}
