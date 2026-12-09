import { NextResponse } from 'next/server'
import {
  addFeedback,
  getFeedbackByCourse,
  getFeedbackForStudentCourse,
  readFeedback,
} from '@/lib/feedbackFileStore'
import { getAuthContext } from '@/lib/auth'
import { canAccessStudentInCourse, requireCourseAccess } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const url = new URL(req.url)
  const requestedStudentId = url.searchParams.get('studentId') ?? undefined
  const studentId = context.profile.role === 'student' ? context.user.id : requestedStudentId
  const courseId = url.searchParams.get('courseId') ?? undefined
  if (courseId) {
    const access = await requireCourseAccess(context, courseId)
    if (access) return access
  }

  if (studentId && courseId) {
    const data = await getFeedbackForStudentCourse(studentId, courseId)
    return NextResponse.json(data)
  }

  if (courseId) {
    const data = await getFeedbackByCourse(courseId)
    return NextResponse.json(data)
  }

  const all = await readFeedback()
  return NextResponse.json(all)
}

export async function POST(req: Request) {
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const body = (await req.json()) as {
    studentId?: string
    courseId?: string
    teacherName?: string
    message?: string
  }

  const studentId = context.profile.role === 'student' ? context.user.id : body.studentId
  if (!studentId || !body.courseId || !body.message?.trim()) {
    return NextResponse.json({ error: 'studentId, courseId, and message are required' }, { status: 400 })
  }
  const access = await requireCourseAccess(context, body.courseId)
  if (access) return access
  if (!(await canAccessStudentInCourse(context, studentId, body.courseId))) {
    return NextResponse.json({ error: context.profile.role === 'student' ? 'Not found' : 'Forbidden' }, { status: context.profile.role === 'student' ? 404 : 403 })
  }

  const entry = await addFeedback({
    studentId,
    courseId: body.courseId,
    teacherName: context.profile.displayName,
    message: body.message.trim(),
  })

  return NextResponse.json(entry, { status: 201 })
}
