import { NextResponse } from 'next/server'
import { getQuizByIdFile, readQuizSubmissions } from '@/lib/quizFileStore'
import { readUsers } from '@/lib/userStore'
import { requireCourseAccess, requireTeacherOrSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const quiz = await getQuizByIdFile(quizId)
  if (!quiz) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(guard.context, quiz.courseId)
  if (access) return access

  const [submissions, users] = await Promise.all([readQuizSubmissions(), readUsers()])
  const userMap = new Map(users.map(user => [user.id, user]))

  const filtered = submissions
    .filter(s => s.quizId === quizId)
    .map(s => ({
      id: s.id,
      studentId: s.studentId,
      studentName: userMap.get(s.studentId)?.name ?? s.studentId,
      earned: s.earned,
      possible: s.possible,
      submittedAt: s.submittedAt,
    }))

  return NextResponse.json({ quiz, submissions: filtered })
}
