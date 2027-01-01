import { NextResponse } from 'next/server'
import {
  addQuestion,
  getQuestionsByCourse,
  getQuestionsForStudentCourse,
} from '@/lib/courseQuestionFileStore'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const { courseId } = await params
  const access = await requireCourseAccess(context, courseId)
  if (access) return access
  const url = new URL(req.url)
  const requestedStudentId = url.searchParams.get('studentId') ?? undefined
  const search = url.searchParams.get('q')?.trim().toLowerCase()
  const status = url.searchParams.get('status')
  const studentId = context.profile.role === 'student' ? context.user.id : requestedStudentId

  if (studentId) {
    const data = await getQuestionsForStudentCourse(studentId, courseId)
    return NextResponse.json(filterQuestions(data, search ?? undefined, status ?? undefined))
  }

  const data = await getQuestionsByCourse(courseId)
  return NextResponse.json(filterQuestions(data, search ?? undefined, status ?? undefined))
}

function filterQuestions<T extends { message: string; studentName: string; status: 'answered' | 'unanswered'; reply?: { message: string; teacherName: string } }>(questions: T[], search?: string, status?: string) {
  return questions.filter(question => (!status || status === 'all' || question.status === status) && (!search || `${question.message} ${question.studentName} ${question.reply?.message ?? ''} ${question.reply?.teacherName ?? ''}`.toLowerCase().includes(search)))
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const { courseId } = await params
  const access = await requireCourseAccess(context, courseId)
  if (access) return access
  const body = (await req.json()) as {
    studentId?: string
    studentName?: string
    message?: string
  }

  const studentId = context.profile.role === 'student' ? context.user.id : body.studentId
  if (!studentId || !body.message?.trim()) {
    return NextResponse.json(
      { error: 'studentId and message are required' },
      { status: 400 }
    )
  }

  const entry = await addQuestion({
    courseId,
    studentId,
    studentName: context.profile.role === 'student' ? context.profile.displayName : body.studentName?.trim() || 'Student',
    message: body.message.trim(),
  })

  return NextResponse.json(entry, { status: 201 })
}
