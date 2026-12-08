import { NextResponse } from 'next/server'
import { getQuizByIdFile, readQuizSubmissions } from '@/lib/quizFileStore'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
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

  const [submissions, usersResponse] = await Promise.all([
    readQuizSubmissions(),
    createSupabaseAdminClient().auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ])
  const userMap = new Map(usersResponse.data.users.map(user => [
    user.id,
    user.user_metadata?.name ?? user.email ?? user.id,
  ]))

  const filtered = submissions
    .filter(s => s.quizId === quizId)
    .map(s => ({
      id: s.id,
      studentId: s.studentId,
      studentName: userMap.get(s.studentId) ?? s.studentId,
      earned: s.earned,
      possible: s.possible,
      submittedAt: s.submittedAt,
    }))

  return NextResponse.json({ quiz, submissions: filtered })
}
