import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/lib/auth'

const mocks = vi.hoisted(() => ({
  getAuthContext: vi.fn(),
  requireCourseAccess: vi.fn(),
  getQuizByIdFile: vi.fn(),
  getQuestionsByQuizFile: vi.fn(),
  getSubmissionByStudentAndQuiz: vi.fn(),
  readQuizSubmissions: vi.fn(),
  saveQuizSubmission: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({ getAuthContext: mocks.getAuthContext }))
vi.mock('@/lib/permissions', () => ({ requireCourseAccess: mocks.requireCourseAccess }))
vi.mock('@/lib/quizFileStore', () => ({
  getQuizByIdFile: mocks.getQuizByIdFile,
  getQuestionsByQuizFile: mocks.getQuestionsByQuizFile,
  getSubmissionByStudentAndQuiz: mocks.getSubmissionByStudentAndQuiz,
  readQuizSubmissions: mocks.readQuizSubmissions,
  saveQuizSubmission: mocks.saveQuizSubmission,
}))
vi.mock('@/lib/supabase/admin', () => ({ createSupabaseAdminClient: mocks.createSupabaseAdminClient }))

import { GET, POST } from '@/app/api/students/[studentId]/quizzes/[quizId]/submission/route'

const student: AuthContext = {
  user: { id: 'student-a', email: 'student@example.com' },
  profile: { id: 'student-a', displayName: 'Student A', role: 'student', canManageStudents: false },
}

const quiz = {
  id: 'quiz-a',
  courseId: 'course-a',
  title: 'Science quiz',
  description: '',
  maxAttempts: 1,
  showCorrectAnswersToStudent: false,
}

const question = {
  id: 'question-a',
  quizId: quiz.id,
  questionText: 'Which planet is known as the red planet?',
  type: 'single' as const,
  choices: ['Mars', 'Venus'],
  correctIndex: 0,
  correctPoints: 1,
  wrongPoints: 0,
  skipPoints: 0,
}

function routeParams(studentId = student.user.id) {
  return { params: Promise.resolve({ studentId, quizId: quiz.id }) }
}

function request(body: unknown) {
  return new Request('http://localhost/api/students/student-a/quizzes/quiz-a/submission', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getAuthContext.mockResolvedValue(student)
  mocks.requireCourseAccess.mockResolvedValue(null)
  mocks.getQuizByIdFile.mockResolvedValue(quiz)
  mocks.getQuestionsByQuizFile.mockResolvedValue([question])
  mocks.getSubmissionByStudentAndQuiz.mockResolvedValue(undefined)
  mocks.readQuizSubmissions.mockResolvedValue([])
  const attemptQuery = { eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: { id: 'attempt-a', expires_at: null, submitted_at: null } }) }
  attemptQuery.eq.mockReturnValue(attemptQuery)
  mocks.createSupabaseAdminClient.mockReturnValue({
    from: vi.fn(() => ({
      select: vi.fn(() => attemptQuery),
      update: vi.fn(() => ({ eq: vi.fn(() => ({ is: vi.fn().mockResolvedValue({ error: null }) })) })),
    })),
  })
  mocks.saveQuizSubmission.mockResolvedValue({
    id: 'submission-a',
    studentId: student.user.id,
    courseId: quiz.courseId,
    quizId: quiz.id,
    submittedAt: new Date().toISOString(),
    earned: 1,
    possible: 1,
    responses: [{ ...question, questionId: question.id, isCorrect: true, selectedIndex: 0 }],
  })
})

describe('critical assessment workflow boundaries', () => {
  it('requires authentication for reading a submission', async () => {
    mocks.getAuthContext.mockResolvedValue(null)

    const response = await GET(new Request('http://localhost'), routeParams())

    expect(response.status).toBe(401)
    expect(mocks.getSubmissionByStudentAndQuiz).not.toHaveBeenCalled()
  })

  it('does not allow a student to submit for another student', async () => {
    const response = await POST(request({ answers: [0], attemptId: 'attempt-a' }), routeParams('student-b'))

    expect(response.status).toBe(403)
    expect(mocks.saveQuizSubmission).not.toHaveBeenCalled()
  })

  it('rejects an attempt that is not bound to the quiz and student', async () => {
    const attemptQuery = { eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: null }) }
    attemptQuery.eq.mockReturnValue(attemptQuery)
    mocks.createSupabaseAdminClient.mockReturnValue({
      from: vi.fn(() => ({ select: vi.fn(() => attemptQuery) })),
    })

    const response = await POST(request({ answers: [0], attemptId: 'wrong-attempt' }), routeParams())

    expect(response.status).toBe(403)
    expect(mocks.saveQuizSubmission).not.toHaveBeenCalled()
  })

  it('rejects malformed answers before persistence', async () => {
    const response = await POST(request({ answers: [99], attemptId: 'attempt-a' }), routeParams())

    expect(response.status).toBe(400)
    expect(mocks.saveQuizSubmission).not.toHaveBeenCalled()
  })

  it('persists one valid submission and hides correct-answer fields when configured', async () => {
    const response = await POST(request({ answers: [0], attemptId: 'attempt-a' }), routeParams())
    const body = await response.json()

    expect(response.status).toBe(201)
    expect(mocks.saveQuizSubmission).toHaveBeenCalledOnce()
    expect(body.responses[0]).not.toHaveProperty('correctIndex')
    expect(body.responses[0]).not.toHaveProperty('choices')
  })
})
