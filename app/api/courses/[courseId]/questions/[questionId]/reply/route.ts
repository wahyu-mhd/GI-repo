import { NextResponse } from 'next/server'
import { getQuestionById, replyToQuestion } from '@/lib/courseQuestionFileStore'
import { requireCourseAccess, requireTeacherOrSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'

const allowedVisibility = new Set(['public', 'private'])

export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string; questionId: string }> }
) {
  const { courseId, questionId } = await params
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const access = await requireCourseAccess(guard.context, courseId)
  if (access) return access
  const question = await getQuestionById(questionId)
  if (!question || question.courseId !== courseId) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  }
  const body = (await req.json()) as {
    teacherName?: string
    message?: string
    visibility?: 'public' | 'private'
  }

  if (!body.message?.trim() || !body.visibility) {
    return NextResponse.json(
      { error: 'message and visibility are required' },
      { status: 400 }
    )
  }

  if (!allowedVisibility.has(body.visibility)) {
    return NextResponse.json({ error: 'Invalid visibility' }, { status: 400 })
  }

  const updated = await replyToQuestion(questionId, {
    message: body.message.trim(),
    visibility: body.visibility,
    teacherName: body.teacherName?.trim() || 'Teacher',
  })

  if (!updated) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 })
  }

  return NextResponse.json(updated)
}
