import { NextResponse } from 'next/server'
import {
  getQuizByIdFile,
  getQuestionsByQuizFile,
  getSubmissionByStudentAndQuiz,
  readQuizSubmissions,
  saveQuizSubmission,
} from '@/lib/quizFileStore'
import type { QuizSubmissionResponse } from '@/lib/mockData'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess } from '@/lib/permissions'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'

function answerTextValue(value: string | undefined): string {
  if (!value) return ''
  try {
    const parsed = JSON.parse(value) as { root?: { children?: Array<{ text?: string; children?: unknown[] }> } }
    const visit = (node: { text?: string; children?: unknown[] }): string => node.text ?? (node.children ?? []).map(child => visit(child as { text?: string; children?: unknown[] })).join(' ')
    return visit(parsed.root ?? { children: [] }).trim().toLowerCase()
  } catch {
    return value.trim().toLowerCase()
  }
}

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ studentId: string; quizId: string }> }
) {
  const { studentId, quizId } = await params
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  if (context.profile.role === 'student' && context.user.id !== studentId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const quiz = await getQuizByIdFile(quizId)
  if (!quiz) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const access = await requireCourseAccess(context, quiz.courseId)
  if (access) return access
  const submission = await getSubmissionByStudentAndQuiz(studentId, quizId)
  if (!submission) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(submission)
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ studentId: string; quizId: string }> }
) {
  const { studentId, quizId } = await params
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  if (context.profile.role === 'student' && context.user.id !== studentId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const body = (await req.json()) as Partial<{
    answers: Array<number | number[] | string | null>
    attemptId: string
  }>

  if (!Array.isArray(body.answers) || !body.attemptId) {
    return NextResponse.json({ error: 'Answers are required' }, { status: 400 })
  }

  const quiz = await getQuizByIdFile(quizId)
  if (!quiz) return NextResponse.json({ error: 'Quiz not found' }, { status: 404 })
  const access = await requireCourseAccess(context, quiz.courseId)
  if (access) return access
  const questions = await getQuestionsByQuizFile(quizId)
  if (questions.length === 0) {
    return NextResponse.json({ error: 'Quiz has no questions' }, { status: 400 })
  }

  const now = Date.now()
  const opensAt = quiz.availableFrom ? new Date(quiz.availableFrom).getTime() : undefined
  const closesAt = quiz.availableUntil ? new Date(quiz.availableUntil).getTime() : undefined
  if (opensAt && now < opensAt) {
    return NextResponse.json({ error: 'This quiz is not open yet.' }, { status: 403 })
  }
  if (closesAt && now > closesAt) {
    return NextResponse.json({ error: 'This quiz is closed.' }, { status: 403 })
  }

  const admin = createSupabaseAdminClient()
  const { data: attempt } = await admin.from('quiz_attempts').select('id, expires_at, submitted_at').eq('id', body.attemptId).eq('quiz_id', quizId).eq('student_id', studentId).maybeSingle()
  if (!attempt) return NextResponse.json({ error: 'Quiz attempt is invalid or expired.' }, { status: 403 })
  if (attempt.submitted_at) return NextResponse.json({ error: 'This attempt has already been submitted.' }, { status: 409 })
  if (attempt.expires_at && now > new Date(attempt.expires_at).getTime()) return NextResponse.json({ error: 'The quiz time limit has expired.' }, { status: 408 })
  if (body.answers.length !== questions.length) return NextResponse.json({ error: 'The submitted answers do not match the quiz.' }, { status: 400 })

  if (quiz.maxAttempts !== undefined) {
    const submissions = await readQuizSubmissions()
    const attempts = submissions.filter(
      s => s.quizId === quizId && s.studentId === studentId
    ).length
    if (attempts >= quiz.maxAttempts) {
      return NextResponse.json(
        { error: `Attempt limit reached (${quiz.maxAttempts})` },
        { status: 400 }
      )
    }
  }

  let responses: QuizSubmissionResponse[]
  try {
    responses = questions.map((q, idx) => {
    const raw = body.answers?.[idx]
    let selectedIndex: number | null | undefined
    let selectedIndices: number[] | undefined
    let answerText: string | undefined

    if (Array.isArray(raw)) {
      if (q.type !== 'multiple' || raw.some(v => typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v >= (q.choices?.length ?? 0))) throw new Error('Invalid answer')
      selectedIndices = [...new Set(raw as number[])].sort((a, b) => a - b)
    } else if (typeof raw === 'number') {
      if (q.type !== 'single' || !Number.isInteger(raw) || raw < 0 || raw >= (q.choices?.length ?? 0)) throw new Error('Invalid answer')
      selectedIndex = raw
    } else if (typeof raw === 'string') {
      if (q.type !== 'short' && q.type !== 'long') throw new Error('Invalid answer')
      answerText = raw.trim() || undefined
    } else {
      selectedIndex = null
    }

    let isCorrect = false
    if (q.type === 'single') {
      isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex
    } else if (q.type === 'multiple') {
      const expected = q.correctIndices ?? []
      const picked = selectedIndices ?? []
      isCorrect =
        expected.length === picked.length && expected.every(id => picked.includes(id))
    } else {
      if (q.expectedAnswer) {
        isCorrect = answerText === answerTextValue(q.expectedAnswer)
      } else {
        isCorrect = !!answerText
      }
    }

    return {
      questionId: q.id,
      questionText: q.questionText,
      type: q.type,
      selectedIndex,
      selectedIndices,
      answerText,
      isCorrect,
      correctIndex: q.correctIndex,
      correctIndices: q.correctIndices,
      choices: q.choices,
    }
    })
  } catch {
    return NextResponse.json({ error: 'The submitted answers are invalid.' }, { status: 400 })
  }

  const score = responses.reduce(
    (acc, res, idx) => {
      const q = questions[idx]
      const correctPoints = q.correctPoints ?? 1
      const wrongPoints = q.wrongPoints ?? 0
      const skipPoints = q.skipPoints ?? 0
      const answered =
        res.selectedIndex !== null && res.selectedIndex !== undefined
          ? true
          : res.selectedIndices?.length
          ? true
          : !!res.answerText
      const possible = acc.possible + correctPoints
      const earned = answered
        ? acc.earned + (res.isCorrect ? correctPoints : wrongPoints)
        : acc.earned + skipPoints
      return { earned, possible }
    },
    { earned: 0, possible: 0 }
  )

  const saved = await saveQuizSubmission({
    studentId,
    quizId,
    courseId: quiz.courseId,
    earned: score.earned,
    possible: score.possible,
    responses,
  })

  await admin.from('quiz_attempts').update({ submitted_at: new Date().toISOString() }).eq('id', body.attemptId).is('submitted_at', null)
  const safeSaved = {
    ...saved,
    responses: saved.responses.map(response => {
      if (quiz.showCorrectAnswersToStudent !== false) {
        return { ...response, explanation: questions.find(question => question.id === response.questionId)?.explanation }
      }
      const safeResponse = { ...response }
      delete safeResponse.correctIndex
      delete safeResponse.correctIndices
      delete safeResponse.choices
      return safeResponse
    }),
  }
  return NextResponse.json(safeSaved, { status: 201 })
}
