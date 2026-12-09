import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { Quiz, QuizQuestion, QuizSubmission, QuizSubmissionResponse } from './mockData'

type QuizRow = { id: string; course_id: string; title: string; description: string; max_attempts: number; time_limit_minutes: number | null; available_from: string | null; available_until: string | null; show_score_to_student: boolean; show_correct_answers_to_student: boolean }
type QuestionRow = { id: string; quiz_id: string; question_text: string; question_type: QuizQuestion['type']; choices: string[]; correct_index: number | null; correct_indices: number[]; expected_answer: string | null; explanation: string | null; correct_points: number; wrong_points: number; skip_points: number; sort_order: number }
type SubmissionRow = { id: string; quiz_id: string; course_id: string; student_id: string; earned: number; possible: number; attempt_number: number; submitted_at: string }
type ResponseRow = { question_id: string; question_text: string; question_type: QuizQuestion['type']; selected_index: number | null; selected_indices: number[]; answer_text: string | null; is_correct: boolean; correct_index: number | null; correct_indices: number[]; choices: string[] }

function mapQuiz(row: QuizRow): Quiz { return { id: row.id, courseId: row.course_id, title: row.title, description: row.description, maxAttempts: row.max_attempts, timeLimitMinutes: row.time_limit_minutes ?? undefined, availableFrom: row.available_from ?? undefined, availableUntil: row.available_until ?? undefined, showScoreToStudent: row.show_score_to_student, showCorrectAnswersToStudent: row.show_correct_answers_to_student } }
function mapQuestion(row: QuestionRow): QuizQuestion { return { id: row.id, quizId: row.quiz_id, questionText: row.question_text, type: row.question_type, choices: row.choices ?? undefined, correctIndex: row.correct_index ?? undefined, correctIndices: row.correct_indices ?? undefined, expectedAnswer: row.expected_answer ?? undefined, explanation: row.explanation ?? undefined, correctPoints: row.correct_points, wrongPoints: row.wrong_points, skipPoints: row.skip_points } }

async function mapSubmission(row: SubmissionRow): Promise<QuizSubmission> {
  const { data, error } = await createSupabaseAdminClient().from('quiz_submission_responses').select('question_id, question_text, question_type, selected_index, selected_indices, answer_text, is_correct, correct_index, correct_indices, choices').eq('submission_id', row.id)
  if (error) throw new Error(`Failed to read submission responses: ${error.message}`)
  const responses: QuizSubmissionResponse[] = ((data ?? []) as ResponseRow[]).map(response => ({ questionId: response.question_id, questionText: response.question_text, type: response.question_type, selectedIndex: response.selected_index ?? undefined, selectedIndices: response.selected_indices ?? undefined, answerText: response.answer_text ?? undefined, isCorrect: response.is_correct, correctIndex: response.correct_index ?? undefined, correctIndices: response.correct_indices ?? undefined, choices: response.choices ?? undefined }))
  return { id: row.id, studentId: row.student_id, courseId: row.course_id, quizId: row.quiz_id, submittedAt: row.submitted_at, earned: row.earned, possible: row.possible, responses }
}

export async function readQuizzes(): Promise<Quiz[]> {
  const { data, error } = await createSupabaseAdminClient().from('quizzes').select('id, course_id, title, description, max_attempts, time_limit_minutes, available_from, available_until, show_score_to_student, show_correct_answers_to_student').order('created_at')
  if (error) throw new Error(`Failed to read quizzes: ${error.message}`)
  return (data ?? []).map(row => mapQuiz(row as QuizRow))
}

export async function readQuizQuestions(): Promise<QuizQuestion[]> {
  const { data, error } = await createSupabaseAdminClient().from('quiz_questions').select('id, quiz_id, question_text, question_type, choices, correct_index, correct_indices, expected_answer, explanation, correct_points, wrong_points, skip_points, sort_order').order('sort_order')
  if (error) throw new Error(`Failed to read quiz questions: ${error.message}`)
  return (data ?? []).map(row => mapQuestion(row as QuestionRow))
}

export async function readQuizSubmissions(): Promise<QuizSubmission[]> {
  const { data, error } = await createSupabaseAdminClient().from('quiz_submissions').select('id, quiz_id, course_id, student_id, earned, possible, attempt_number, submitted_at').order('submitted_at', { ascending: false })
  if (error) throw new Error(`Failed to read quiz submissions: ${error.message}`)
  return Promise.all((data ?? []).map(row => mapSubmission(row as SubmissionRow)))
}

export async function addQuiz(data: Omit<Quiz, 'id'>): Promise<Quiz> {
  const { data: row, error } = await createSupabaseAdminClient().from('quizzes').insert({ course_id: data.courseId, title: data.title, description: data.description ?? '', max_attempts: data.maxAttempts ?? 1, time_limit_minutes: data.timeLimitMinutes ?? null, available_from: data.availableFrom ?? null, available_until: data.availableUntil ?? null, show_score_to_student: data.showScoreToStudent ?? true, show_correct_answers_to_student: data.showCorrectAnswersToStudent ?? false }).select('id, course_id, title, description, max_attempts, time_limit_minutes, available_from, available_until, show_score_to_student, show_correct_answers_to_student').single()
  if (error || !row) throw new Error(`Failed to create quiz: ${error?.message ?? 'no row returned'}`)
  return mapQuiz(row as QuizRow)
}

export async function addQuizQuestion(data: Omit<QuizQuestion, 'id'>): Promise<QuizQuestion> {
  const { data: row, error } = await createSupabaseAdminClient().from('quiz_questions').insert({ quiz_id: data.quizId, question_text: data.questionText, question_type: data.type, choices: data.choices ?? [], correct_index: data.correctIndex ?? null, correct_indices: data.correctIndices ?? [], expected_answer: data.expectedAnswer ?? null, explanation: data.explanation?.trim() || null, correct_points: data.correctPoints ?? 1, wrong_points: data.wrongPoints ?? 0, skip_points: data.skipPoints ?? 0 }).select('id, quiz_id, question_text, question_type, choices, correct_index, correct_indices, expected_answer, explanation, correct_points, wrong_points, skip_points, sort_order').single()
  if (error || !row) throw new Error(`Failed to create quiz question: ${error?.message ?? 'no row returned'}`)
  return mapQuestion(row as QuestionRow)
}

export async function getQuizzesByCourseFile(courseId: string): Promise<Quiz[]> { return (await readQuizzes()).filter(quiz => quiz.courseId === courseId) }
export async function getQuizByIdFile(id: string): Promise<Quiz | undefined> { const { data, error } = await createSupabaseAdminClient().from('quizzes').select('id, course_id, title, description, max_attempts, time_limit_minutes, available_from, available_until, show_score_to_student, show_correct_answers_to_student').eq('id', id).maybeSingle(); if (error) throw new Error(`Failed to read quiz: ${error.message}`); return data ? mapQuiz(data as QuizRow) : undefined }

export type UpsertQuizQuestionInput = Omit<QuizQuestion, 'quizId' | 'id'> & { id?: string; questionText?: string; text?: string }
export async function updateQuizFile(id: string, patch: Partial<Omit<Quiz, 'id'>>): Promise<Quiz | undefined> {
  const payload: Record<string, unknown> = { title: patch.title, description: patch.description, max_attempts: patch.maxAttempts, time_limit_minutes: patch.timeLimitMinutes ?? null, available_from: patch.availableFrom ?? null, available_until: patch.availableUntil ?? null, show_score_to_student: patch.showScoreToStudent, show_correct_answers_to_student: patch.showCorrectAnswersToStudent }
  Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key])
  const { data, error } = await createSupabaseAdminClient().from('quizzes').update(payload).eq('id', id).select('id, course_id, title, description, max_attempts, time_limit_minutes, available_from, available_until, show_score_to_student, show_correct_answers_to_student').maybeSingle()
  if (error) throw new Error(`Failed to update quiz: ${error.message}`)
  return data ? mapQuiz(data as QuizRow) : undefined
}

export async function getQuestionsByQuizFile(quizId: string): Promise<QuizQuestion[]> { const { data, error } = await createSupabaseAdminClient().from('quiz_questions').select('id, quiz_id, question_text, question_type, choices, correct_index, correct_indices, expected_answer, explanation, correct_points, wrong_points, skip_points, sort_order').eq('quiz_id', quizId).order('sort_order'); if (error) throw new Error(`Failed to read quiz questions: ${error.message}`); return (data ?? []).map(row => mapQuestion(row as QuestionRow)) }

export async function replaceQuizQuestions(quizId: string, questions: UpsertQuizQuestionInput[]): Promise<QuizQuestion[]> {
  const client = createSupabaseAdminClient()
  const { error: deleteError } = await client.from('quiz_questions').delete().eq('quiz_id', quizId)
  if (deleteError) throw new Error(deleteError.message)
  const payload = questions.map((question, index) => ({ quiz_id: quizId, question_text: question.questionText ?? question.text ?? '', question_type: question.type, choices: question.choices ?? [], correct_index: question.correctIndex ?? null, correct_indices: question.correctIndices ?? [], expected_answer: question.expectedAnswer ?? null, explanation: question.explanation?.trim() || null, correct_points: question.correctPoints ?? 1, wrong_points: question.wrongPoints ?? 0, skip_points: question.skipPoints ?? 0, sort_order: index }))
  const { data, error } = await client.from('quiz_questions').insert(payload).select('id, quiz_id, question_text, question_type, choices, correct_index, correct_indices, expected_answer, explanation, correct_points, wrong_points, skip_points, sort_order')
  if (error) throw new Error(error.message)
  return (data ?? []).map(row => mapQuestion(row as QuestionRow))
}

export async function deleteQuizFile(id: string): Promise<void> { const { error } = await createSupabaseAdminClient().from('quizzes').delete().eq('id', id); if (error) throw new Error(`Failed to delete quiz: ${error.message}`) }
export async function getSubmissionByStudentAndQuiz(studentId: string, quizId: string): Promise<QuizSubmission | undefined> { const { data, error } = await createSupabaseAdminClient().from('quiz_submissions').select('id, quiz_id, course_id, student_id, earned, possible, attempt_number, submitted_at').eq('student_id', studentId).eq('quiz_id', quizId).order('submitted_at', { ascending: false }).limit(1).maybeSingle(); if (error) throw new Error(`Failed to read quiz submission: ${error.message}`); return data ? mapSubmission(data as SubmissionRow) : undefined }

export async function saveQuizSubmission(data: Omit<QuizSubmission, 'id' | 'submittedAt'> & { id?: string; submittedAt?: string }): Promise<QuizSubmission> {
  const client = createSupabaseAdminClient()
  const { data: previous, error: previousError } = await client.from('quiz_submissions').select('attempt_number').eq('quiz_id', data.quizId).eq('student_id', data.studentId).order('attempt_number', { ascending: false }).limit(1).maybeSingle()
  if (previousError) throw new Error(`Failed to determine quiz attempt: ${previousError.message}`)
  const attemptNumber = (previous?.attempt_number ?? 0) + 1
  const { data: row, error } = await client.from('quiz_submissions').insert({ quiz_id: data.quizId, course_id: data.courseId, student_id: data.studentId, earned: data.earned, possible: data.possible, attempt_number: attemptNumber, submitted_at: data.submittedAt ?? new Date().toISOString() }).select('id, quiz_id, course_id, student_id, earned, possible, attempt_number, submitted_at').single()
  if (error || !row) throw new Error(`Failed to save quiz submission: ${error?.message ?? 'no row returned'}`)
  const responses = data.responses.map(response => ({ submission_id: row.id, question_id: response.questionId, question_text: response.questionText, question_type: response.type, selected_index: response.selectedIndex ?? null, selected_indices: response.selectedIndices ?? [], answer_text: response.answerText ?? null, is_correct: response.isCorrect, correct_index: response.correctIndex ?? null, correct_indices: response.correctIndices ?? [], choices: response.choices ?? [] }))
  if (responses.length) { const { error: responseError } = await client.from('quiz_submission_responses').insert(responses); if (responseError) throw new Error(`Failed to save submission responses: ${responseError.message}`) }
  return mapSubmission(row as SubmissionRow)
}
