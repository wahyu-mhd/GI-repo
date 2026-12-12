import { NextResponse } from 'next/server'
import {
  getQuizByIdFile,
  deleteQuizFile,
  getQuestionsByQuizFile,
  updateQuizFile,
  replaceQuizQuestions,
  UpsertQuizQuestionInput,
} from '@/lib/quizFileStore'
import { getAuthContext } from '@/lib/auth'
import { requireCourseAccess, requireTeacherOrSuperuser } from '@/lib/permissions'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'

export const runtime = 'nodejs'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params
  const quiz = await getQuizByIdFile(quizId)
  if (!quiz) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const access = await requireCourseAccess(context, quiz.courseId)
  if (access) return access
  const questions = await getQuestionsByQuizFile(quizId)
  if (context.profile.role !== 'student') return NextResponse.json({ quiz, questions })

  const client = createSupabaseAdminClient()
  let { data: attempt } = await client
    .from('quiz_attempts')
    .select('id, expires_at')
    .eq('quiz_id', quizId)
    .eq('student_id', context.user.id)
    .is('submitted_at', null)
    .maybeSingle()
  if (!attempt) {
    const startedAt = new Date()
    const expiresAt = quiz.timeLimitMinutes
      ? new Date(startedAt.getTime() + quiz.timeLimitMinutes * 60_000).toISOString()
      : null
    const inserted = await client
      .from('quiz_attempts')
      .insert({ quiz_id: quizId, student_id: context.user.id, started_at: startedAt.toISOString(), expires_at: expiresAt })
      .select('id, expires_at')
      .single()
    attempt = inserted.data
    if (!attempt && inserted.error) {
      const retry = await client.from('quiz_attempts').select('id, expires_at').eq('quiz_id', quizId).eq('student_id', context.user.id).is('submitted_at', null).maybeSingle()
      attempt = retry.data
    }
  }
  const safeQuestions = questions.map(question => {
    const safeQuestion = { ...question }
    delete safeQuestion.correctIndex
    delete safeQuestion.correctIndices
    delete safeQuestion.expectedAnswer
    delete safeQuestion.explanation
    return safeQuestion
  })
  return NextResponse.json({ quiz, questions: safeQuestions, attempt })
}

export async function DELETE(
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
  await deleteQuizFile(quizId)
  return NextResponse.json({ success: true })
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params
  const existing = await getQuizByIdFile(quizId)
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const guard = await requireTeacherOrSuperuser()
  if (guard.response) return guard.response
  const access = await requireCourseAccess(guard.context, existing.courseId)
  if (access) return access

  const body = (await req.json()) as Partial<{
    title: string
    description: string
    questions: Array<Partial<UpsertQuizQuestionInput & { text?: string }>>
    maxAttempts: number | null
    timeLimitMinutes: number | null
    availableFrom: string | null
    availableUntil: string | null
    showScoreToStudent: boolean
    showCorrectAnswersToStudent: boolean
  }>

  const hasTitle = body.title !== undefined
  const hasDescription = body.description !== undefined
  const hasQuestions = Array.isArray(body.questions)
  const hasMaxAttempts = body.maxAttempts !== undefined
  const hasTimeLimit = body.timeLimitMinutes !== undefined
  const hasAvailableFrom = body.availableFrom !== undefined
  const hasAvailableUntil = body.availableUntil !== undefined
  const hasShowScoreToStudent = body.showScoreToStudent !== undefined
  const hasShowCorrectAnswersToStudent = body.showCorrectAnswersToStudent !== undefined

  if (
    !hasTitle &&
    !hasDescription &&
    !hasQuestions &&
    !hasMaxAttempts &&
    !hasTimeLimit &&
    !hasAvailableFrom &&
    !hasAvailableUntil &&
    !hasShowScoreToStudent &&
    !hasShowCorrectAnswersToStudent
  ) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  if (hasTitle && !body.title?.trim()) {
    return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 })
  }

  let nextMaxAttempts: number | undefined | null = undefined
  if (hasMaxAttempts) {
    if (body.maxAttempts === null) {
      nextMaxAttempts = undefined
    } else {
      const attempts = Number(body.maxAttempts)
      if (!Number.isFinite(attempts) || attempts < 1) {
        return NextResponse.json({ error: 'maxAttempts must be 1 or greater' }, { status: 400 })
      }
      nextMaxAttempts = Math.floor(attempts)
    }
  }

  let nextTimeLimit: number | undefined | null = undefined
  if (hasTimeLimit) {
    if (body.timeLimitMinutes === null) {
      nextTimeLimit = undefined
    } else {
      const limit = Number(body.timeLimitMinutes)
      if (!Number.isFinite(limit) || limit < 1) {
        return NextResponse.json(
          { error: 'timeLimitMinutes must be 1 minute or greater' },
          { status: 400 }
        )
      }
      nextTimeLimit = Math.floor(limit)
    }
  }

  let nextAvailableFrom: string | undefined = undefined
  if (hasAvailableFrom) {
    if (body.availableFrom === null) {
      nextAvailableFrom = undefined
    } else {
      const trimmed = String(body.availableFrom).trim()
      if (trimmed) {
        const date = new Date(trimmed)
        if (Number.isNaN(date.getTime())) {
          return NextResponse.json(
            { error: 'availableFrom must be a valid date' },
            { status: 400 }
          )
        }
        nextAvailableFrom = date.toISOString()
      } else {
        nextAvailableFrom = undefined
      }
    }
  }

  let nextAvailableUntil: string | undefined = undefined
  if (hasAvailableUntil) {
    if (body.availableUntil === null) {
      nextAvailableUntil = undefined
    } else {
      const trimmed = String(body.availableUntil).trim()
      if (trimmed) {
        const date = new Date(trimmed)
        if (Number.isNaN(date.getTime())) {
          return NextResponse.json(
            { error: 'availableUntil must be a valid date' },
            { status: 400 }
          )
        }
        nextAvailableUntil = date.toISOString()
      } else {
        nextAvailableUntil = undefined
      }
    }
  }

  const effectiveFrom = hasAvailableFrom ? nextAvailableFrom : existing.availableFrom
  const effectiveUntil = hasAvailableUntil ? nextAvailableUntil : existing.availableUntil
  if (
    effectiveFrom &&
    effectiveUntil &&
    new Date(effectiveUntil).getTime() < new Date(effectiveFrom).getTime()
  ) {
    return NextResponse.json(
      { error: 'availableUntil must be after availableFrom' },
      { status: 400 }
    )
  }

  let savedQuestions = await getQuestionsByQuizFile(quizId)

  if (hasQuestions) {
    const incoming = body.questions ?? []
    if (incoming.length === 0) {
      return NextResponse.json({ error: 'At least one question is required' }, { status: 400 })
    }

    const sanitized: UpsertQuizQuestionInput[] = incoming.map((q, idx) => {
      const text = (q.questionText ?? q.text ?? '').trim()
      if (!text) {
        throw new Error(`Question ${idx + 1} text is required`)
      }
      const type = q.type
      if (!type || !['single', 'multiple', 'short', 'long'].includes(type)) {
        throw new Error(`Question ${idx + 1} type is invalid`)
      }
      return {
        id: q.id,
        questionText: text,
        type,
        choices: q.choices,
        correctIndex: q.correctIndex,
        correctIndices: q.correctIndices,
        expectedAnswer: q.expectedAnswer,
        explanation: q.explanation?.trim() || undefined,
        correctPoints: q.correctPoints ?? 1,
        wrongPoints: q.wrongPoints ?? 0,
        skipPoints: q.skipPoints ?? 0,
      }
    })

    try {
      savedQuestions = await replaceQuizQuestions(quizId, sanitized)
    } catch (err) {
      console.error('Failed to update quiz questions', err)
      return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to update questions' }, { status: 400 })
    }
  }

  const updatedQuiz = await updateQuizFile(quizId, {
    title: hasTitle ? body.title?.trim() : existing.title,
    description: hasDescription ? body.description?.trim() : existing.description,
    maxAttempts: hasMaxAttempts ? nextMaxAttempts ?? undefined : existing.maxAttempts,
    timeLimitMinutes: hasTimeLimit ? nextTimeLimit ?? undefined : existing.timeLimitMinutes,
    availableFrom: hasAvailableFrom ? nextAvailableFrom : existing.availableFrom,
    availableUntil: hasAvailableUntil ? nextAvailableUntil : existing.availableUntil,
    showScoreToStudent: hasShowScoreToStudent
      ? body.showScoreToStudent
      : existing.showScoreToStudent,
    showCorrectAnswersToStudent: hasShowCorrectAnswersToStudent
      ? body.showCorrectAnswersToStudent
      : existing.showCorrectAnswersToStudent,
  })

  if (!updatedQuiz) return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  return NextResponse.json({ quiz: updatedQuiz, questions: savedQuestions })
}
