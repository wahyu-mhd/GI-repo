import { NextResponse } from 'next/server'
import {
  getProgressByStudent,
  listProgress,
  upsertProgress,
} from '@/lib/progressFileStore'
import type { StudentProgress } from '@/lib/mockData'
import { getAuthContext } from '@/lib/auth'
import { canAccessStudentInCourse } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const { searchParams } = new URL(req.url)
  const requestedStudentId = searchParams.get('studentId')
  const studentId = context.profile.role === 'student' ? context.user.id : requestedStudentId
  const courseId = searchParams.get('courseId')
  if (courseId) {
    const requestedStudent = context.profile.role === 'student' ? context.user.id : requestedStudentId
    if (requestedStudent && !(await canAccessStudentInCourse(context, requestedStudent, courseId))) {
      return NextResponse.json({ error: context.profile.role === 'student' ? 'Not found' : 'Forbidden' }, { status: context.profile.role === 'student' ? 404 : 403 })
    }
  }

  let all = studentId ? await getProgressByStudent(studentId) : await listProgress()
  if (studentId && context.profile.role === 'teacher' && !courseId) {
    const allowed = new Set<string>()
    for (const item of all) {
      if (await canAccessStudentInCourse(context, studentId, item.courseId)) allowed.add(item.courseId)
    }
    all = all.filter(item => allowed.has(item.courseId))
  }
  const filtered = courseId ? all.filter(p => p.courseId === courseId) : all

  return NextResponse.json(filtered)
}

export async function PUT(req: Request) {
  try {
    const context = await getAuthContext()
    if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    const body = (await req.json()) as Partial<StudentProgress> & { studentId?: string; courseId?: string }
    if (context.profile.role === 'student') body.studentId = context.user.id
    if (!body.studentId || !body.courseId) {
      return NextResponse.json({ error: 'studentId and courseId are required' }, { status: 400 })
    }
    if (!(await canAccessStudentInCourse(context, body.studentId, body.courseId))) {
      return NextResponse.json({ error: context.profile.role === 'student' ? 'Not found' : 'Forbidden' }, { status: context.profile.role === 'student' ? 404 : 403 })
    }
    if (typeof body.completedLessons === 'number' && typeof body.totalLessons === 'number') {
      if (body.completedLessons < 0 || body.totalLessons < 0) {
        return NextResponse.json({ error: 'Lesson counts cannot be negative' }, { status: 400 })
      }
      if (body.completedLessons > body.totalLessons) {
        return NextResponse.json({ error: 'completedLessons cannot exceed totalLessons' }, { status: 400 })
      }
    }
    const saved = await upsertProgress({
      id: body.id,
      studentId: body.studentId,
      courseId: body.courseId,
      startedAt: body.startedAt || new Date().toISOString(),
      updatedAt: body.updatedAt || new Date().toISOString(),
      completedLessons: body.completedLessons ?? 0,
      totalLessons: body.totalLessons ?? 0,
      lastLessonId: body.lastLessonId,
      lastQuizId: body.lastQuizId,
      percentComplete: body.percentComplete,
    })
    return NextResponse.json(saved)
  } catch (err) {
    console.error('PUT /api/progress failed', err)
    return NextResponse.json({ error: 'Failed to save progress' }, { status: 500 })
  }
}
